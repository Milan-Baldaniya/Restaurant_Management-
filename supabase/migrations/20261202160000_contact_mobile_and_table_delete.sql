-- 13/13  Standardized contact mobile numbers (with optional email) and table QR deletion.
--
--   * Adds `mobile` (10-digit, per-restaurant unique) to `public.restaurant_users`.
--   * Updates `staff_list`, `staff_add_member`, `platform_customer`, `platform_customers`, and `app.audit_row()`
--     to store, return, search, and label members with 10-digit mobile numbers and optional email addresses.
--   * Adds `service_role`-only `operator_account_lookup` (1:1 mobile-to-auth-user conflict checks) and
--     `operator_resolve_login_email` (10-digit mobile -> auth email lookup for sign-in).
--   * Updates `app.orders_guard()` so `orders_table_fkey ON DELETE SET NULL (table_id)` works when deleting a
--     table that has historical orders, and adds `public.tables_delete(uuid, integer)`.

-- ── 1. restaurant_users.mobile ──────────────────────────────────────────────────────────────────────────────────────
alter table public.restaurant_users add column if not exists mobile text;

alter table public.restaurant_users drop constraint if exists restaurant_users_mobile_check;
alter table public.restaurant_users
  add constraint restaurant_users_mobile_check check (mobile is null or mobile ~ '^[0-9]{10}$');

create unique index if not exists restaurant_users_mobile_unique
  on public.restaurant_users (restaurant_id, mobile)
  where mobile is not null;

create index if not exists restaurant_users_mobile_idx
  on public.restaurant_users (mobile)
  where mobile is not null;

-- ── 2. Updated RPCs & audit trigger ─────────────────────────────────────────────────────────────────────────────────
create or replace function public.staff_list(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'staff');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', ru.id,
      'userId', ru.user_id,
      'name', coalesce(ru.display_name, nullif(split_part(coalesce(ru.email, ''), '@', 1), ''), ru.mobile),
      'email', ru.email,
      'mobile', ru.mobile,
      'loginId', coalesce(nullif(ru.email, ''), ru.mobile),
      'role', ru.role,
      'isActive', ru.is_active
    ) order by case ru.role when 'owner' then 0 when 'manager' then 1 when 'kitchen' then 2 else 3 end, ru.created_at)
    from public.restaurant_users ru where ru.restaurant_id = p_restaurant), '[]'::jsonb);
end
$$;

revoke all on function public.staff_list(uuid) from public;
grant execute on function public.staff_list(uuid) to authenticated, service_role;

drop function if exists public.staff_add_member(uuid, uuid, text, text, text, uuid);

create or replace function public.staff_add_member(
  p_restaurant uuid,
  p_user uuid,
  p_email text,
  p_name text,
  p_role text,
  p_invited_by uuid,
  p_mobile text default null
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_mobile text := nullif(btrim(coalesce(p_mobile, '')), '');
  v_name text := nullif(btrim(coalesce(p_name, '')), '');
begin
  if p_role not in ('owner', 'manager', 'kitchen', 'waiter') then raise exception 'role-invalid'; end if;
  if v_mobile is not null and v_mobile !~ '^[0-9]{10}$' then raise exception 'mobile-invalid'; end if;
  if v_email is null and v_mobile is null then raise exception 'contact-required'; end if;

  insert into public.restaurant_users (restaurant_id, user_id, role, email, mobile, display_name, is_active, invited_by)
  values (p_restaurant, p_user, p_role, v_email, v_mobile, v_name, true, p_invited_by)
  on conflict (restaurant_id, user_id) do update
    set role = excluded.role,
        is_active = true,
        email = coalesce(excluded.email, public.restaurant_users.email),
        mobile = coalesce(excluded.mobile, public.restaurant_users.mobile),
        display_name = coalesce(excluded.display_name, public.restaurant_users.display_name);
end
$$;

revoke all on function public.staff_add_member(uuid, uuid, text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.staff_add_member(uuid, uuid, text, text, text, uuid, text) to service_role;

create or replace function public.platform_customer(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  r public.restaurants%rowtype;
  a public.platform_accounts%rowtype;
begin
  perform app.require_platform();
  select * into r from public.restaurants where id = p_restaurant;
  if not found then raise exception 'not-found'; end if;
  select * into a from public.platform_accounts where restaurant_id = p_restaurant;
  return jsonb_build_object(
    'id', r.id, 'name', r.name, 'slug', r.slug, 'plan', r.plan, 'planChangedAt', r.plan_changed_at, 'isActive', r.is_active, 'createdAt', r.created_at,
    'currency', r.currency, 'timezone', r.timezone, 'logoUrl', r.logo_url,
    'account', jsonb_build_object('status', a.status, 'contactName', a.contact_name, 'contactEmail', a.contact_email, 'contactPhone', a.contact_phone,
                                  'city', a.city, 'source', a.source, 'notes', a.notes, 'trialEndsAt', a.trial_ends_at, 'updatedAt', a.updated_at),
    'team', coalesce((select jsonb_agg(jsonb_build_object(
                        'userId', ru.user_id,
                        'name', coalesce(ru.display_name, nullif(split_part(coalesce(ru.email, ''), '@', 1), ''), ru.mobile),
                        'email', ru.email,
                        'mobile', ru.mobile,
                        'loginId', coalesce(nullif(ru.email, ''), ru.mobile),
                        'role', ru.role,
                        'isActive', ru.is_active
                      )
                       order by case ru.role when 'owner' then 0 when 'manager' then 1 when 'kitchen' then 2 else 3 end, ru.created_at)
                        from public.restaurant_users ru where ru.restaurant_id = r.id), '[]'::jsonb),
    'modules', coalesce((select jsonb_agg(jsonb_build_object('key', m.module_key, 'isEnabled', m.is_enabled, 'sortOrder', m.sort_order, 'label', m.label) order by m.sort_order)
                          from public.restaurant_modules m where m.restaurant_id = r.id), '[]'::jsonb),
    'stats', jsonb_build_object(
      'dishes', (select count(*) from public.menu_items where restaurant_id = r.id),
      'tables', (select count(*) from public.tables where restaurant_id = r.id),
      'ordersTotal', (select count(*) from public.orders where restaurant_id = r.id),
      'orders30d', (select count(*) from public.orders where restaurant_id = r.id and created_at > now() - interval '30 days'),
      'revenue30d', (select coalesce(sum(total_amount), 0) from public.orders where restaurant_id = r.id and status <> 'cancelled' and created_at > now() - interval '30 days'),
      'lastOrderAt', (select max(created_at) from public.orders where restaurant_id = r.id))
  );
end
$$;

create or replace function public.platform_customers(p_filters jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q text := nullif(btrim(coalesce(p_filters ->> 'q', '')), '');
  v_plan text := nullif(p_filters ->> 'plan', '');
  v_status text := nullif(p_filters ->> 'status', '');
  v_limit integer := least(greatest(coalesce((p_filters ->> 'limit')::integer, 50), 1), 200);
  v_offset integer := greatest(coalesce((p_filters ->> 'offset')::integer, 0), 0);
  v_like text;
begin
  perform app.require_platform();
  if v_q is not null then v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%'; end if;
  return (
    with matched as (
      select r.id, r.name, r.slug, r.plan, r.is_active, r.created_at, a.status, a.contact_name, a.contact_email, a.contact_phone, a.city
        from public.restaurants r join public.platform_accounts a on a.restaurant_id = r.id
       where (v_plan is null or r.plan = v_plan)
         and (v_status is null or a.status = v_status)
         and (v_like is null or r.name ilike v_like or r.slug ilike v_like or a.contact_name ilike v_like or a.contact_email ilike v_like or a.contact_phone like v_like or a.city ilike v_like)
    ),
    page as (select * from matched order by created_at desc, id limit v_limit offset v_offset)
    select jsonb_build_object(
      'total', (select count(*) from matched),
      'customers', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', p.id, 'name', p.name, 'slug', p.slug, 'plan', p.plan, 'status', p.status, 'isActive', p.is_active, 'city', p.city,
          'contactName', p.contact_name, 'contactEmail', p.contact_email, 'contactPhone', p.contact_phone, 'createdAt', p.created_at,
          'owners', coalesce((select jsonb_agg(coalesce(nullif(ru.email, ''), ru.mobile)) from public.restaurant_users ru where ru.restaurant_id = p.id and ru.role = 'owner' and ru.is_active), '[]'::jsonb),
          'orders30d', (select count(*) from public.orders o where o.restaurant_id = p.id and o.created_at > now() - interval '30 days'),
          'lastOrderAt', (select max(o.created_at) from public.orders o where o.restaurant_id = p.id)
        ) order by p.created_at desc, p.id) from page p), '[]'::jsonb)
    )
  );
end
$$;

revoke all on function public.platform_customer(uuid), public.platform_customers(jsonb) from public;
grant execute on function public.platform_customer(uuid), public.platform_customers(jsonb) to authenticated, service_role;

create or replace function app.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  rid uuid := case when tg_table_name = 'restaurants' then (rec ->> 'id')::uuid else (rec ->> 'restaurant_id')::uuid end;
  label text := coalesce(
    nullif(rec ->> 'name', ''),
    nullif(rec ->> 'code', ''),
    nullif(rec ->> 'display_name', ''),
    nullif(rec ->> 'email', ''),
    nullif(rec ->> 'mobile', ''),
    case when tg_table_name = 'tables' then 'Table ' || (rec ->> 'table_number') end
  );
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
  values (rid, auth.uid(), auth.jwt() ->> 'email', lower(tg_op), tg_table_name, rec ->> 'id', diff || jsonb_build_object('_label', label));
  return coalesce(new, old);
end
$$;

revoke all on function app.audit_row() from public;

-- ── 3. Service-role Auth lookup RPCs ────────────────────────────────────────────────────────────────────────────────
create or replace function public.operator_account_lookup(
  p_email text default null,
  p_mobile text default null,
  p_except uuid default null
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_mobile text := nullif(btrim(coalesce(p_mobile, '')), '');
  v_synth text := case when v_mobile ~ '^[0-9]{10}$' then 'mobile-' || v_mobile || '@phone.restaurant.local' else null end;
  v_email_match jsonb := null;
  v_mobile_match jsonb := null;
begin
  if v_email is not null then
    select jsonb_build_object(
      'userId', u.id,
      'email', lower(u.email),
      'mobile', coalesce(
        nullif(u.raw_user_meta_data ->> 'mobile', ''),
        (select ru.mobile from public.restaurant_users ru where ru.user_id = u.id and ru.mobile is not null order by ru.is_active desc, ru.created_at desc limit 1)
      ),
      'hasRealEmail', coalesce(
        (u.raw_user_meta_data ->> 'has_real_email')::boolean,
        lower(u.email) !~ '^mobile-[0-9]{10}@phone\.restaurant\.local$'
      ),
      'confirmed', (u.email_confirmed_at is not null or u.last_sign_in_at is not null),
      'otherMemberships', (select count(*) from public.restaurant_users ru where ru.user_id = u.id and ru.restaurant_id is distinct from p_except),
      'isCompanyUser', exists (select 1 from public.platform_staff ps where ps.user_id = u.id)
    )
    into v_email_match
    from auth.users u
    where lower(u.email) = v_email
    limit 1;
  end if;

  if v_mobile is not null then
    select jsonb_build_object(
      'userId', u.id,
      'email', lower(u.email),
      'mobile', coalesce(
        nullif(u.raw_user_meta_data ->> 'mobile', ''),
        (select ru.mobile from public.restaurant_users ru where ru.user_id = u.id and ru.mobile is not null order by ru.is_active desc, ru.created_at desc limit 1)
      ),
      'hasRealEmail', coalesce(
        (u.raw_user_meta_data ->> 'has_real_email')::boolean,
        lower(u.email) !~ '^mobile-[0-9]{10}@phone\.restaurant\.local$'
      ),
      'confirmed', (u.email_confirmed_at is not null or u.last_sign_in_at is not null),
      'otherMemberships', (select count(*) from public.restaurant_users ru where ru.user_id = u.id and ru.restaurant_id is distinct from p_except),
      'isCompanyUser', exists (select 1 from public.platform_staff ps where ps.user_id = u.id)
    )
    into v_mobile_match
    from auth.users u
    where u.raw_user_meta_data ->> 'mobile' = v_mobile
       or (v_synth is not null and lower(u.email) = v_synth)
       or exists (select 1 from public.restaurant_users ru where ru.user_id = u.id and ru.mobile = v_mobile)
    order by
      (u.raw_user_meta_data ->> 'mobile' = v_mobile) desc,
      (v_synth is not null and lower(u.email) = v_synth) desc,
      u.last_sign_in_at desc nulls last,
      u.created_at desc
    limit 1;
  end if;

  return jsonb_build_object('emailMatch', v_email_match, 'mobileMatch', v_mobile_match);
end
$$;

revoke all on function public.operator_account_lookup(text, text, uuid) from public, anon, authenticated;
grant execute on function public.operator_account_lookup(text, text, uuid) to service_role;

create or replace function public.operator_resolve_login_email(p_mobile text)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  v_mobile text := btrim(coalesce(p_mobile, ''));
  v_email text;
begin
  if v_mobile !~ '^[0-9]{10}$' then return null; end if;

  select u.email into v_email
    from public.restaurant_users ru
    join auth.users u on u.id = ru.user_id
   where ru.mobile = v_mobile
   order by ru.is_active desc, ru.created_at desc
   limit 1;
  if v_email is not null then return v_email; end if;

  select u.email into v_email
    from auth.users u
   where u.raw_user_meta_data ->> 'mobile' = v_mobile
   order by u.last_sign_in_at desc nulls last, u.created_at desc
   limit 1;
  if v_email is not null then return v_email; end if;

  select u.email into v_email
    from auth.users u
   where lower(u.email) = 'mobile-' || v_mobile || '@phone.restaurant.local'
   limit 1;
  return v_email;
end
$$;

revoke all on function public.operator_resolve_login_email(text) from public, anon, authenticated;
grant execute on function public.operator_resolve_login_email(text) to service_role;

-- ── 4. Table deletion & orders_guard FK ON DELETE SET NULL fix ───────────────────────────────────────────────────────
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
     or (new.table_id is distinct from old.table_id
         and not (new.table_id is null and old.table_id is not null and not exists (select 1 from public.tables t where t.id = old.table_id)))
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

revoke all on function app.orders_guard() from public;

create or replace function public.tables_delete(p_restaurant uuid, p_number integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'tables');
  if p_number is null or p_number <= 0 then raise exception 'cannot-delete-parcel'; end if;
  delete from public.tables where restaurant_id = p_restaurant and table_number = p_number;
  if not found then raise exception 'not-found'; end if;
  return public.tables_list(p_restaurant);
end
$$;

revoke all on function public.tables_delete(uuid, integer) from public;
grant execute on function public.tables_delete(uuid, integer) to authenticated, service_role;
