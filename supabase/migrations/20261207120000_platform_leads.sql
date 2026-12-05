-- Call-back requests from the public website: one row per person who asked to be called (the form on "/").
--
-- The table is closed to the browser: row-level security is on with no policy and every right is taken from `anon` and `authenticated`, so
-- the only ways in are the functions below. The website's server route calls `operator_lead_submit` with the service key (after checking the
-- form's token and honeypot); company staff read and update leads through `platform_leads` and `platform_lead_set_status`, which
-- check `app.require_platform()` (a restaurant owner gets `forbidden`). Personal data is kept for 12 months (`operator_leads_purge`).
--
-- Additive: new table and functions only, nothing existing is altered.

-- ── 1. The table ────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.platform_leads (
  id                      uuid        primary key default gen_random_uuid(),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  name                    text        not null check (char_length(name) between 1 and 80),
  restaurant              text        not null default '' check (char_length(restaurant) <= 120),
  city                    text        not null default '' check (char_length(city) <= 60),
  -- Ten digits, an Indian mobile as typed in the form (the route normalises it).
  phone                   text        not null check (phone ~ '^[0-9]{10}$'),
  source                  text        not null default 'callback-form' check (char_length(source) between 1 and 40),
  locale                  text        not null default 'hi-Latn' check (char_length(locale) between 1 and 20),
  -- The person ticked the consent box when they sent the form; the version names the wording they saw (src/lib/leads.ts).
  consent_at              timestamptz not null,
  consent_version         text        not null check (char_length(consent_version) between 1 and 40),
  -- A keyed hash of the visitor's address, only used to throttle; the address itself is never stored.
  ip_hash                 text        not null check (char_length(ip_hash) between 1 and 128),
  status                  text        not null default 'new' check (status in ('new', 'contacted', 'converted', 'spam', 'archived')),
  notes                   text        not null default '' check (char_length(notes) <= 2000),
  -- When it first moved to "contacted".
  contacted_at            timestamptz,
  -- The same number asking again within a day is counted here instead of making a second row.
  repeat_count            integer     not null default 1 check (repeat_count >= 1),
  converted_restaurant_id uuid        references public.restaurants (id) on delete set null
);
create index if not exists platform_leads_status_created_idx on public.platform_leads (status, created_at desc);
create index if not exists platform_leads_ip_created_idx on public.platform_leads (ip_hash, created_at desc);
create index if not exists platform_leads_phone_created_idx on public.platform_leads (phone, created_at desc);

alter table public.platform_leads enable row level security;
revoke all on public.platform_leads from anon, authenticated;
grant all on public.platform_leads to service_role;

-- ── 2. One lead as the portal reads it ──────────────────────────────────────────────────────────────────────────────────
create or replace function app.lead_json(l public.platform_leads)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'id', l.id, 'createdAt', l.created_at, 'updatedAt', l.updated_at, 'name', l.name, 'restaurant', l.restaurant, 'city', l.city,
    'phone', l.phone, 'status', l.status, 'notes', l.notes, 'contactedAt', l.contacted_at, 'repeatCount', l.repeat_count,
    'convertedRestaurantId', l.converted_restaurant_id, 'source', l.source, 'locale', l.locale)
$$;
revoke all on function app.lead_json(public.platform_leads) from public;

-- ── 3. The website's route: store one request (service role only) ───────────────────────────────────────────────────────
-- payload: { name, restaurant, city, mobile (10 digits), consent (true), consentVersion, source?, locale? }; p_ip_hash: the keyed hash.
-- Checks again what the route checked (never trust a caller), throttles (3 new requests per address per hour, 60 in all per hour:
-- `too-many`, `busy`), and merges a repeat of the same number within 24 hours into the open request, with the same answer as a new one so
-- the form cannot be used to ask "is this number known?". Answers { id, duplicate }.
create or replace function public.operator_lead_submit(p_payload jsonb, p_ip_hash text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name       text;
  v_restaurant text;
  v_city       text;
  v_mobile     text;
  v_version    text;
  v_source     text;
  v_locale     text;
  v_ip         text := btrim(coalesce(p_ip_hash, ''));
  v_id         uuid;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' or v_ip = '' then raise exception 'invalid'; end if;
  v_name       := btrim(regexp_replace(coalesce(p_payload ->> 'name', ''), '[[:cntrl:]\s]+', ' ', 'g'));
  v_restaurant := btrim(regexp_replace(coalesce(p_payload ->> 'restaurant', ''), '[[:cntrl:]\s]+', ' ', 'g'));
  v_city       := btrim(regexp_replace(coalesce(p_payload ->> 'city', ''), '[[:cntrl:]\s]+', ' ', 'g'));
  v_mobile     := coalesce(p_payload ->> 'mobile', '');
  v_version    := btrim(coalesce(p_payload ->> 'consentVersion', ''));
  v_source     := coalesce(nullif(btrim(coalesce(p_payload ->> 'source', '')), ''), 'callback-form');
  v_locale     := coalesce(nullif(btrim(coalesce(p_payload ->> 'locale', '')), ''), 'hi-Latn');

  if v_name = '' then raise exception 'name-required'; end if;
  if char_length(v_name) > 80 then raise exception 'field-too-long'; end if;
  if v_restaurant = '' then raise exception 'restaurant-required'; end if;
  if char_length(v_restaurant) > 120 then raise exception 'field-too-long'; end if;
  if v_city = '' then raise exception 'city-required'; end if;
  if char_length(v_city) > 60 then raise exception 'field-too-long'; end if;
  if v_mobile !~ '^[0-9]{10}$' then raise exception 'mobile-invalid'; end if;
  if p_payload -> 'consent' is distinct from 'true'::jsonb then raise exception 'consent-required'; end if;
  if v_version = '' then raise exception 'invalid'; end if;

  -- One submission at a time: the counts below are then exact (the volume is a handful an hour).
  perform pg_advisory_xact_lock(hashtext('platform_leads:submit'));

  -- The throttle comes FIRST, for every caller: a throttled address always gets the same refusal, so it cannot use the merge below to ask
  -- whether a number already has an open request.
  if (select count(*) from public.platform_leads t where t.ip_hash = v_ip and t.created_at > now() - interval '1 hour') >= 3 then raise exception 'too-many'; end if;
  if (select count(*) from public.platform_leads t where t.created_at > now() - interval '1 hour') >= 60 then raise exception 'busy'; end if;

  update public.platform_leads l
     set repeat_count = least(l.repeat_count + 1, 20),
         updated_at   = now(),
         restaurant   = case when l.restaurant = '' then v_restaurant else l.restaurant end,
         city         = case when l.city = '' then v_city else l.city end
   where l.id = (
     select x.id from public.platform_leads x
      where x.phone = v_mobile and x.status in ('new', 'contacted') and x.created_at > now() - interval '24 hours'
      order by x.created_at desc limit 1)
  returning l.id into v_id;
  if v_id is not null then return jsonb_build_object('id', v_id, 'duplicate', true); end if;

  insert into public.platform_leads (name, restaurant, city, phone, source, locale, consent_at, consent_version, ip_hash)
  values (v_name, v_restaurant, v_city, v_mobile, left(v_source, 40), left(v_locale, 20), now(), left(v_version, 40), v_ip)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'duplicate', false);
end
$$;

-- ── 4. Company staff: read and update ───────────────────────────────────────────────────────────────────────────────────
-- Filters (all optional): q (a part of the name, restaurant, city or number), status ('open' = new + contacted, or one state; omitted =
-- every state), limit (1-200, default 50), offset. Newest first.
-- -> { "total", "rows": [lead...], "stats": { "open", "new", "contacted", "converted", "spam", "archived", "total" } }
create or replace function public.platform_leads(p_filters jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q      text    := lower(nullif(btrim(coalesce(p_filters ->> 'q', '')), ''));
  -- A query made only of digits and phone punctuation is a number: it is matched against the stored ten digits, ignoring a +91, 91 or leading 0
  -- (at least three digits, so "Table 7" or a lone "7" never matches every number). Anything with letters in it only searches the texts.
  v_digits text    := case when v_q ~ '^[0-9+()\s.-]+$' then nullif(case when length(regexp_replace(v_q, '\D', '', 'g')) >= 11 then right(regexp_replace(v_q, '\D', '', 'g'), 10) else regexp_replace(v_q, '\D', '', 'g') end, '') end;
  v_status text    := coalesce(nullif(btrim(coalesce(p_filters ->> 'status', '')), ''), 'all');
  v_limit  integer := greatest(1, least(coalesce(nullif(p_filters ->> 'limit', '')::integer, 50), 200));
  v_offset integer := greatest(0, coalesce(nullif(p_filters ->> 'offset', '')::integer, 0));
begin
  perform app.require_platform();
  if v_status not in ('all', 'open', 'new', 'contacted', 'converted', 'spam', 'archived') then raise exception 'status-invalid'; end if;
  return (
    with f as (
      select l.* from public.platform_leads l
       where (v_q is null
              or position(v_q in lower(l.name)) > 0 or position(v_q in lower(l.restaurant)) > 0 or position(v_q in lower(l.city)) > 0
              or (v_digits is not null and length(v_digits) >= 3 and position(v_digits in l.phone) > 0))
         and (v_status = 'all' or (v_status = 'open' and l.status in ('new', 'contacted')) or l.status = v_status)
    )
    select jsonb_build_object(
      'total', (select count(*) from f),
      'rows', coalesce((
        select jsonb_agg(app.lead_json(l) order by l.created_at desc, l.id)
          from public.platform_leads l
         where l.id in (select x.id from f x order by x.created_at desc, x.id limit v_limit offset v_offset)
      ), '[]'::jsonb),
      'stats', (
        select jsonb_build_object(
          'open', count(*) filter (where status in ('new', 'contacted')), 'new', count(*) filter (where status = 'new'),
          'contacted', count(*) filter (where status = 'contacted'), 'converted', count(*) filter (where status = 'converted'),
          'spam', count(*) filter (where status = 'spam'), 'archived', count(*) filter (where status = 'archived'), 'total', count(*))
          from public.platform_leads)
    )
  );
end
$$;

-- Moves a lead to another state and/or rewrites its notes. A null `p_status` leaves the state as it is (a notes-only save must never undo
-- a change another person made a moment ago); a null `p_notes` leaves the notes as they are. Answers the updated lead.
create or replace function public.platform_lead_set_status(p_id uuid, p_status text, p_notes text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_row public.platform_leads;
begin
  perform app.require_platform();
  if p_status is not null and p_status not in ('new', 'contacted', 'converted', 'spam', 'archived') then raise exception 'status-invalid'; end if;
  if p_notes is not null and char_length(p_notes) > 2000 then raise exception 'text-invalid'; end if;
  update public.platform_leads l
     set status       = coalesce(p_status, l.status),
         notes        = coalesce(p_notes, l.notes),
         contacted_at = case when p_status = 'contacted' and l.contacted_at is null then now() else l.contacted_at end,
         updated_at   = now()
   where l.id = p_id
  returning l.* into v_row;
  if not found then raise exception 'not-found'; end if;
  return app.lead_json(v_row);
end
$$;

-- ── 5. Retention (service role only; the weekly cron calls it through /api/leads/purge) ─────────────────────────────────
-- Deletes every lead older than `p_months` months (default 12): a person's name and number are not kept longer than the notice says.
create or replace function public.operator_leads_purge(p_months integer default 12)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare v_n integer;
begin
  if p_months is null or p_months < 1 then raise exception 'invalid'; end if;
  delete from public.platform_leads l where l.created_at < now() - make_interval(months => p_months);
  get diagnostics v_n = row_count;
  return v_n;
end
$$;

-- ── 6. Who may call what ────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.operator_lead_submit(jsonb, text), public.operator_leads_purge(integer) from public, anon, authenticated;
grant execute on function public.operator_lead_submit(jsonb, text), public.operator_leads_purge(integer) to service_role;

revoke all on function public.platform_leads(jsonb), public.platform_lead_set_status(uuid, text, text) from public, anon;
grant execute on function public.platform_leads(jsonb), public.platform_lead_set_status(uuid, text, text) to authenticated, service_role;
