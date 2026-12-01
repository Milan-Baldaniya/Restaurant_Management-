-- 11/11  Plans, the company portal ("platform"), business details, and invoices.
--
-- PLANS. Every restaurant is on `free` or `pro`.
--   free  A QR menu. The owner manages the menu, offers, tables, activity and settings. No orders, no kitchen screen, no staff.
--         A guest who scans the QR sees the menu and nothing else: no name or mobile page, no cart, no waiter call.
--   pro   Everything: orders, invoices, the kitchen display, staff, and the rest.
-- The plan sets the restaurant's modules (restaurant_modules) and is also checked by the server: a free restaurant cannot take an order or a
-- waiter call even if someone calls the functions directly. Restaurants cannot change their own plan.
--
-- THE COMPANY PORTAL. The platform staff are the company's own people. They see every customer through the platform_* functions only (no table
-- is opened to them), keep a private CRM record per customer (contact, status, notes), create customers, and change plans.
--
-- INVOICES. A GST tax invoice per completed order, numbered per restaurant per financial year ("INV/26-27/000001": at most 16 characters, the
-- legal limit), with the tax split into CGST + SGST, or IGST for an interstate business buyer. The seller's details are snapshotted onto it.

-- ── Plan and business details ─────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.restaurants
  add column plan text not null default 'free' check (plan in ('free', 'pro')),
  add column plan_changed_at timestamptz,
  add column legal_name text check (legal_name is null or char_length(btrim(legal_name)) between 1 and 120),
  add column gstin text check (gstin is null or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  add column address_line text check (address_line is null or char_length(address_line) <= 200),
  add column city text check (city is null or char_length(city) <= 60),
  add column state text check (state is null or char_length(state) <= 60),
  add column pincode text check (pincode is null or pincode ~ '^[0-9]{6}$'),
  add column fssai_number text check (fssai_number is null or fssai_number ~ '^[0-9]{14}$'),
  add column invoice_prefix text not null default 'INV' check (invoice_prefix ~ '^[A-Z0-9]{1,3}$');

-- Everything that exists today keeps every feature.
update public.restaurants set plan = 'pro', plan_changed_at = now();

grant update (legal_name, gstin, address_line, city, state, pincode, fssai_number, invoice_prefix) on public.restaurants to authenticated;

-- ── Modules follow the plan ───────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.restaurant_modules drop constraint restaurant_modules_module_key_check;
alter table public.restaurant_modules add constraint restaurant_modules_module_key_check
  check (module_key in ('overview', 'orders', 'invoices', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen'));

-- Sets which modules a restaurant has for a plan (and their order). Names a restaurant was given (`label`) are kept.
create or replace function app.apply_plan(p_restaurant uuid, p_plan text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  all_keys constant text[] := array['overview', 'orders', 'invoices', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen'];
  free_keys constant text[] := array['menu', 'offers', 'tables', 'activity', 'settings'];
begin
  insert into public.restaurant_modules (restaurant_id, module_key, is_enabled, sort_order)
  select p_restaurant, k,
         case when p_plan = 'pro' then true else k = any (free_keys) end,
         case when p_plan = 'pro' then o::integer else coalesce(array_position(free_keys, k), 100 + o::integer) end
    from unnest(all_keys) with ordinality as t(k, o)
  on conflict (restaurant_id, module_key) do update set is_enabled = excluded.is_enabled, sort_order = excluded.sort_order;
end
$$;
revoke all on function app.apply_plan(uuid, text) from public;

create or replace function app.seed_modules()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform app.apply_plan(new.id, new.plan);
  return new;
end
$$;

select app.apply_plan(id, plan) from public.restaurants;

-- ── The plan's rules, enforced on the server ─────────────────────────────────────────────────────────────────────────────────────
do $$
declare
  def text;
  patched text;
begin
  -- A guest learns the plan from the same call that opens the QR link, so the portal can show a menu-only page without asking twice.
  def := pg_get_functiondef('public.guest_entry(text, integer, text)'::regprocedure);
  patched := replace(def, '''brandSeed'', r.brand_seed', '''brandSeed'', r.brand_seed, ''plan'', r.plan, ''features'', jsonb_build_object(''ordering'', r.plan = ''pro'')');
  if patched = def then raise exception 'could not patch guest_entry'; end if;
  execute patched;

  def := pg_get_functiondef('public.place_order(uuid, integer, jsonb, text, text, text, text, text, text, text)'::regprocedure);
  patched := replace(def, 'if not found or not r.is_active then return jsonb_build_object(''ok'', false, ''reason'', ''unavailable''); end if;',
                     'if not found or not r.is_active or r.plan <> ''pro'' then return jsonb_build_object(''ok'', false, ''reason'', ''unavailable''); end if;');
  if patched = def then raise exception 'could not patch place_order'; end if;
  execute patched;

  def := pg_get_functiondef('public.call_waiter(uuid, integer)'::regprocedure);
  patched := replace(def, 'join public.restaurants r on r.id = t.restaurant_id and r.is_active', 'join public.restaurants r on r.id = t.restaurant_id and r.is_active and r.plan = ''pro''');
  if patched = def then raise exception 'could not patch call_waiter'; end if;
  execute patched;
end
$$;

-- ── The company's own people, and a private record per customer ───────────────────────────────────────────────────────────────
create table public.platform_staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'support' check (role in ('owner', 'support')),
  name text,
  created_at timestamptz not null default now()
);
alter table public.platform_staff enable row level security;
grant all on public.platform_staff to service_role;

create table public.platform_accounts (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  status text not null default 'active' check (status in ('lead', 'trial', 'active', 'suspended', 'churned')),
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  contact_email text check (contact_email is null or char_length(contact_email) <= 200),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  city text check (city is null or char_length(city) <= 60),
  source text check (source is null or char_length(source) <= 60),
  notes text not null default '' check (char_length(notes) <= 5000),
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.platform_accounts enable row level security;
grant all on public.platform_accounts to service_role;
create trigger touch before update on public.platform_accounts for each row execute function app.touch_updated_at();

create or replace function app.seed_platform_account()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.platform_accounts (restaurant_id) values (new.id) on conflict do nothing;
  return new;
end
$$;
revoke all on function app.seed_platform_account() from public;
create trigger seed_platform_account after insert on public.restaurants for each row execute function app.seed_platform_account();
insert into public.platform_accounts (restaurant_id) select id from public.restaurants on conflict do nothing;

create or replace function app.is_platform_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_staff where user_id = (select auth.uid()))
$$;

create or replace function app.require_platform()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_platform_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
end
$$;
revoke all on function app.is_platform_staff(), app.require_platform() from public;
grant execute on function app.is_platform_staff(), app.require_platform() to authenticated, service_role;

-- Who am I to the company? Any signed-in person may ask; the answer says whether they are platform staff.
create or replace function public.platform_whoami()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select jsonb_build_object('isStaff', true, 'role', s.role, 'name', coalesce(s.name, split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1)), 'email', auth.jwt() ->> 'email')
       from public.platform_staff s where s.user_id = (select auth.uid())),
    jsonb_build_object('isStaff', false))
$$;

create or replace function public.platform_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_platform();
  return jsonb_build_object(
    'customers', (select count(*) from public.restaurants),
    'free', (select count(*) from public.restaurants where plan = 'free'),
    'pro', (select count(*) from public.restaurants where plan = 'pro'),
    'active', (select count(*) from public.platform_accounts where status = 'active'),
    'trial', (select count(*) from public.platform_accounts where status = 'trial'),
    'leads', (select count(*) from public.platform_accounts where status = 'lead'),
    'suspended', (select count(*) from public.platform_accounts where status in ('suspended', 'churned')),
    'newThisMonth', (select count(*) from public.restaurants where created_at >= date_trunc('month', now())),
    'ordersLast30d', (select count(*) from public.orders where created_at > now() - interval '30 days'),
    'recent', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'slug', r.slug, 'plan', r.plan, 'createdAt', r.created_at) order by r.created_at desc)
                          from (select * from public.restaurants order by created_at desc limit 6) r), '[]'::jsonb)
  );
end
$$;

-- p_filters: { q, plan, status, limit (1-200), offset }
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
         and (v_like is null or r.name ilike v_like or r.slug ilike v_like or a.contact_name ilike v_like or a.contact_email ilike v_like or a.city ilike v_like)
    ),
    page as (select * from matched order by created_at desc, id limit v_limit offset v_offset)
    select jsonb_build_object(
      'total', (select count(*) from matched),
      'customers', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', p.id, 'name', p.name, 'slug', p.slug, 'plan', p.plan, 'status', p.status, 'isActive', p.is_active, 'city', p.city,
          'contactName', p.contact_name, 'contactEmail', p.contact_email, 'contactPhone', p.contact_phone, 'createdAt', p.created_at,
          'owners', coalesce((select jsonb_agg(ru.email) from public.restaurant_users ru where ru.restaurant_id = p.id and ru.role = 'owner' and ru.is_active), '[]'::jsonb),
          'orders30d', (select count(*) from public.orders o where o.restaurant_id = p.id and o.created_at > now() - interval '30 days'),
          'lastOrderAt', (select max(o.created_at) from public.orders o where o.restaurant_id = p.id)
        ) order by p.created_at desc, p.id) from page p), '[]'::jsonb)
    )
  );
end
$$;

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
    'team', coalesce((select jsonb_agg(jsonb_build_object('name', coalesce(ru.display_name, split_part(ru.email, '@', 1)), 'email', ru.email, 'role', ru.role, 'isActive', ru.is_active)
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

-- Creates the restaurant (the owner's account is made by the portal's server route, which then adds them as owner).
-- p_contact: { contactName, contactEmail, contactPhone, city, source, notes, status }
create or replace function public.platform_create_customer(p_name text, p_slug text, p_plan text, p_contact jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_id uuid;
  v_status text := coalesce(nullif(p_contact ->> 'status', ''), 'active');
begin
  perform app.require_platform();
  if v_name = '' or char_length(v_name) > 80 then raise exception 'name-required'; end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 40 or v_slug = any (array['demo', 'demo-menu', 'admin', 'kitchen', 'api', 'auth', 'platform']) then
    raise exception 'slug-invalid';
  end if;
  if p_plan not in ('free', 'pro') then raise exception 'plan-invalid'; end if;
  if v_status not in ('lead', 'trial', 'active') then raise exception 'status-invalid'; end if;

  begin
    insert into public.restaurants (name, slug, plan, plan_changed_at) values (v_name, v_slug, p_plan, now()) returning id into v_id;
  exception when unique_violation then
    raise exception 'slug-taken';
  end;
  insert into public.tables (restaurant_id, table_number) select v_id, n from generate_series(0, 5) n;
  update public.platform_accounts set
    status = v_status,
    contact_name = nullif(btrim(coalesce(p_contact ->> 'contactName', '')), ''),
    contact_email = nullif(lower(btrim(coalesce(p_contact ->> 'contactEmail', ''))), ''),
    contact_phone = nullif(btrim(coalesce(p_contact ->> 'contactPhone', '')), ''),
    city = nullif(btrim(coalesce(p_contact ->> 'city', '')), ''),
    source = nullif(btrim(coalesce(p_contact ->> 'source', '')), ''),
    notes = left(coalesce(p_contact ->> 'notes', ''), 5000)
  where restaurant_id = v_id;
  return jsonb_build_object('id', v_id, 'slug', v_slug);
end
$$;

-- p_patch keys (any subset): name, contactName, contactEmail, contactPhone, city, source, notes, trialEndsAt. A key set to null clears it.
create or replace function public.platform_update_customer(p_restaurant uuid, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_platform();
  if not exists (select 1 from public.restaurants where id = p_restaurant) then raise exception 'not-found'; end if;
  if jsonb_exists(p_patch, 'name') then
    if btrim(coalesce(p_patch ->> 'name', '')) = '' then raise exception 'name-required'; end if;
    update public.restaurants set name = btrim(p_patch ->> 'name') where id = p_restaurant;
  end if;
  update public.platform_accounts set
    contact_name = case when jsonb_exists(p_patch, 'contactName') then nullif(btrim(coalesce(p_patch ->> 'contactName', '')), '') else contact_name end,
    contact_email = case when jsonb_exists(p_patch, 'contactEmail') then nullif(lower(btrim(coalesce(p_patch ->> 'contactEmail', ''))), '') else contact_email end,
    contact_phone = case when jsonb_exists(p_patch, 'contactPhone') then nullif(btrim(coalesce(p_patch ->> 'contactPhone', '')), '') else contact_phone end,
    city = case when jsonb_exists(p_patch, 'city') then nullif(btrim(coalesce(p_patch ->> 'city', '')), '') else city end,
    source = case when jsonb_exists(p_patch, 'source') then nullif(btrim(coalesce(p_patch ->> 'source', '')), '') else source end,
    notes = case when jsonb_exists(p_patch, 'notes') then left(coalesce(p_patch ->> 'notes', ''), 5000) else notes end,
    trial_ends_at = case when jsonb_exists(p_patch, 'trialEndsAt') then nullif(p_patch ->> 'trialEndsAt', '')::timestamptz else trial_ends_at end
  where restaurant_id = p_restaurant;
  return public.platform_customer(p_restaurant);
end
$$;

create or replace function public.platform_set_plan(p_restaurant uuid, p_plan text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_platform();
  if p_plan not in ('free', 'pro') then raise exception 'plan-invalid'; end if;
  update public.restaurants set plan = p_plan, plan_changed_at = now() where id = p_restaurant;
  if not found then raise exception 'not-found'; end if;
  perform app.apply_plan(p_restaurant, p_plan);
  return public.platform_customer(p_restaurant);
end
$$;

-- Suspended and churned customers are switched off for their guests and staff (is_active false); the others are on.
create or replace function public.platform_set_status(p_restaurant uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_platform();
  if p_status not in ('lead', 'trial', 'active', 'suspended', 'churned') then raise exception 'status-invalid'; end if;
  update public.platform_accounts set status = p_status where restaurant_id = p_restaurant;
  if not found then raise exception 'not-found'; end if;
  update public.restaurants set is_active = p_status not in ('suspended', 'churned') where id = p_restaurant;
  return public.platform_customer(p_restaurant);
end
$$;

-- Fine-tuning on top of the plan: switch one module on or off, rename it, or move it. p_label null leaves the name as it is.
create or replace function public.platform_set_module(p_restaurant uuid, p_key text, p_enabled boolean, p_label jsonb default null, p_sort integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_platform();
  if p_key not in ('overview', 'orders', 'invoices', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen') then raise exception 'module-invalid'; end if;
  if not exists (select 1 from public.restaurants where id = p_restaurant) then raise exception 'not-found'; end if;
  insert into public.restaurant_modules (restaurant_id, module_key, is_enabled, sort_order, label)
  values (p_restaurant, p_key, p_enabled, coalesce(p_sort, 100), coalesce(p_label, '{}'::jsonb))
  on conflict (restaurant_id, module_key) do update
    set is_enabled = excluded.is_enabled, label = coalesce(p_label, public.restaurant_modules.label), sort_order = coalesce(p_sort, public.restaurant_modules.sort_order);
  return public.platform_customer(p_restaurant);
end
$$;

create or replace function public.platform_team_list()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_platform();
  return coalesce((select jsonb_agg(jsonb_build_object('userId', s.user_id, 'role', s.role, 'name', s.name, 'email', u.email) order by s.created_at)
                     from public.platform_staff s join auth.users u on u.id = s.user_id), '[]'::jsonb);
end
$$;

-- For the operator's own scripts (service key only): set a plan without being signed in, and add a person to the company team.
create or replace function public.operator_set_plan(p_restaurant uuid, p_plan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_plan not in ('free', 'pro') then raise exception 'plan-invalid'; end if;
  update public.restaurants set plan = p_plan, plan_changed_at = now() where id = p_restaurant;
  perform app.apply_plan(p_restaurant, p_plan);
end
$$;

create or replace function public.operator_add_platform_staff(p_user uuid, p_role text, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('owner', 'support') then raise exception 'role-invalid'; end if;
  insert into public.platform_staff (user_id, role, name) values (p_user, p_role, p_name)
  on conflict (user_id) do update set role = excluded.role, name = coalesce(excluded.name, public.platform_staff.name);
end
$$;

revoke all on function public.platform_whoami(), public.platform_overview(), public.platform_customers(jsonb), public.platform_customer(uuid),
  public.platform_create_customer(text, text, text, jsonb), public.platform_update_customer(uuid, jsonb), public.platform_set_plan(uuid, text),
  public.platform_set_status(uuid, text), public.platform_set_module(uuid, text, boolean, jsonb, integer), public.platform_team_list(),
  public.operator_set_plan(uuid, text), public.operator_add_platform_staff(uuid, text, text) from public;
grant execute on function public.platform_whoami(), public.platform_overview(), public.platform_customers(jsonb), public.platform_customer(uuid),
  public.platform_create_customer(text, text, text, jsonb), public.platform_update_customer(uuid, jsonb), public.platform_set_plan(uuid, text),
  public.platform_set_status(uuid, text), public.platform_set_module(uuid, text, boolean, jsonb, integer), public.platform_team_list() to authenticated, service_role;
grant execute on function public.operator_set_plan(uuid, text), public.operator_add_platform_staff(uuid, text, text) to service_role;

-- ── Invoices ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
create table public.invoice_counters (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  fiscal_year text not null,
  last_number integer not null default 0,
  primary key (restaurant_id, fiscal_year)
);
alter table public.invoice_counters enable row level security;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  fiscal_year text not null,
  seq integer not null,
  invoice_number text not null check (char_length(invoice_number) <= 16),
  issued_at timestamptz not null default now(),
  status text not null default 'issued' check (status in ('issued', 'cancelled')),
  cancelled_at timestamptz,
  cancel_reason text check (cancel_reason is null or char_length(cancel_reason) <= 300),
  buyer_name text check (buyer_name is null or char_length(buyer_name) <= 120),
  buyer_mobile text check (buyer_mobile is null or char_length(buyer_mobile) <= 15),
  buyer_gstin text check (buyer_gstin is null or buyer_gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  subtotal numeric(12, 2) not null,
  discount numeric(12, 2) not null,
  taxable_value numeric(12, 2) not null,
  cgst numeric(12, 2) not null default 0,
  sgst numeric(12, 2) not null default 0,
  igst numeric(12, 2) not null default 0,
  tax_rate_bps integer not null,
  total numeric(12, 2) not null,
  payment_method text not null,
  seller jsonb not null,
  lines jsonb not null,
  issued_by uuid references auth.users (id) on delete set null,
  constraint invoices_total_consistent check (total = taxable_value + cgst + sgst + igst),
  constraint invoices_number_unique unique (restaurant_id, invoice_number),
  constraint invoices_one_per_order unique (restaurant_id, order_id),
  constraint invoices_sequence_unique unique (restaurant_id, fiscal_year, seq)
);
create index invoices_restaurant_issued_idx on public.invoices (restaurant_id, issued_at desc);
create index invoices_order_idx on public.invoices (order_id);
create index invoices_issued_by_idx on public.invoices (issued_by);

alter table public.invoices enable row level security;
create policy invoices_select on public.invoices for select to authenticated using (app.is_manager(restaurant_id) and app.module_enabled(restaurant_id, 'invoices'));
grant select on public.invoices to authenticated;
grant all on public.invoices, public.invoice_counters to service_role;

create or replace function app.invoice_json(p_invoice uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', i.id, 'orderId', i.order_id, 'orderNumber', o.order_number::text, 'number', i.invoice_number, 'fiscalYear', i.fiscal_year,
    'issuedAt', i.issued_at, 'status', i.status, 'cancelledAt', i.cancelled_at, 'cancelReason', i.cancel_reason,
    'buyer', jsonb_build_object('name', i.buyer_name, 'mobile', i.buyer_mobile, 'gstin', i.buyer_gstin),
    'totals', jsonb_build_object('subtotal', i.subtotal, 'discount', i.discount, 'taxableValue', i.taxable_value, 'cgst', i.cgst, 'sgst', i.sgst, 'igst', i.igst,
                                 'taxRateBps', i.tax_rate_bps, 'total', i.total),
    'paymentMethod', i.payment_method, 'seller', i.seller, 'lines', i.lines
  )
  from public.invoices i join public.orders o on o.id = i.order_id where i.id = p_invoice
$$;
revoke all on function app.invoice_json(uuid) from public;
grant execute on function app.invoice_json(uuid) to authenticated, service_role;

-- Issues the tax invoice for a completed order (once: asking again returns the same invoice).
-- p_buyer: { name, mobile, gstin }. An interstate business buyer (their GSTIN starts with a different state code) gets IGST instead of CGST + SGST.
create or replace function public.invoice_issue(p_order uuid, p_buyer jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  o public.orders%rowtype;
  r public.restaurants%rowtype;
  v_existing uuid;
  v_local date;
  v_start integer;
  v_fy text;
  v_seq integer;
  v_gstin text := nullif(upper(btrim(coalesce(p_buyer ->> 'gstin', ''))), '');
  v_inter boolean;
  v_cgst numeric(12, 2);
  v_igst numeric(12, 2) := 0;
  v_id uuid;
begin
  select * into o from public.orders where id = p_order;
  if not found then raise exception 'not-found'; end if;
  perform app.require_manager(o.restaurant_id);
  perform app.require_module(o.restaurant_id, 'invoices');

  select id into v_existing from public.invoices where order_id = p_order;
  if found then return app.invoice_json(v_existing); end if;
  if o.status <> 'completed' then raise exception 'order-not-completed'; end if;

  select * into r from public.restaurants where id = o.restaurant_id;
  if r.legal_name is null or r.gstin is null or r.address_line is null or r.state is null then raise exception 'business-details-missing'; end if;
  if v_gstin is not null and v_gstin !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$' then raise exception 'buyer-gstin-invalid'; end if;

  -- The financial year runs April to March, in the restaurant's own time zone: "26-27" for 1 April 2026 to 31 March 2027.
  v_local := (now() at time zone r.timezone)::date;
  v_start := case when extract(month from v_local) >= 4 then extract(year from v_local)::integer else extract(year from v_local)::integer - 1 end;
  v_fy := lpad((v_start % 100)::text, 2, '0') || '-' || lpad(((v_start + 1) % 100)::text, 2, '0');

  insert into public.invoice_counters (restaurant_id, fiscal_year, last_number) values (r.id, v_fy, 1)
  on conflict (restaurant_id, fiscal_year) do update set last_number = public.invoice_counters.last_number + 1
  returning last_number into v_seq;

  v_inter := v_gstin is not null and left(v_gstin, 2) <> left(r.gstin, 2);
  if v_inter then
    v_igst := o.tax_amount;
    v_cgst := 0;
  else
    v_cgst := round(o.tax_amount / 2, 2);
  end if;

  insert into public.invoices (
    restaurant_id, order_id, fiscal_year, seq, invoice_number, buyer_name, buyer_mobile, buyer_gstin,
    subtotal, discount, taxable_value, cgst, sgst, igst, tax_rate_bps, total, payment_method, seller, lines, issued_by
  ) values (
    r.id, o.id, v_fy, v_seq, r.invoice_prefix || '/' || v_fy || '/' || lpad(v_seq::text, 6, '0'),
    coalesce(nullif(btrim(coalesce(p_buyer ->> 'name', '')), ''), o.customer_name),
    coalesce(nullif(btrim(coalesce(p_buyer ->> 'mobile', '')), ''), o.customer_mobile),
    v_gstin,
    o.subtotal, o.discount_amount, o.subtotal - o.discount_amount, v_cgst, case when v_inter then 0 else o.tax_amount - v_cgst end, v_igst,
    o.tax_rate_bps, o.total_amount, o.payment_method,
    jsonb_build_object('name', r.name, 'legalName', r.legal_name, 'gstin', r.gstin, 'address', r.address_line, 'city', r.city, 'state', r.state,
                       'pincode', r.pincode, 'fssai', r.fssai_number, 'sac', '996331'),
    coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'quantity', i.quantity, 'price', i.price, 'amount', round(i.price * i.quantity, 2)) order by i.line_no, i.id)
                from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    auth.uid()
  ) returning id into v_id;
  return app.invoice_json(v_id);
end
$$;

create or replace function public.invoice_for_order(p_order uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_restaurant uuid;
  v_id uuid;
begin
  select restaurant_id into v_restaurant from public.orders where id = p_order;
  if v_restaurant is null then raise exception 'not-found'; end if;
  perform app.require_manager(v_restaurant);
  perform app.require_module(v_restaurant, 'invoices');
  select id into v_id from public.invoices where order_id = p_order;
  return case when v_id is null then null else app.invoice_json(v_id) end;
end
$$;

create or replace function public.invoice_cancel(p_invoice uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.invoices where id = p_invoice;
  if v_restaurant is null then raise exception 'not-found'; end if;
  perform app.require_manager(v_restaurant);
  perform app.require_module(v_restaurant, 'invoices');
  if btrim(coalesce(p_reason, '')) = '' then raise exception 'reason-required'; end if;
  update public.invoices set status = 'cancelled', cancelled_at = now(), cancel_reason = left(btrim(p_reason), 300) where id = p_invoice and status = 'issued';
  return app.invoice_json(p_invoice);
end
$$;

-- p_filters: { q ("INV/26-27/000012", an order number, or a buyer's name), status, from, to, limit (1-200), before: { issuedAt, id } }
create or replace function public.invoice_search(p_restaurant uuid, p_filters jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit integer := least(greatest(coalesce((p_filters ->> 'limit')::integer, 50), 1), 200);
  v_status text := nullif(p_filters ->> 'status', '');
  v_from timestamptz := nullif(p_filters ->> 'from', '')::timestamptz;
  v_to timestamptz := nullif(p_filters ->> 'to', '')::timestamptz;
  v_q text := nullif(btrim(coalesce(p_filters ->> 'q', '')), '');
  v_like text;
  v_number integer;
  v_before_at timestamptz := nullif(p_filters -> 'before' ->> 'issuedAt', '')::timestamptz;
  v_before_id uuid := nullif(p_filters -> 'before' ->> 'id', '')::uuid;
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'invoices');
  if v_q is not null then
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    v_number := case when regexp_replace(v_q, '^#', '') ~ '^[0-9]{1,9}$' then regexp_replace(v_q, '^#', '')::integer end;
  end if;
  return (
    with matched as (
      select i.id, i.issued_at, i.status, i.taxable_value, i.cgst + i.sgst + i.igst as tax, i.total
        from public.invoices i join public.orders o on o.id = i.order_id
       where i.restaurant_id = p_restaurant
         and (v_status is null or i.status = v_status)
         and (v_from is null or i.issued_at >= v_from)
         and (v_to is null or i.issued_at < v_to)
         and (v_q is null or i.invoice_number ilike v_like or o.order_number = v_number or i.buyer_name ilike v_like or i.buyer_gstin ilike v_like)
    ),
    page as (
      select m.id, m.issued_at from matched m
       where v_before_at is null or (m.issued_at, m.id) < (v_before_at, v_before_id)
       order by m.issued_at desc, m.id desc limit v_limit + 1
    )
    select jsonb_build_object(
      'invoices', coalesce((select jsonb_agg(app.invoice_json(p.id) order by p.issued_at desc, p.id desc) from (select * from page order by issued_at desc, id desc limit v_limit) p), '[]'::jsonb),
      'hasMore', (select count(*) > v_limit from page),
      'summary', (select jsonb_build_object('count', count(*) filter (where m.status = 'issued'), 'taxableValue', coalesce(sum(m.taxable_value) filter (where m.status = 'issued'), 0),
                                            'tax', coalesce(sum(m.tax) filter (where m.status = 'issued'), 0), 'total', coalesce(sum(m.total) filter (where m.status = 'issued'), 0)) from matched m)
    )
  );
end
$$;

revoke all on function public.invoice_issue(uuid, jsonb), public.invoice_for_order(uuid), public.invoice_cancel(uuid, text), public.invoice_search(uuid, jsonb) from public;
grant execute on function public.invoice_issue(uuid, jsonb), public.invoice_for_order(uuid), public.invoice_cancel(uuid, text), public.invoice_search(uuid, jsonb) to authenticated, service_role;
