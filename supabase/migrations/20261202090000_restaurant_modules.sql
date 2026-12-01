-- 10/10  Modules: which screens a restaurant has, in what order, under what names. Managed in the database.
--
-- A "module" is one built screen of the back office (overview, orders, menu, offers, tables, staff, activity, settings) or the kitchen display.
-- A restaurant is given the modules its plan includes: the sidebar is built from this table, so a restaurant with three modules sees three.
-- `label` optionally renames a module for that restaurant, per language ({"en": "Dishes", "hi": "..."}); empty means the standard name.
--
-- It is enforced here, not just hidden in the menu: a restaurant without "offers" cannot create offers (row-level security), its guests
-- are not shown any, and a promo code is refused; without "orders" the order history function refuses, and so on for every module.
-- Restaurants cannot change their own modules (no write grant): the platform operator does, with scripts/tenants.mjs or the service key.

create table public.restaurant_modules (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  module_key text not null check (module_key in ('overview', 'orders', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen')),
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  label jsonb not null default '{}'::jsonb check (jsonb_typeof(label) = 'object'),
  primary key (restaurant_id, module_key)
);

alter table public.restaurant_modules enable row level security;
create policy restaurant_modules_select on public.restaurant_modules for select to authenticated using (app.is_member(restaurant_id));
grant select on public.restaurant_modules to authenticated;
grant all on public.restaurant_modules to service_role;

-- A module that has no row is off: a module added later is opt-in for every existing restaurant.
create or replace function app.module_enabled(p_restaurant uuid, p_key text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select m.is_enabled from public.restaurant_modules m where m.restaurant_id = p_restaurant and m.module_key = p_key), false)
$$;

create or replace function app.require_module(p_restaurant uuid, p_key text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.module_enabled(p_restaurant, p_key) then raise exception 'module-disabled' using errcode = '42501'; end if;
end
$$;

revoke all on function app.module_enabled(uuid, text), app.require_module(uuid, text) from public;
grant execute on function app.module_enabled(uuid, text), app.require_module(uuid, text) to authenticated, service_role;

-- Every new restaurant starts with every module on, in the standard order.
create or replace function app.seed_modules()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.restaurant_modules (restaurant_id, module_key, sort_order)
  select new.id, k, o from unnest(array['overview', 'orders', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen']) with ordinality as t(k, o);
  return new;
end
$$;
revoke all on function app.seed_modules() from public;
create trigger seed_modules after insert on public.restaurants for each row execute function app.seed_modules();

insert into public.restaurant_modules (restaurant_id, module_key, sort_order)
select r.id, t.k, t.o from public.restaurants r cross join unnest(array['overview', 'orders', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen']) with ordinality as t(k, o)
on conflict do nothing;

-- ── Enforcement in the functions that serve each module (their current definitions are patched, and a miss fails the migration) ───
do $$
declare
  spec record;
  def text;
  patched text;
begin
  for spec in
    select * from (values
      ('public.admin_overview(uuid)', 'overview'),
      ('public.admin_orders(uuid, jsonb)', 'orders'),
      ('public.staff_list(uuid)', 'staff'),
      ('public.staff_change(uuid, uuid, text, boolean)', 'staff'),
      ('public.categories_reorder(uuid, uuid[])', 'menu'),
      ('public.items_reorder(uuid, uuid, uuid[])', 'menu'),
      ('public.menu_import(uuid, jsonb)', 'menu'),
      ('public.tables_list(uuid)', 'tables'),
      ('public.tables_add(uuid)', 'tables'),
      ('public.tables_set_active(uuid, integer, boolean)', 'tables'),
      ('public.tables_rotate(uuid, integer)', 'tables')
    ) as v(fn, module_key)
  loop
    def := pg_get_functiondef(spec.fn::regprocedure);
    patched := replace(def, 'perform app.require_manager(p_restaurant);', format('perform app.require_manager(p_restaurant);%s  perform app.require_module(p_restaurant, %L);', E'\n', spec.module_key));
    if patched = def then raise exception 'could not patch %', spec.fn; end if;
    execute patched;
  end loop;

  -- The kitchen screen's functions.
  def := pg_get_functiondef('public.kitchen_snapshot(uuid)'::regprocedure);
  patched := replace(def, 'perform app.require_member(p_restaurant);', format('perform app.require_member(p_restaurant);%s  perform app.require_module(p_restaurant, ''kitchen'');', E'\n'));
  if patched = def then raise exception 'could not patch kitchen_snapshot'; end if;
  execute patched;

  for spec in select * from (values ('public.kitchen_toggle_checked(uuid, uuid)'), ('public.kitchen_ack_waiter(uuid)')) as v(fn) loop
    def := pg_get_functiondef(spec.fn::regprocedure);
    patched := replace(def, 'if v_restaurant is null or not app.is_member(v_restaurant) then', 'if v_restaurant is null or not app.is_member(v_restaurant) or not app.module_enabled(v_restaurant, ''kitchen'') then');
    if patched = def then raise exception 'could not patch %', spec.fn; end if;
    execute patched;
  end loop;

  -- Guests: no offers are shown, and a promo code is refused, where the offers module is off.
  def := pg_get_functiondef('public.guest_offers(uuid)'::regprocedure);
  patched := replace(def, 'where o.restaurant_id = p_restaurant', 'where o.restaurant_id = p_restaurant and app.module_enabled(p_restaurant, ''offers'')');
  if patched = def then raise exception 'could not patch guest_offers'; end if;
  execute patched;

  def := pg_get_functiondef('public.place_order(uuid, integer, jsonb, text, text, text, text, text, text, text)'::regprocedure);
  patched := replace(def, 'if p_promo is not null and btrim(p_promo) <> '''' then',
    format('if p_promo is not null and btrim(p_promo) <> '''' then%s      if not app.module_enabled(r.id, ''offers'') then return jsonb_build_object(''ok'', false, ''reason'', ''rejected''); end if;', E'\n'));
  if patched = def then raise exception 'could not patch place_order'; end if;
  execute patched;
end
$$;

-- ── Enforcement in row-level security: direct reads and writes of a module's tables ─────────────────────────────────────────────
do $$
declare
  v record;
begin
  for v in select * from (values ('categories', 'menu'), ('menu_items', 'menu'), ('offers', 'offers'), ('tables', 'tables')) as x(t, k) loop
    execute format('drop policy if exists %I on public.%I', v.t || '_insert', v.t);
    execute format('drop policy if exists %I on public.%I', v.t || '_update', v.t);
    execute format('drop policy if exists %I on public.%I', v.t || '_delete', v.t);
    execute format('create policy %I on public.%I for insert to authenticated with check (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, %L))', v.t || '_insert', v.t, v.k);
    execute format('create policy %I on public.%I for update to authenticated using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, %L)) with check (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, %L))', v.t || '_update', v.t, v.k, v.k);
    execute format('create policy %I on public.%I for delete to authenticated using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, %L))', v.t || '_delete', v.t, v.k);
  end loop;
end
$$;

drop policy if exists audit_log_select on public.audit_log;
create policy audit_log_select on public.audit_log for select to authenticated using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'activity'));

drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders for update to authenticated
  using (app.is_member(restaurant_id) and app.module_enabled(restaurant_id, 'kitchen'))
  with check (app.is_member(restaurant_id) and app.module_enabled(restaurant_id, 'kitchen'));

drop policy if exists restaurants_update on public.restaurants;
create policy restaurants_update on public.restaurants for update to authenticated
  using (app.is_manager(id) and app.module_enabled(id, 'settings'))
  with check (app.is_manager(id) and app.module_enabled(id, 'settings'));
