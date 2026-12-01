-- 4/4  The staff side: kitchen, dashboard, team, menu tools, tables and order search.
--
-- Plain reads and writes (menu, offers, settings) go straight to the tables under row-level security. These functions exist where
-- a rule must hold atomically on the server (team changes, numbering, imports), where the browser must never choose a secret
-- (table QR tokens), or where one round trip beats many (kitchen snapshot, dashboard, filtered order search).
-- Every function checks the caller's role itself and fails with a stable code the UI turns into the user's language.

create or replace function app.require_manager(p_restaurant uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_manager(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
end
$$;

create or replace function app.require_member(p_restaurant uuid)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_member(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
end
$$;

revoke all on function app.require_manager(uuid), app.require_member(uuid) from public;
grant execute on function app.require_manager(uuid), app.require_member(uuid) to authenticated, service_role;

-- ── Kitchen ───────────────────────────────────────────────────────────────────────────────────────────────────────────
-- Everything the kitchen screen shows, in one round trip, so the board, the alerts and the history can never disagree.
create or replace function public.kitchen_snapshot(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_member(p_restaurant);
  return jsonb_build_object(
    'active', coalesce((
      select jsonb_agg(app.order_json(o.id) order by o.created_at)
        from public.orders o where o.restaurant_id = p_restaurant and o.status not in ('completed', 'cancelled')), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(app.order_json(h.id) order by h.created_at desc)
        from (select id, created_at from public.orders where restaurant_id = p_restaurant and status in ('completed', 'cancelled')
               order by created_at desc limit 200) h), '[]'::jsonb),
    'waiterCalls', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'tableNumber', w.table_number, 'createdAt', w.created_at, 'acknowledgedAt', w.acknowledged_at) order by w.created_at)
        from public.waiter_calls w where w.restaurant_id = p_restaurant and w.acknowledged_at is null), '[]'::jsonb)
  );
end
$$;

-- ── Dashboard: "today" is the restaurant's own day, whatever time zone the viewer is in ───────────────────────────────
create or replace function public.admin_overview(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_tz text;
  v_today date;
begin
  perform app.require_manager(p_restaurant);
  select timezone into v_tz from public.restaurants where id = p_restaurant;
  v_today := (now() at time zone v_tz)::date;

  return (
    with days as (
      select d::date as day from generate_series((v_today - 6)::timestamp, v_today::timestamp, interval '1 day') d
    ),
    sales as (
      select (o.created_at at time zone v_tz)::date as day, count(*) as n, coalesce(sum(o.total_amount), 0) as revenue
        from public.orders o
       where o.restaurant_id = p_restaurant and o.status <> 'cancelled'
         and o.created_at >= ((v_today - 6)::timestamp at time zone v_tz)
       group by 1
    ),
    week as (
      select d.day, coalesce(s.n, 0) as n, coalesce(s.revenue, 0) as revenue from days d left join sales s using (day)
    )
    select jsonb_build_object(
      'today', (select jsonb_build_object(
          'orders', w.n, 'revenue', w.revenue, 'averageTicket', case when w.n = 0 then 0 else round(w.revenue / w.n, 2) end,
          'active', (select count(*) from public.orders where restaurant_id = p_restaurant and status not in ('completed', 'cancelled')))
        from week w where w.day = v_today),
      'yesterday', (select jsonb_build_object('orders', w.n, 'revenue', w.revenue, 'averageTicket', case when w.n = 0 then 0 else round(w.revenue / w.n, 2) end)
        from week w where w.day = v_today - 1),
      'week', (select jsonb_agg(jsonb_build_object('date', to_char(w.day, 'YYYY-MM-DD'), 'revenue', w.revenue, 'orders', w.n) order by w.day) from week w),
      'recent', coalesce((select jsonb_agg(app.order_json(r.id) order by r.created_at desc)
        from (select id, created_at from public.orders where restaurant_id = p_restaurant order by created_at desc limit 8) r), '[]'::jsonb)
    )
  );
end
$$;

-- ── Orders: filtered, searchable, keyset-paged history for the back office ────────────────────────────────────────────
-- p_filters: { status: [..], from: ts, to: ts, table: n, payment: "cash"|"upi", q: "text or #number", limit: n, before: {createdAt, id} }
create or replace function public.admin_orders(p_restaurant uuid, p_filters jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit integer := least(greatest(coalesce((p_filters ->> 'limit')::integer, 50), 1), 200);
  v_status text[] := case when jsonb_typeof(p_filters -> 'status') = 'array' then array(select jsonb_array_elements_text(p_filters -> 'status')) end;
  v_from timestamptz := nullif(p_filters ->> 'from', '')::timestamptz;
  v_to timestamptz := nullif(p_filters ->> 'to', '')::timestamptz;
  v_table integer := nullif(p_filters ->> 'table', '')::integer;
  v_payment text := nullif(p_filters ->> 'payment', '');
  v_q text := nullif(btrim(coalesce(p_filters ->> 'q', '')), '');
  v_like text;
  v_number text;
  v_before_at timestamptz := nullif(p_filters -> 'before' ->> 'createdAt', '')::timestamptz;
  v_before_id uuid := nullif(p_filters -> 'before' ->> 'id', '')::uuid;
begin
  perform app.require_manager(p_restaurant);
  if v_q is not null then
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    v_number := regexp_replace(v_q, '^#', '');
  end if;

  return (
    with matched as (
      select o.id, o.created_at, o.total_amount, o.status
        from public.orders o
        left join public.tables t on t.id = o.table_id
       where o.restaurant_id = p_restaurant
         and (v_status is null or o.status::text = any (v_status))
         and (v_from is null or o.created_at >= v_from)
         and (v_to is null or o.created_at < v_to)
         and (v_table is null or t.table_number = v_table)
         and (v_payment is null or o.payment_method = v_payment)
         and (v_q is null
              or o.order_number::text = v_number
              or o.customer_name ilike v_like
              or o.customer_mobile like v_like
              or exists (select 1 from public.order_items i where i.order_id = o.id and i.name ilike v_like))
    ),
    page as (
      select m.id, m.created_at from matched m
       where v_before_at is null or (m.created_at, m.id) < (v_before_at, v_before_id)
       order by m.created_at desc, m.id desc
       limit v_limit + 1
    )
    select jsonb_build_object(
      'orders', coalesce((select jsonb_agg(app.order_json(p.id, true) order by p.created_at desc, p.id desc)
                           from (select * from page order by created_at desc, id desc limit v_limit) p), '[]'::jsonb),
      'hasMore', (select count(*) > v_limit from page),
      'summary', (select jsonb_build_object('orders', count(*), 'revenue', coalesce(sum(m.total_amount) filter (where m.status <> 'cancelled'), 0)) from matched m)
    )
  );
end
$$;

-- ── Team ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.staff_list(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ru.id, 'name', coalesce(ru.display_name, split_part(ru.email, '@', 1)), 'email', ru.email, 'role', ru.role, 'isActive', ru.is_active
    ) order by case ru.role when 'owner' then 0 when 'manager' then 1 when 'kitchen' then 2 else 3 end, ru.created_at)
    from public.restaurant_users ru where ru.restaurant_id = p_restaurant), '[]'::jsonb);
end
$$;

-- The rules a team change must pass, in one place: nobody can strand a restaurant without an owner, a manager cannot touch an
-- owner, and nobody switches themselves off. `null` for role or active leaves it as it is.
create or replace function public.staff_change(p_restaurant uuid, p_id uuid, p_role text default null, p_active boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  m public.restaurant_users%rowtype;
  v_role text;
  v_active boolean;
begin
  perform app.require_manager(p_restaurant);
  select role into v_actor_role from public.restaurant_users where restaurant_id = p_restaurant and user_id = v_actor and is_active;

  select * into m from public.restaurant_users where id = p_id and restaurant_id = p_restaurant for update;
  if not found then raise exception 'not-found'; end if;

  v_role := coalesce(p_role, m.role);
  v_active := coalesce(p_active, m.is_active);
  if v_role not in ('owner', 'manager', 'kitchen', 'waiter') then raise exception 'role-invalid'; end if;

  if v_actor_role = 'manager' and (m.role = 'owner' or v_role = 'owner') and (m.role <> v_role or m.is_active <> v_active) then
    raise exception 'manager-cannot-change-owner';
  end if;
  if m.user_id = v_actor and m.is_active and not v_active then raise exception 'cannot-deactivate-self'; end if;
  if m.role = 'owner' and m.is_active and (v_role <> 'owner' or not v_active)
     and (select count(*) from public.restaurant_users where restaurant_id = p_restaurant and role = 'owner' and is_active) <= 1 then
    raise exception 'last-owner';
  end if;

  update public.restaurant_users set role = v_role, is_active = v_active where id = p_id;
  return public.staff_list(p_restaurant);
end
$$;

-- May this person invite someone into this role? (A manager cannot create an owner.) Called by the invite route before it
-- creates anything.
create or replace function public.staff_can_invite(p_restaurant uuid, p_role text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when p_role not in ('owner', 'manager', 'kitchen', 'waiter') then false
    when p_role = 'owner' then app.has_role(p_restaurant, array['owner'])
    else app.is_manager(p_restaurant)
  end
$$;

-- Adds (or re-activates) a team member. Only the server's service key can call it, after the invite route has checked
-- staff_can_invite as the signed-in person.
create or replace function public.staff_add_member(p_restaurant uuid, p_user uuid, p_email text, p_name text, p_role text, p_invited_by uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('owner', 'manager', 'kitchen', 'waiter') then raise exception 'role-invalid'; end if;
  insert into public.restaurant_users (restaurant_id, user_id, role, email, display_name, is_active, invited_by)
  values (p_restaurant, p_user, p_role, lower(btrim(p_email)), nullif(btrim(coalesce(p_name, '')), ''), true, p_invited_by)
  on conflict (restaurant_id, user_id) do update
    set role = excluded.role, is_active = true, email = excluded.email, display_name = coalesce(excluded.display_name, public.restaurant_users.display_name);
end
$$;

-- ── Menu tools ────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.categories_reorder(p_restaurant uuid, p_ids uuid[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  update public.categories c set sort_order = o.pos
    from (select t.id, t.pos::integer from unnest(p_ids) with ordinality as t(id, pos)) o
   where c.id = o.id and c.restaurant_id = p_restaurant;
end
$$;

create or replace function public.items_reorder(p_restaurant uuid, p_category uuid, p_ids uuid[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  update public.menu_items m set sort_order = o.pos
    from (select t.id, t.pos::integer from unnest(p_ids) with ordinality as t(id, pos)) o
   where m.id = o.id and m.restaurant_id = p_restaurant and m.category_id = p_category;
end
$$;

-- Bulk import from a spreadsheet. p_rows: [{category, name, description, price, dietary, available, popular}, ...] (max 500).
-- A dish with the same name in the same category is updated, anything else is created, and a missing category is created.
-- A bad row is skipped and reported; it never blocks the good ones.
create or replace function public.menu_import(p_restaurant uuid, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb;
  v_index integer := 0;
  v_cat_name text;
  v_name text;
  v_price numeric;
  v_dietary text;
  v_cat uuid;
  v_item uuid;
  v_created_categories integer := 0;
  v_created integer := 0;
  v_updated integer := 0;
  v_errors jsonb := '[]'::jsonb;
begin
  perform app.require_manager(p_restaurant);
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then raise exception 'rows-invalid'; end if;
  if jsonb_array_length(p_rows) > 500 then raise exception 'too-many-rows'; end if;

  for v_row in select * from jsonb_array_elements(p_rows) loop
    v_index := v_index + 1;
    begin
      v_cat_name := btrim(coalesce(v_row ->> 'category', ''));
      v_name := btrim(coalesce(v_row ->> 'name', ''));
      -- Spreadsheet prices arrive as "250", 250, "₹1,200" or "12.50"; anything else is a bad row, not a crash.
      v_price := case
        when regexp_replace(btrim(coalesce(v_row ->> 'price', '')), '[,\s₹$]', '', 'g') ~ '^[0-9]+(\.[0-9]{1,2})?$'
          then regexp_replace(btrim(v_row ->> 'price'), '[,\s₹$]', '', 'g')::numeric
        else null end;
      v_dietary := case lower(btrim(coalesce(v_row ->> 'dietary', '')))
        when 'veg' then 'veg' when 'vegetarian' then 'veg'
        when 'non_veg' then 'non_veg' when 'non-veg' then 'non_veg' when 'nonveg' then 'non_veg' when 'non veg' then 'non_veg'
        when 'egg' then 'egg' else null end;

      if v_cat_name = '' or char_length(v_cat_name) > 60 then raise exception 'category-invalid'; end if;
      if v_name = '' or char_length(v_name) > 80 then raise exception 'name-invalid'; end if;
      if v_price is null or v_price < 0 or v_price >= 1000000 then raise exception 'price-invalid'; end if;

      select id into v_cat from public.categories where restaurant_id = p_restaurant and lower(name) = lower(v_cat_name) limit 1;
      if v_cat is null then
        insert into public.categories (restaurant_id, name, sort_order)
        values (p_restaurant, v_cat_name, coalesce((select max(sort_order) from public.categories where restaurant_id = p_restaurant), 0) + 1)
        returning id into v_cat;
        v_created_categories := v_created_categories + 1;
      end if;

      select id into v_item from public.menu_items where restaurant_id = p_restaurant and category_id = v_cat and lower(name) = lower(v_name) limit 1;
      if v_item is null then
        insert into public.menu_items (restaurant_id, category_id, name, description, price, dietary, is_available, is_popular, sort_order)
        values (
          p_restaurant, v_cat, v_name, left(nullif(btrim(coalesce(v_row ->> 'description', '')), ''), 500), round(v_price, 2), v_dietary,
          coalesce((v_row ->> 'available')::boolean, true), coalesce((v_row ->> 'popular')::boolean, false),
          coalesce((select max(sort_order) from public.menu_items where category_id = v_cat), 0) + 1);
        v_created := v_created + 1;
      else
        update public.menu_items set
          price = round(v_price, 2),
          description = coalesce(left(nullif(btrim(coalesce(v_row ->> 'description', '')), ''), 500), description),
          dietary = coalesce(v_dietary, dietary),
          is_available = coalesce((v_row ->> 'available')::boolean, is_available),
          is_popular = coalesce((v_row ->> 'popular')::boolean, is_popular)
        where id = v_item;
        v_updated := v_updated + 1;
      end if;
    exception when others then
      v_errors := v_errors || jsonb_build_object('row', v_index, 'reason', case when sqlerrm in ('category-invalid', 'name-invalid', 'price-invalid') then sqlerrm else 'row-invalid' end);
    end;
  end loop;

  return jsonb_build_object('categoriesCreated', v_created_categories, 'created', v_created, 'updated', v_updated, 'errors', v_errors);
end
$$;

-- ── Tables ────────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function app.table_json(t public.tables)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('number', t.table_number, 'isActive', t.is_active, 'qrToken', t.qr_token, 'qrRotatedAt', t.qr_rotated_at)
$$;

create or replace function public.tables_list(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  return coalesce((select jsonb_agg(app.table_json(t) order by t.table_number) from public.tables t where t.restaurant_id = p_restaurant), '[]'::jsonb);
end
$$;

create or replace function public.tables_add(p_restaurant uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  insert into public.tables (restaurant_id, table_number)
  select p_restaurant, coalesce(max(table_number), 0) + 1 from public.tables where restaurant_id = p_restaurant;
  return public.tables_list(p_restaurant);
end
$$;

create or replace function public.tables_set_active(p_restaurant uuid, p_number integer, p_active boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  update public.tables set is_active = p_active where restaurant_id = p_restaurant and table_number = p_number;
  if not found then raise exception 'not-found'; end if;
  return public.tables_list(p_restaurant);
end
$$;

-- The server picks the new secret. Printed codes carrying the old one are refused from this moment on.
create or replace function public.tables_rotate(p_restaurant uuid, p_number integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  update public.tables set qr_token = encode(extensions.gen_random_bytes(8), 'hex'), qr_rotated_at = now()
   where restaurant_id = p_restaurant and table_number = p_number;
  if not found then raise exception 'not-found'; end if;
  return public.tables_list(p_restaurant);
end
$$;

-- ── Onboarding: any signed-in person can open a restaurant and becomes its owner ──────────────────────────────────────
create or replace function public.create_restaurant(p_name text, p_slug text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_email text := lower(auth.jwt() ->> 'email');
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
begin
  if v_user is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_name = '' or char_length(v_name) > 80 then raise exception 'name-required'; end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 40 or v_slug = any (array['demo', 'admin', 'kitchen', 'api', 'auth']) then
    raise exception 'slug-invalid';
  end if;
  if (select count(*) from public.restaurant_users where user_id = v_user and role = 'owner' and is_active) >= 5 then raise exception 'restaurant-limit'; end if;

  begin
    insert into public.restaurants (name, slug) values (v_name, v_slug) returning id into v_id;
  exception when unique_violation then
    raise exception 'slug-taken';
  end;

  -- A takeaway counter (0) and five tables to start with.
  insert into public.tables (restaurant_id, table_number) select v_id, n from generate_series(0, 5) n;
  insert into public.restaurant_users (restaurant_id, user_id, role, email, display_name)
  values (v_id, v_user, 'owner', v_email, initcap(split_part(coalesce(v_email, ''), '@', 1)));

  return jsonb_build_object('id', v_id, 'slug', v_slug);
end
$$;

-- ── Who may call what ─────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.kitchen_snapshot(uuid), public.admin_overview(uuid), public.admin_orders(uuid, jsonb),
  public.staff_list(uuid), public.staff_change(uuid, uuid, text, boolean), public.staff_can_invite(uuid, text),
  public.staff_add_member(uuid, uuid, text, text, text, uuid), public.categories_reorder(uuid, uuid[]), public.items_reorder(uuid, uuid, uuid[]),
  public.menu_import(uuid, jsonb), public.tables_list(uuid), public.tables_add(uuid), public.tables_set_active(uuid, integer, boolean),
  public.tables_rotate(uuid, integer), public.create_restaurant(text, text) from public;

revoke all on function app.table_json(public.tables) from public;
grant execute on function app.table_json(public.tables) to authenticated, service_role;

grant execute on function public.kitchen_snapshot(uuid), public.admin_overview(uuid), public.admin_orders(uuid, jsonb),
  public.staff_list(uuid), public.staff_change(uuid, uuid, text, boolean), public.staff_can_invite(uuid, text),
  public.categories_reorder(uuid, uuid[]), public.items_reorder(uuid, uuid, uuid[]), public.menu_import(uuid, jsonb),
  public.tables_list(uuid), public.tables_add(uuid), public.tables_set_active(uuid, integer, boolean), public.tables_rotate(uuid, integer),
  public.create_restaurant(text, text) to authenticated, service_role;

-- Only the server's own key may add people to a team.
grant execute on function public.staff_add_member(uuid, uuid, text, text, text, uuid) to service_role;
