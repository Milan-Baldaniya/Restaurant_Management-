-- Guest reviews: a guest who scanned a table QR rates the restaurant on the menu, is handed to Google's own "write a review" page, and the owner
-- manages the entries from the back office (module `reviews`, on for Free and Pro).
--
-- Google does not let any app post a review for a guest, so we only record that the guest OPENED the Google page (google_opened_at). Every guest
-- who rates gets the same Google button whatever the stars (Google's policy forbids review gating).
-- Guest-written rows (source = 'guest') are locked: the owner can add a private note and delete. Rows the owner adds (source = 'manual') are
-- fully editable. Guests reach the table only through the two functions below (anon has no table rights).

-- ── The restaurant's Google review link ─────────────────────────────────────────────────────────────────────────────────────────
alter table public.restaurants
  add column if not exists google_review_url text;
alter table public.restaurants drop constraint if exists restaurants_google_review_url_check;
alter table public.restaurants add constraint restaurants_google_review_url_check
  check (google_review_url is null or (
    char_length(google_review_url) <= 300
    and google_review_url ~ '^https://(search\.google\.com|g\.page|maps\.app\.goo\.gl|www\.google\.com|google\.com|goo\.gl)/[^[:space:]]+$'
  ));
grant update (google_review_url) on public.restaurants to authenticated;

-- ── Module `reviews` (the key is only allowed here; the feature is switched on for restaurants by 20261221120100_guest_reviews_enable.sql) ──
-- TWO STEPS ON PURPOSE: the deployed back office looks every module row up in its own catalog and crashes on a key it does not know, so this file
-- adds nothing a running build can trip over (a wider check, a nullable column, a table, two functions). Deploy the code that knows `reviews`,
-- then apply the enable file.
alter table public.restaurant_modules drop constraint restaurant_modules_module_key_check;
alter table public.restaurant_modules add constraint restaurant_modules_module_key_check
  check (module_key in ('overview', 'orders', 'invoices', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen'));

-- ── guest_reviews ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.guest_reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_number integer check (table_number is null or table_number between 0 and 999),
  order_id uuid references public.orders (id) on delete set null,
  guest_key text check (guest_key is null or char_length(guest_key) between 16 and 128),
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  guest_name text check (guest_name is null or char_length(guest_name) <= 60),
  source text not null default 'guest' check (source in ('guest', 'manual')),
  owner_note text check (owner_note is null or char_length(owner_note) <= 500),
  reviewed_at timestamptz not null default now(),
  google_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guest_reviews_restaurant_idx on public.guest_reviews (restaurant_id, reviewed_at desc);
create index if not exists guest_reviews_guest_idx on public.guest_reviews (restaurant_id, guest_key, reviewed_at desc) where guest_key is not null;

alter table public.guest_reviews enable row level security;
revoke all on public.guest_reviews from anon, authenticated;
grant select, insert, update, delete on public.guest_reviews to authenticated;
grant all on public.guest_reviews to service_role;

drop policy if exists guest_reviews_select on public.guest_reviews;
drop policy if exists guest_reviews_insert on public.guest_reviews;
drop policy if exists guest_reviews_update on public.guest_reviews;
drop policy if exists guest_reviews_delete on public.guest_reviews;
create policy guest_reviews_select on public.guest_reviews for select to authenticated
  using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'reviews'));
create policy guest_reviews_insert on public.guest_reviews for insert to authenticated
  with check (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'reviews') and source = 'manual');
create policy guest_reviews_update on public.guest_reviews for update to authenticated
  using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'reviews'))
  with check (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'reviews'));
create policy guest_reviews_delete on public.guest_reviews for delete to authenticated
  using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'reviews'));

-- Owner edits: a guest-written row keeps its stars, comment, name, time and guest fields; only the private note can change. A row never
-- moves to another restaurant and never changes its source.
create or replace function app.guest_reviews_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.restaurant_id is distinct from old.restaurant_id or new.source is distinct from old.source then
    raise exception 'review-locked' using errcode = '23514';
  end if;
  if old.source = 'guest' and current_user in ('authenticated', 'anon') and (
       new.rating is distinct from old.rating or new.comment is distinct from old.comment or new.guest_name is distinct from old.guest_name
       or new.reviewed_at is distinct from old.reviewed_at or new.table_number is distinct from old.table_number
       or new.order_id is distinct from old.order_id or new.guest_key is distinct from old.guest_key
       or new.google_opened_at is distinct from old.google_opened_at) then
    raise exception 'review-locked' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end
$$;
revoke all on function app.guest_reviews_guard() from public;
drop trigger if exists guest_reviews_guard on public.guest_reviews;
create trigger guest_reviews_guard before update on public.guest_reviews for each row execute function app.guest_reviews_guard();

-- Who edited or deleted what (a guest's own submit is not logged: it would only record a device key).
drop trigger if exists audit on public.guest_reviews;
create trigger audit after update or delete on public.guest_reviews for each row execute function app.audit_row();

-- ── guest_submit_review ───────────────────────────────────────────────────────────────────────────────────────────────────────
-- p_table is the table number from the scanned link (like call_waiter): a table that does not exist or is switched off is refused, which is the
-- "only after scanning the QR" check. At most one review per device per restaurant per 12 h (a repeat within 30 minutes edits the same row), and
-- at most 30 per table per hour.
create or replace function public.guest_submit_review(
  p_restaurant uuid, p_table integer, p_guest_key text, p_rating integer, p_comment text default null, p_name text default null, p_order uuid default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_comment text := nullif(btrim(coalesce(p_comment, '')), '');
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
  v_order uuid;
  v_prev public.guest_reviews%rowtype;
  v_id uuid;
begin
  if p_guest_key is null or char_length(p_guest_key) not between 16 and 128 or p_rating is null or p_rating not between 1 and 5
     or (v_comment is not null and char_length(v_comment) > 500) or (v_name is not null and char_length(v_name) > 60) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  if p_table is null or not exists (
    select 1 from public.tables t join public.restaurants r on r.id = t.restaurant_id and r.is_active
     where t.restaurant_id = p_restaurant and t.table_number = p_table and t.is_active
  ) or not app.module_enabled(p_restaurant, 'reviews') then
    return jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;

  if p_order is not null then
    select o.id into v_order from public.orders o where o.id = p_order and o.restaurant_id = p_restaurant and o.guest_key = p_guest_key;
  end if;

  select * into v_prev from public.guest_reviews
   where restaurant_id = p_restaurant and guest_key = p_guest_key and source = 'guest' and reviewed_at > now() - interval '12 hours'
   order by reviewed_at desc limit 1;
  if found then
    if v_prev.created_at > now() - interval '30 minutes' then
      update public.guest_reviews set rating = p_rating, comment = v_comment, guest_name = v_name,
             order_id = coalesce(v_order, order_id), updated_at = now()
       where id = v_prev.id;
      return jsonb_build_object('ok', true, 'id', v_prev.id);
    end if;
    return jsonb_build_object('ok', false, 'reason', 'throttled');
  end if;

  if (select count(*) from public.guest_reviews
       where restaurant_id = p_restaurant and table_number = p_table and source = 'guest' and created_at > now() - interval '1 hour') >= 30 then
    return jsonb_build_object('ok', false, 'reason', 'throttled');
  end if;

  insert into public.guest_reviews (restaurant_id, table_number, order_id, guest_key, rating, comment, guest_name, source)
  values (p_restaurant, p_table, v_order, p_guest_key, p_rating, v_comment, v_name, 'guest')
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end
$$;

-- ── guest_review_opened_google ────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.guest_review_opened_google(p_review uuid, p_guest_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  update public.guest_reviews set google_opened_at = coalesce(google_opened_at, now())
   where id = p_review and guest_key = p_guest_key and source = 'guest';
  return jsonb_build_object('ok', found);
end
$$;

revoke all on function public.guest_submit_review(uuid, integer, text, integer, text, text, uuid), public.guest_review_opened_google(uuid, text) from public;
grant execute on function public.guest_submit_review(uuid, integer, text, integer, text, text, uuid), public.guest_review_opened_google(uuid, text)
  to anon, authenticated, service_role;

-- ── guest_entry: the review link and whether reviews are on ────────────────────────────────────────────────────────────────────
do $$
declare
  def text;
  patched text;
begin
  def := pg_get_functiondef('public.guest_entry(text, integer, text)'::regprocedure);
  patched := replace(def, '''features'', jsonb_build_object(''ordering'', r.plan = ''pro'')',
                     '''features'', jsonb_build_object(''ordering'', r.plan = ''pro'', ''reviews'', app.module_enabled(r.id, ''reviews'')), ''googleReviewUrl'', r.google_review_url');
  if patched = def then raise exception 'could not patch guest_entry'; end if;
  execute patched;
end
$$;
