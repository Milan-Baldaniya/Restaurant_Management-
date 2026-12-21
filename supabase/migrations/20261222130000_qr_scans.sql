-- QR scan analytics: every time a guest opens a table's QR link, one row, and the company portal (/platform/qr-scans) reads them.
--
-- A "scan" is a device opening a VALID table QR link: the table exists and is switched on, and the secret in the link matches when it is given or required (the same rule
-- as guest_entry). One scan per device per table per 30 minutes (a re-scan after that counts again), at most 120 per table per hour, and link-preview robots are ignored.
-- The device key the menu already keeps (guest-session.ts) is stored only as sha256(key || restaurant), so it cannot be linked to orders, reviews or another restaurant.
-- Nothing before this migration was recorded, so the history starts here.
--
-- Additive and safe for a running build: a new table and new functions, nothing existing changes.

create table if not exists public.qr_scans (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  -- A plain number like guest_reviews.table_number: a table that is deleted later keeps its history.
  table_number integer not null check (table_number between 0 and 999),
  scanned_at timestamptz not null default now(),
  visitor_hash text not null check (char_length(visitor_hash) = 64)
);
create index if not exists qr_scans_time_idx on public.qr_scans (scanned_at desc);
create index if not exists qr_scans_restaurant_time_idx on public.qr_scans (restaurant_id, scanned_at desc);
create index if not exists qr_scans_visitor_idx on public.qr_scans (restaurant_id, table_number, visitor_hash, scanned_at desc);

alter table public.qr_scans enable row level security;
revoke all on public.qr_scans from anon, authenticated;
grant all on public.qr_scans to service_role;
-- No policy on purpose: only the security-definer functions below reach the table.

-- ── record_qr_scan ────────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.record_qr_scan(p_restaurant uuid, p_table integer, p_token text, p_visitor text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_agent text := '';
  v_token text;
  v_require boolean;
  v_hash text;
begin
  if p_restaurant is null or p_table is null or p_visitor is null or char_length(p_visitor) not between 16 and 128 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  -- Robots that run scripts (Googlebot, uptime checks, Lighthouse): the request headers PostgREST received.
  begin
    v_agent := lower(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'user-agent', ''));
  exception when others then
    v_agent := '';
  end;
  if v_agent ~ '(bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptimerobot|facebookexternalhit)' then
    return jsonb_build_object('ok', true, 'counted', false, 'reason', 'robot');
  end if;

  select t.qr_token, r.require_table_token into v_token, v_require
    from public.tables t join public.restaurants r on r.id = t.restaurant_id and r.is_active
   where t.restaurant_id = p_restaurant and t.table_number = p_table and t.is_active;
  if not found
     or (coalesce(p_token, '') <> '' and p_token <> v_token)
     or (v_require and coalesce(p_token, '') = '') then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  v_hash := encode(extensions.digest(p_visitor || ':' || p_restaurant::text, 'sha256'), 'hex');
  perform pg_advisory_xact_lock(hashtextextended(p_restaurant::text || ':' || p_table || ':' || v_hash, 0));

  if exists (select 1 from public.qr_scans where restaurant_id = p_restaurant and table_number = p_table and visitor_hash = v_hash and scanned_at > now() - interval '30 minutes') then
    return jsonb_build_object('ok', true, 'counted', false, 'reason', 'repeat');
  end if;
  if (select count(*) from public.qr_scans where restaurant_id = p_restaurant and table_number = p_table and scanned_at > now() - interval '1 hour') >= 120 then
    return jsonb_build_object('ok', true, 'counted', false, 'reason', 'throttled');
  end if;

  insert into public.qr_scans (restaurant_id, table_number, visitor_hash) values (p_restaurant, p_table, v_hash);
  return jsonb_build_object('ok', true, 'counted', true);
end
$$;
revoke all on function public.record_qr_scan(uuid, integer, text, text) from public;
grant execute on function public.record_qr_scan(uuid, integer, text, text) to anon, authenticated, service_role;

-- ── platform_qr_scans: the analysis for a range of days ───────────────────────────────────────────────────────────────────────
-- Days and months are in Asia/Kolkata (one reporting zone, so restaurants add up). Every day of the range is present, with zero where nothing was scanned.
-- p_restaurant narrows everything to one restaurant and adds the per-table list. "visitors" counts devices per restaurant (a device at two restaurants is two).
create or replace function public.platform_qr_scans(p_from date, p_to date, p_restaurant uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  tz constant text := 'Asia/Kolkata';
  v_days integer;
  v_prev_from date;
  v_prev_to date;
begin
  perform app.require_platform();
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 365 then
    raise exception 'invalid-range' using errcode = '22023';
  end if;
  v_days := p_to - p_from + 1;
  v_prev_to := p_from - 1;
  v_prev_from := p_from - v_days;

  return (
    with cur as (
      select s.restaurant_id, s.table_number, s.visitor_hash, (s.scanned_at at time zone tz)::date as d, extract(hour from s.scanned_at at time zone tz)::integer as h
        from public.qr_scans s
       where s.scanned_at >= (p_from::timestamp at time zone tz) and s.scanned_at < ((p_to + 1)::timestamp at time zone tz)
         and (p_restaurant is null or s.restaurant_id = p_restaurant)
    ), prev as (
      select s.restaurant_id, s.visitor_hash
        from public.qr_scans s
       where s.scanned_at >= (v_prev_from::timestamp at time zone tz) and s.scanned_at < ((v_prev_to + 1)::timestamp at time zone tz)
         and (p_restaurant is null or s.restaurant_id = p_restaurant)
    ), per_day as (
      select d, count(*) as scans, count(distinct (restaurant_id, visitor_hash)) as visitors from cur group by d
    )
    select jsonb_build_object(
      'range', jsonb_build_object('from', p_from, 'to', p_to, 'days', v_days),
      'totals', jsonb_build_object(
        'scans', (select count(*) from cur),
        'visitors', (select count(distinct (restaurant_id, visitor_hash)) from cur),
        'activeRestaurants', (select count(distinct restaurant_id) from cur),
        'bestDay', (select jsonb_build_object('date', d, 'scans', scans) from per_day order by scans desc, d desc limit 1)
      ),
      'previous', jsonb_build_object(
        'scans', (select count(*) from prev),
        'visitors', (select count(distinct (restaurant_id, visitor_hash)) from prev),
        'activeRestaurants', (select count(distinct restaurant_id) from prev)
      ),
      'daily', (select coalesce(jsonb_agg(jsonb_build_object('date', g.d::date, 'scans', coalesce(p.scans, 0), 'visitors', coalesce(p.visitors, 0)) order by g.d), '[]'::jsonb)
                  from generate_series(p_from, p_to, interval '1 day') as g(d) left join per_day p on p.d = g.d::date),
      'monthly', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'), 'scans', coalesce(c.scans, 0)) order by m.month), '[]'::jsonb)
                    from generate_series(date_trunc('month', p_to::timestamp) - interval '11 months', date_trunc('month', p_to::timestamp), interval '1 month') as m(month)
                    left join (
                      select date_trunc('month', s.scanned_at at time zone tz) as month, count(*) as scans
                        from public.qr_scans s
                       where s.scanned_at >= ((date_trunc('month', p_to::timestamp) - interval '11 months') at time zone tz)
                         and s.scanned_at < ((date_trunc('month', p_to::timestamp) + interval '1 month') at time zone tz)
                         and (p_restaurant is null or s.restaurant_id = p_restaurant)
                       group by 1
                    ) c on c.month = m.month),
      'hourly', (select coalesce(jsonb_agg(jsonb_build_object('hour', g.h, 'scans', coalesce(c.scans, 0)) order by g.h), '[]'::jsonb)
                   from generate_series(0, 23) as g(h) left join (select h, count(*) as scans from cur group by h) c on c.h = g.h),
      'byRestaurant', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'slug', x.slug, 'name', x.name, 'scans', x.scans, 'visitors', x.visitors, 'tables', x.tables)
                                                  order by x.scans desc, x.name), '[]'::jsonb)
                         from (
                           select r.id, r.slug, r.name,
                                  count(c.d) as scans,
                                  count(distinct c.visitor_hash) as visitors,
                                  count(distinct c.table_number) as tables
                             from public.restaurants r left join cur c on c.restaurant_id = r.id
                            where p_restaurant is null or r.id = p_restaurant
                            group by r.id, r.slug, r.name
                         ) x),
      'byTable', case when p_restaurant is null then '[]'::jsonb else
                   (select coalesce(jsonb_agg(jsonb_build_object('table', y.table_number, 'scans', y.scans) order by y.table_number), '[]'::jsonb)
                      from (select table_number, count(*) as scans from cur group by table_number) y) end
    )
  );
end
$$;

-- ── platform_qr_scans_live: the last half hour, minute by minute, and the latest scans ────────────────────────────────────────
create or replace function public.platform_qr_scans_live()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  tz constant text := 'Asia/Kolkata';
begin
  perform app.require_platform();
  return jsonb_build_object(
    'now', now(),
    'today', (select count(*) from public.qr_scans where scanned_at >= (((now() at time zone tz)::date)::timestamp at time zone tz)),
    'lastHour', (select count(*) from public.qr_scans where scanned_at > now() - interval '1 hour'),
    'perMinute', (select coalesce(jsonb_agg(jsonb_build_object('minute', m.minute, 'scans', coalesce(c.scans, 0)) order by m.minute), '[]'::jsonb)
                    from generate_series(date_trunc('minute', now()) - interval '29 minutes', date_trunc('minute', now()), interval '1 minute') as m(minute)
                    left join (select date_trunc('minute', scanned_at) as minute, count(*) as scans from public.qr_scans where scanned_at > now() - interval '31 minutes' group by 1) c
                      on c.minute = m.minute),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('at', q.scanned_at, 'restaurant', q.name, 'slug', q.slug, 'table', q.table_number) order by q.scanned_at desc), '[]'::jsonb)
                 from (select s.scanned_at, s.table_number, r.name, r.slug from public.qr_scans s join public.restaurants r on r.id = s.restaurant_id order by s.scanned_at desc limit 20) q)
  );
end
$$;

revoke all on function public.platform_qr_scans(date, date, uuid), public.platform_qr_scans_live() from public, anon;
grant execute on function public.platform_qr_scans(date, date, uuid), public.platform_qr_scans_live() to authenticated, service_role;
