-- 2/4  Security: row-level security on every table, least-privilege grants, guard triggers, audit trail, storage, realtime.
--
-- Principles
--   * Deny by default. The public `anon` key can touch NO table directly; guests go through the security-definer functions in
--     20261201120200_guest_rpc.sql, which validate everything and price orders on the server.
--   * A signed-in user sees and changes only the restaurants they belong to, and only as far as their role allows:
--       owner / manager  everything for their restaurant (menu, offers, tables, team, settings)
--       kitchen / waiter orders and waiter calls (read, move forward, acknowledge)
--   * Helper functions live in the `app` schema, which the API does not expose, so they can never be called from a browser.

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to anon, authenticated, service_role;

-- ── Role helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function app.has_role(p_restaurant uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.restaurant_users ru
     where ru.restaurant_id = p_restaurant and ru.user_id = (select auth.uid()) and ru.is_active and ru.role = any (p_roles)
  )
$$;

create or replace function app.is_member(p_restaurant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.has_role(p_restaurant, array['owner', 'manager', 'kitchen', 'waiter'])
$$;

create or replace function app.is_manager(p_restaurant uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.has_role(p_restaurant, array['owner', 'manager'])
$$;

revoke all on function app.has_role(uuid, text[]), app.is_member(uuid), app.is_manager(uuid) from public;
grant execute on function app.has_role(uuid, text[]), app.is_member(uuid), app.is_manager(uuid) to authenticated, service_role;

-- ── Triggers ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function app.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end
$$;

-- A row never moves to another restaurant.
create or replace function app.lock_restaurant()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.restaurant_id is distinct from old.restaurant_id then
    raise exception 'restaurant_id cannot change' using errcode = '42501';
  end if;
  return new;
end
$$;

create or replace function app.restaurants_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- The slug is printed on QR codes and shared as a link, so it never changes after creation.
  if new.slug is distinct from old.slug then
    raise exception 'slug-locked' using errcode = '23514';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.timezone) then
    raise exception 'timezone-invalid' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end
$$;

-- Orders are created only by place_order(). After that a person may move one forward, hold it, tick its prep checklist and mark
-- it paid; money, numbering and ownership are frozen, and the server clock (not the browser) stamps accepted and closed times.
create or replace function app.orders_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  ladder constant text[] := array['pending', 'accepted', 'preparing', 'ready', 'completed'];
  was int;
  now_at int;
begin
  if new.id is distinct from old.id
     or new.restaurant_id is distinct from old.restaurant_id
     or new.order_number is distinct from old.order_number
     or new.subtotal is distinct from old.subtotal
     or new.discount_amount is distinct from old.discount_amount
     or new.tax_amount is distinct from old.tax_amount
     or new.tax_rate_bps is distinct from old.tax_rate_bps
     or new.total_amount is distinct from old.total_amount
     or new.promo_code is distinct from old.promo_code
     or new.instructions is distinct from old.instructions
     or new.table_id is distinct from old.table_id
     or new.customer_name is distinct from old.customer_name
     or new.customer_mobile is distinct from old.customer_mobile
     or new.payment_method is distinct from old.payment_method
     or new.idempotency_key is distinct from old.idempotency_key
     or new.guest_key is distinct from old.guest_key
     or new.created_at is distinct from old.created_at then
    raise exception 'order-immutable' using errcode = '42501';
  end if;

  -- The clock fields are the server's to write.
  new.accepted_at := old.accepted_at;
  new.closed_at := old.closed_at;

  if old.status in ('completed', 'cancelled') then
    if new.status is distinct from old.status or new.on_hold is distinct from old.on_hold or new.prep_checked is distinct from old.prep_checked then
      raise exception 'order-closed' using errcode = '23514';
    end if;
  elsif new.status is distinct from old.status then
    was := array_position(ladder, old.status::text);
    now_at := array_position(ladder, new.status::text);
    -- Forward only (skipping steps is fine), or cancelled from anywhere before the end.
    if new.status::text <> 'cancelled' and (now_at is null or now_at <= was) then
      raise exception 'order-status-backwards' using errcode = '23514';
    end if;
    if new.status::text <> 'pending' and old.accepted_at is null then
      new.accepted_at := now();
    end if;
    if new.status::text in ('completed', 'cancelled') then
      new.closed_at := now();
      new.on_hold := false;
    end if;
  end if;

  new.updated_at := now();
  return new;
end
$$;

-- Who changed what, for the places an owner needs to answer "who changed that price?".
create or replace function app.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  rid uuid := case when tg_table_name = 'restaurants' then (rec ->> 'id')::uuid else (rec ->> 'restaurant_id')::uuid end;
  diff jsonb;
begin
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)), '{}'::jsonb) into diff
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value and n.key not in ('updated_at', 'qr_token');
    if diff = '{}'::jsonb then return new; end if;
  else
    diff := rec - 'qr_token';
  end if;

  insert into public.audit_log (restaurant_id, actor_id, actor_email, action, entity, entity_id, changes)
  values (rid, auth.uid(), auth.jwt() ->> 'email', lower(tg_op), tg_table_name, rec ->> 'id', diff);
  return coalesce(new, old);
end
$$;

revoke all on function app.touch_updated_at(), app.lock_restaurant(), app.restaurants_guard(), app.orders_guard(), app.audit_row() from public;

create trigger restaurants_guard before update on public.restaurants for each row execute function app.restaurants_guard();
create trigger orders_guard before update on public.orders for each row execute function app.orders_guard();

create trigger touch before update on public.restaurant_users for each row execute function app.touch_updated_at();
create trigger touch before update on public.categories for each row execute function app.touch_updated_at();
create trigger touch before update on public.menu_items for each row execute function app.touch_updated_at();
create trigger touch before update on public.tables for each row execute function app.touch_updated_at();
create trigger touch before update on public.offers for each row execute function app.touch_updated_at();

create trigger lock_restaurant before update on public.categories for each row execute function app.lock_restaurant();
create trigger lock_restaurant before update on public.menu_items for each row execute function app.lock_restaurant();
create trigger lock_restaurant before update on public.tables for each row execute function app.lock_restaurant();
create trigger lock_restaurant before update on public.offers for each row execute function app.lock_restaurant();
create trigger lock_restaurant before update on public.restaurant_users for each row execute function app.lock_restaurant();
create trigger lock_restaurant before update on public.waiter_calls for each row execute function app.lock_restaurant();

create trigger audit after insert or update or delete on public.restaurants for each row execute function app.audit_row();
create trigger audit after insert or update or delete on public.restaurant_users for each row execute function app.audit_row();
create trigger audit after insert or update or delete on public.categories for each row execute function app.audit_row();
create trigger audit after insert or update or delete on public.menu_items for each row execute function app.audit_row();
create trigger audit after insert or update or delete on public.offers for each row execute function app.audit_row();
create trigger audit after insert or update or delete on public.tables for each row execute function app.audit_row();

-- ── Grants: start from nothing, give back only what is needed ─────────────────────────────────────────────────────────
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant select on public.restaurants, public.restaurant_users, public.categories, public.menu_items, public.tables, public.offers,
  public.orders, public.order_items, public.waiter_calls, public.audit_log to authenticated;

grant update (name, logo_url, brand_seed, currency, tax_rate_bps, enabled_locales, default_locale, timezone, require_table_token, is_active)
  on public.restaurants to authenticated;
grant insert, update, delete on public.categories, public.menu_items, public.offers, public.tables to authenticated;
grant update (status, on_hold, prep_checked, payment_status) on public.orders to authenticated;
grant update (acknowledged_at, acknowledged_by) on public.waiter_calls to authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- ── Row-level security ────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.restaurants enable row level security;
alter table public.restaurant_users enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.tables enable row level security;
alter table public.offers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_counters enable row level security;
alter table public.waiter_calls enable row level security;
alter table public.audit_log enable row level security;

-- The old policies identified a guest by a header any client could set. They are replaced by the guest_* functions.
drop policy if exists "Customer can create order" on public.orders;
drop policy if exists "Customer can read own orders" on public.orders;
drop policy if exists "Kitchen staff can read their restaurant orders" on public.orders;
drop policy if exists "Kitchen staff can update order status" on public.orders;
drop policy if exists "Customer can create order" on public.order_items;
drop policy if exists "Customer can read own order items" on public.order_items;
drop policy if exists "Kitchen Can Read Order Items of Their Restaurant" on public.order_items;

create policy restaurants_select on public.restaurants for select to authenticated using (app.is_member(id));
create policy restaurants_update on public.restaurants for update to authenticated using (app.is_manager(id)) with check (app.is_manager(id));

-- A person sees their own membership rows; owners and managers see their whole team. Team changes go through functions.
create policy restaurant_users_select on public.restaurant_users for select to authenticated
  using (user_id = (select auth.uid()) or app.is_manager(restaurant_id));

create policy categories_select on public.categories for select to authenticated using (app.is_member(restaurant_id));
create policy categories_write on public.categories for all to authenticated using (app.is_manager(restaurant_id)) with check (app.is_manager(restaurant_id));

create policy menu_items_select on public.menu_items for select to authenticated using (app.is_member(restaurant_id));
create policy menu_items_write on public.menu_items for all to authenticated using (app.is_manager(restaurant_id)) with check (app.is_manager(restaurant_id));

create policy offers_select on public.offers for select to authenticated using (app.is_member(restaurant_id));
create policy offers_write on public.offers for all to authenticated using (app.is_manager(restaurant_id)) with check (app.is_manager(restaurant_id));

create policy tables_select on public.tables for select to authenticated using (app.is_member(restaurant_id));
create policy tables_write on public.tables for all to authenticated using (app.is_manager(restaurant_id)) with check (app.is_manager(restaurant_id));

create policy orders_select on public.orders for select to authenticated using (app.is_member(restaurant_id));
create policy orders_update on public.orders for update to authenticated using (app.is_member(restaurant_id)) with check (app.is_member(restaurant_id));

create policy order_items_select on public.order_items for select to authenticated using (app.is_member(restaurant_id));

create policy waiter_calls_select on public.waiter_calls for select to authenticated using (app.is_member(restaurant_id));
create policy waiter_calls_update on public.waiter_calls for update to authenticated using (app.is_member(restaurant_id)) with check (app.is_member(restaurant_id));

create policy audit_log_select on public.audit_log for select to authenticated using (app.is_manager(restaurant_id));
-- order_counters has no policy on purpose: only the functions below, which run as their owner, may touch it.

-- ── Storage: one public bucket for logos and dish photos, writable only by a restaurant's owners and managers ─────────
-- Path convention: <restaurant_id>/<anything>. The first folder decides who may write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_insert on storage.objects;
drop policy if exists media_update on storage.objects;
drop policy if exists media_delete on storage.objects;

create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              and app.is_manager(((storage.foldername(name))[1])::uuid));
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         and app.is_manager(((storage.foldername(name))[1])::uuid));
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         and app.is_manager(((storage.foldername(name))[1])::uuid));

-- ── Realtime: the kitchen screen refreshes the moment an order or a waiter call changes (row-level security still applies) ─
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'waiter_calls') then
    alter publication supabase_realtime add table public.waiter_calls;
  end if;
end
$$;
