-- Menu upgrade, phase B: dish options (sizes, extras, "choose one" groups) and dish tags, end to end.
--
-- WHAT THIS DOES (the rules are docs/menu/offer-rules-spec.md, Part 1; the contract is docs/menu/CONTRACT.md)
--   * menu_items.options  jsonb  the option groups of a dish, checked by app.menu_options_valid (max 8 groups, 24 choices, ids a-z0-9 4..12, ...).
--   * menu_items.badges   text[] the tags of a dish (best_seller, chef_special, must_try, todays_special, new, combo, thali; at most 3, no repeats).
--   * order_items.options jsonb  what the guest chose on that line, a snapshot; order_items.price is the unit price INCLUDING the options.
--   * app.resolve_options(menu item, choice ids) validates the choices and prices one unit, in exactly the order of the spec (every `rejected`
--     condition outranks every `unavailable` one). tests/db/menu-options.test.mjs compares it with the TypeScript and with the blind oracle.
--   * guest_menu now returns options and badges; app.order_json returns menuItemId and options on every line; invoice_issue writes the options
--     into the invoice line name; place_order accepts [{itemId, quantity, options: [choiceId, ...]}] (the old payload still works).
--
-- WHY place_order IS REWRITTEN WHOLE: the live function is the body of 20261201120800 plus two text patches applied by DO blocks in later migrations
-- (the offers-module refusal in the promo branch, and the plan <> 'pro' refusal). This file starts from the live definition (saved before this change in
-- supabase/backups/fn-snapshots-2026-12-08-before-menu-options/, which is also the rollback) and keeps both. The DO block at the end of this file
-- asserts that both are still there, and that the other functions carry their new keys; if anything is missing the whole migration rolls back.

-- ── Validators ─────────────────────────────────────────────────────────────────────────────────────────────────────────

create or replace function app.option_name_valid(n jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  e record;
  en text;
begin
  if n is null or jsonb_typeof(n) is distinct from 'object' then return false; end if;
  en := n ->> 'en';
  if en is null or char_length(btrim(en)) < 1 or char_length(btrim(en)) > 60 then return false; end if;
  for e in select key, value from jsonb_each(n) loop
    if jsonb_typeof(e.value) is distinct from 'string' or char_length(e.value #>> '{}') > 60 then return false; end if;
  end loop;
  return true;
end
$$;

create or replace function app.menu_options_valid(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  g jsonb;
  c jsonb;
  v_ids text[] := '{}';
  v_id text;
  v_kind text;
  v_min integer;
  v_max integer;
  v_count integer;
  v_delta numeric;
begin
  if p is null or jsonb_typeof(p) is distinct from 'array' then return false; end if;
  if jsonb_array_length(p) > 8 then return false; end if;
  if octet_length(p::text) >= 16384 then return false; end if;
  for g in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(g) is distinct from 'object' then return false; end if;
    v_id := g ->> 'id';
    if v_id is null or v_id !~ '^[a-z0-9]{4,12}$' or v_id = any (v_ids) then return false; end if;
    v_ids := v_ids || v_id;
    if not app.option_name_valid(g -> 'name') then return false; end if;
    v_kind := g ->> 'kind';
    if v_kind is null or v_kind not in ('single', 'multi') then return false; end if;
    if jsonb_typeof(g -> 'min') is distinct from 'number' or jsonb_typeof(g -> 'max') is distinct from 'number' then return false; end if;
    if (g ->> 'min') !~ '^[0-9]{1,3}$' or (g ->> 'max') !~ '^[0-9]{1,3}$' then return false; end if;
    v_min := (g ->> 'min')::integer;
    v_max := (g ->> 'max')::integer;
    if jsonb_typeof(g -> 'choices') is distinct from 'array' then return false; end if;
    v_count := jsonb_array_length(g -> 'choices');
    if v_count < 1 or v_count > 24 then return false; end if;
    if v_kind = 'single' then
      if v_max <> 1 or v_min > 1 then return false; end if;
    elsif v_min > v_max or v_max > v_count then
      return false;
    end if;
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if jsonb_typeof(c) is distinct from 'object' then return false; end if;
      v_id := c ->> 'id';
      if v_id is null or v_id !~ '^[a-z0-9]{4,12}$' or v_id = any (v_ids) then return false; end if;
      v_ids := v_ids || v_id;
      if not app.option_name_valid(c -> 'name') then return false; end if;
      if jsonb_typeof(c -> 'delta') is distinct from 'number' then return false; end if;
      v_delta := (c ->> 'delta')::numeric;
      if v_delta < 0 or v_delta > 10000 or v_delta <> round(v_delta, 2) then return false; end if;
      if jsonb_typeof(c -> 'available') is distinct from 'boolean' then return false; end if;
      if c ? 'default' and jsonb_typeof(c -> 'default') is distinct from 'boolean' then return false; end if;
    end loop;
  end loop;
  return true;
exception when others then
  return false;
end
$$;

create or replace function app.menu_badges_valid(b text[])
returns boolean language sql immutable set search_path = '' as $$
  select b is not null
     and b <@ array['best_seller', 'chef_special', 'must_try', 'todays_special', 'new', 'combo', 'thali']::text[]
     and cardinality(b) <= 3
     and cardinality(b) = (select count(distinct x) from unnest(b) as x)
$$;

-- A check constraint runs as the person writing the row, so they need to be allowed to run its function.
revoke all on function app.option_name_valid(jsonb), app.menu_options_valid(jsonb), app.menu_badges_valid(text[]) from public;
grant execute on function app.option_name_valid(jsonb), app.menu_options_valid(jsonb), app.menu_badges_valid(text[]) to authenticated, service_role;

-- ── Columns and constraints ────────────────────────────────────────────────────────────────────────────────────────────

alter table public.menu_items add column if not exists options jsonb not null default '[]'::jsonb;
alter table public.menu_items add column if not exists badges text[] not null default '{}'::text[];
alter table public.order_items add column if not exists options jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'menu_items_options_valid') then
    alter table public.menu_items add constraint menu_items_options_valid check (app.menu_options_valid(options));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'menu_items_badges_valid') then
    alter table public.menu_items add constraint menu_items_badges_valid check (app.menu_badges_valid(badges));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'order_items_options_shape') then
    alter table public.order_items add constraint order_items_options_shape check (jsonb_typeof(options) = 'array' and octet_length(options::text) < 16384);
  end if;
end
$$;

-- ── Choosing and pricing the options of one dish ───────────────────────────────────────────────────────────────────────
-- Returns {ok: true, unit, options: [{groupId, groupName, choiceId, choiceName, delta}]} or {ok: false, reason: 'unavailable' | 'rejected'}.
-- Order of checks (spec Part 1): dish sold out -> unavailable; any unknown id -> rejected; any group above its max -> rejected; any sold-out chosen
-- choice -> unavailable; any group below its min -> unavailable. Duplicated ids count once. The snapshot follows the dish's own order.
create or replace function app.resolve_options(p_item public.menu_items, p_choices text[])
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  g jsonb;
  c jsonb;
  v_chosen text[] := coalesce(p_choices, '{}'::text[]);
  v_known text[] := '{}';
  v_n integer;
  v_unit numeric := p_item.price;
  v_options jsonb := '[]'::jsonb;
begin
  if not p_item.is_available then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;

  for g in select * from jsonb_array_elements(p_item.options) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      v_known := v_known || (c ->> 'id');
    end loop;
  end loop;

  if exists (select 1 from unnest(v_chosen) as x where not (x = any (v_known))) then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  for g in select * from jsonb_array_elements(p_item.options) loop
    select count(*) into v_n from jsonb_array_elements(g -> 'choices') as k where (k ->> 'id') = any (v_chosen);
    if v_n > (g ->> 'max')::integer then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  end loop;

  for g in select * from jsonb_array_elements(p_item.options) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if (c ->> 'id') = any (v_chosen) and not (c ->> 'available')::boolean then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
    end loop;
  end loop;

  for g in select * from jsonb_array_elements(p_item.options) loop
    select count(*) into v_n from jsonb_array_elements(g -> 'choices') as k where (k ->> 'id') = any (v_chosen);
    if v_n < (g ->> 'min')::integer then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
  end loop;

  for g in select * from jsonb_array_elements(p_item.options) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if (c ->> 'id') = any (v_chosen) then
        v_unit := v_unit + (c ->> 'delta')::numeric;
        v_options := v_options || jsonb_build_array(jsonb_build_object(
          'groupId', g ->> 'id', 'groupName', g -> 'name', 'choiceId', c ->> 'id', 'choiceName', c -> 'name', 'delta', (c ->> 'delta')::numeric));
      end if;
    end loop;
  end loop;

  return jsonb_build_object('ok', true, 'unit', round(v_unit, 2), 'options', v_options);
end
$$;

revoke all on function app.resolve_options(public.menu_items, text[]) from public;

-- ── What the guest menu returns: options and badges ────────────────────────────────────────────────────────────────────

create or replace function public.guest_menu(p_restaurant uuid)
returns jsonb language sql stable security definer set search_path = '' as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', app.i18n(c.name, c.translations, 'name'),
    'sortOrder', c.sort_order,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'categoryId', m.category_id,
        'name', app.i18n(m.name, m.translations, 'name'),
        'description', app.i18n(m.description, m.translations, 'description'),
        'price', m.price,
        'imageUrl', m.image_url,
        'dietary', m.dietary,
        'isAvailable', m.is_available,
        'isPopular', m.is_popular,
        'spiceLevel', m.spice_level,
        'prepMinutes', m.prep_minutes,
        'options', m.options,
        'badges', to_jsonb(m.badges)
      ) order by m.sort_order, m.created_at, m.id)
      from public.menu_items m where m.category_id = c.id), '[]'::jsonb)
  ) order by c.sort_order, c.created_at, c.id), '[]'::jsonb)
  from public.categories c
  join public.restaurants r on r.id = c.restaurant_id and r.is_active
  where c.restaurant_id = p_restaurant
$function$;

-- ── What every order line carries: the dish and the chosen options ─────────────────────────────────────────────────────

create or replace function app.order_json(p_order uuid, p_with_guest boolean default false)
returns jsonb language sql stable security definer set search_path = '' as $function$
  select jsonb_build_object(
    'id', o.id,
    'number', o.order_number::text,
    'status', o.status::text,
    'createdAt', o.created_at,
    'table', case when t.id is null then null else jsonb_build_object('id', t.id, 'number', t.table_number, 'isParcel', t.table_number = 0) end,
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'itemId', i.id,
        'menuItemId', i.menu_item_id,
        'name', jsonb_build_object('en', i.name) || i.name_i18n,
        'price', i.price, 'quantity', i.quantity, 'dietary', i.dietary, 'imageUrl', i.image_url,
        'options', i.options
      ) order by i.line_no, i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'totals', jsonb_build_object('subtotal', o.subtotal, 'discount', o.discount_amount, 'tax', o.tax_amount, 'total', o.total_amount, 'taxRateBps', o.tax_rate_bps),
    'paymentMethod', o.payment_method,
    'instructions', o.instructions,
    'promoCode', o.promo_code,
    'acceptedAt', o.accepted_at,
    'closedAt', o.closed_at,
    'onHold', o.on_hold,
    'prepChecked', to_jsonb(o.prep_checked)
  ) || case when p_with_guest then jsonb_build_object('guest', jsonb_build_object('name', o.customer_name, 'mobile', o.customer_mobile)) else '{}'::jsonb end
  from public.orders o
  left join public.tables t on t.id = o.table_id
  where o.id = p_order
$function$;

-- ── Placing an order: the whole live function, with options (and both live patches kept) ───────────────────────────────

create or replace function public.place_order(p_restaurant uuid, p_table integer, p_lines jsonb, p_instructions text, p_promo text, p_payment text, p_guest_name text, p_guest_mobile text, p_idempotency text, p_guest_key text)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  r public.restaurants%rowtype;
  v_table_id uuid;
  v_existing record;
  v_order uuid := gen_random_uuid();
  v_number integer;
  v_subtotal numeric(12, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_tax numeric(12, 2);
  v_offer public.offers%rowtype;
  v_line record;
  v_item public.menu_items%rowtype;
  v_resolved jsonb;
  v_lines jsonb := '[]'::jsonb;
  v_recent integer;
  v_name text := left(nullif(btrim(coalesce(p_guest_name, '')), ''), 80);
  v_mobile text := left(nullif(regexp_replace(coalesce(p_guest_mobile, ''), '\D', '', 'g'), ''), 15);
begin
  if p_guest_key is null or char_length(p_guest_key) not between 16 and 128 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_idempotency is null or char_length(p_idempotency) not between 8 and 128 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_payment is null or p_payment not in ('cash', 'upi') then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if jsonb_array_length(p_lines) > 60 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  -- Every line is an object; its options, when given, are a short list of text ids.
  if exists (select 1 from jsonb_array_elements(p_lines) as e where jsonb_typeof(e) <> 'object') then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if exists (
    select 1 from jsonb_array_elements(p_lines) as e
     where e ? 'options' and jsonb_typeof(e -> 'options') <> 'null'
       and (jsonb_typeof(e -> 'options') <> 'array'
            or jsonb_array_length(e -> 'options') > 32
            or exists (select 1 from jsonb_array_elements(e -> 'options') as o where jsonb_typeof(o) <> 'string'))
  ) then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  select * into r from public.restaurants where id = p_restaurant;
  if not found or not r.is_active or r.plan <> 'pro' then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;

  -- The same attempt sent twice is one order.
  select id, guest_key into v_existing from public.orders where restaurant_id = r.id and idempotency_key = p_idempotency;
  if found then
    if v_existing.guest_key is distinct from p_guest_key then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
    return jsonb_build_object('ok', true, 'order', app.order_json(v_existing.id));
  end if;

  -- A device cannot flood the kitchen.
  select count(*) into v_recent from public.orders where guest_key = p_guest_key and created_at > now() - interval '1 hour';
  if v_recent >= 12 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  if p_table is not null then
    select id into v_table_id from public.tables where restaurant_id = r.id and table_number = p_table and is_active;
    if not found then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  end if;

  -- Price every line from the menu. The same dish with the same choices is one line (quantities add); the same dish with other choices is another
  -- line. An unknown, other-restaurant or sold-out dish, or choices that do not fit the dish, refuse the whole order.
  begin
    for v_line in
      select n.item_id, n.choices, sum(n.qty) as qty, min(n.ord)::integer as pos
        from (
          select (e ->> 'itemId')::uuid as item_id,
                 coalesce((select array_agg(distinct c order by c)
                             from jsonb_array_elements_text(case when jsonb_typeof(e -> 'options') = 'array' then e -> 'options' else '[]'::jsonb end) as c), '{}'::text[]) as choices,
                 (e ->> 'quantity')::integer as qty,
                 ord
            from jsonb_array_elements(p_lines) with ordinality as t(e, ord)
        ) n
       group by n.item_id, n.choices
       order by min(n.ord)
    loop
      select * into v_item from public.menu_items where id = v_line.item_id and restaurant_id = r.id;
      if not found or not v_item.is_available then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
      if v_line.qty is null or v_line.qty < 1 or v_line.qty > 99 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
      v_resolved := app.resolve_options(v_item, v_line.choices);
      if not (v_resolved ->> 'ok')::boolean then return jsonb_build_object('ok', false, 'reason', v_resolved ->> 'reason'); end if;
      v_subtotal := v_subtotal + (v_resolved ->> 'unit')::numeric * v_line.qty;
      v_lines := v_lines || jsonb_build_array(jsonb_build_object(
        'item', v_item.id, 'pos', v_line.pos, 'qty', v_line.qty, 'unit', (v_resolved ->> 'unit')::numeric, 'options', v_resolved -> 'options'));
    end loop;
  exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value or null_value_not_allowed then
    return jsonb_build_object('ok', false, 'reason', 'rejected');
  end;
  v_subtotal := round(v_subtotal, 2);

  begin
    if p_promo is not null and btrim(p_promo) <> '' then
      if not app.module_enabled(r.id, 'offers') then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
      select * into v_offer from public.offers
       where restaurant_id = r.id and code = upper(btrim(p_promo)) and is_active
         and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
         and (max_redemptions is null or redeemed_count < max_redemptions)
       for update;
      if not found or v_subtotal < v_offer.min_subtotal then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
      v_discount := round(v_subtotal * v_offer.percent_off / 100, 2);
      if v_offer.max_discount is not null then v_discount := least(v_discount, v_offer.max_discount); end if;
      update public.offers set redeemed_count = redeemed_count + 1 where id = v_offer.id;
    end if;

    -- GST applies to what is left after the discount, rounded to the paisa, exactly as the app shows it.
    v_tax := round((v_subtotal - v_discount) * r.tax_rate_bps / 10000.0, 2);

    insert into public.order_counters (restaurant_id, last_number) values (r.id, 1)
    on conflict (restaurant_id) do update set last_number = public.order_counters.last_number + 1
    returning last_number into v_number;

    insert into public.orders (
      id, restaurant_id, order_number, customer_name, customer_mobile, table_id, payment_method,
      subtotal, discount_amount, tax_amount, tax_rate_bps, total_amount, promo_code, instructions, idempotency_key, guest_key
    ) values (
      v_order, r.id, v_number, v_name, v_mobile, v_table_id, p_payment,
      v_subtotal, v_discount, v_tax, r.tax_rate_bps, v_subtotal - v_discount + v_tax, v_offer.code,
      left(btrim(coalesce(p_instructions, '')), 300), p_idempotency, p_guest_key
    );

    insert into public.order_items (order_id, restaurant_id, menu_item_id, line_no, name, name_i18n, price, quantity, dietary, image_url, options)
    select v_order, r.id, m.id, (l ->> 'pos')::integer, m.name, app.i18n(m.name, m.translations, 'name') - 'en', (l ->> 'unit')::numeric, (l ->> 'qty')::integer, m.dietary, m.image_url, l -> 'options'
      from jsonb_array_elements(v_lines) as l
      join public.menu_items m on m.id = (l ->> 'item')::uuid;
  exception when unique_violation then
    -- A second tap that raced the first: hand back the order the first one made.
    select id, guest_key into v_existing from public.orders where restaurant_id = r.id and idempotency_key = p_idempotency;
    if found and v_existing.guest_key is not distinct from p_guest_key then
      return jsonb_build_object('ok', true, 'order', app.order_json(v_existing.id));
    end if;
    return jsonb_build_object('ok', false, 'reason', 'rejected');
  end;

  return jsonb_build_object('ok', true, 'order', app.order_json(v_order));
end
$function$;

-- ── The invoice line says what was chosen: "Burger (Large, Extra cheese)"; price is the unit price, amount = price * quantity ───

create or replace function public.invoice_issue(p_order uuid, p_buyer jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $function$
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
    coalesce((select jsonb_agg(jsonb_build_object(
                'name', i.name || coalesce((select ' (' || string_agg(x -> 'choiceName' ->> 'en', ', ' order by n) || ')' from jsonb_array_elements(i.options) with ordinality as t(x, n)), ''),
                'quantity', i.quantity, 'price', i.price, 'amount', round(i.price * i.quantity, 2)) order by i.line_no, i.id)
                from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    auth.uid()
  ) returning id into v_id;
  return app.invoice_json(v_id);
end
$function$;

-- ── Safety net: the migration fails (and rolls back) unless every function carries what it must ───────────────────────

do $$
declare
  d text;
begin
  d := pg_get_functiondef('public.place_order(uuid,integer,jsonb,text,text,text,text,text,text,text)'::regprocedure);
  if position('r.plan <> ''pro''' in d) = 0 then raise exception 'place_order lost the plan <> pro refusal'; end if;
  if position('app.module_enabled(r.id, ''offers'')' in d) = 0 then raise exception 'place_order lost the offers-module refusal'; end if;
  if position('app.resolve_options' in d) = 0 then raise exception 'place_order does not resolve options'; end if;
  if position('v_offer.code' in d) = 0 or position('idempotency_key = p_idempotency' in d) = 0 then raise exception 'place_order lost the promo or idempotency parts'; end if;

  d := pg_get_functiondef('app.order_json(uuid,boolean)'::regprocedure);
  if position('menuItemId' in d) = 0 or position('''options'', i.options' in d) = 0 then raise exception 'order_json does not return options'; end if;

  d := pg_get_functiondef('public.guest_menu(uuid)'::regprocedure);
  if position('''options'', m.options' in d) = 0 or position('''badges''' in d) = 0 then raise exception 'guest_menu does not return options and badges'; end if;

  d := pg_get_functiondef('public.invoice_issue(uuid,jsonb)'::regprocedure);
  if position('choiceName' in d) = 0 then raise exception 'invoice_issue does not write the options'; end if;
end
$$;
