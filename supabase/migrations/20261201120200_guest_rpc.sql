-- 3/4  The guest portal's API: everything a diner's phone may do, as validated, server-priced functions.
--
-- A guest has no account and no table access. They call these functions with the public key; each one checks its own input,
-- reads only what a diner may see, and returns JSON in exactly the shape the app's service contract expects.
--   * Prices, GST, discounts and totals are computed HERE from the menu, never trusted from the browser.
--   * A guest is recognised by `guest_key`, a long random string their device generates; it replaces the spoofable
--     `x-customer-mobile` header. Only someone holding the key can read that order.
--   * place_order is idempotent: the same idempotency key twice returns the first order instead of a duplicate.

-- ── Shared helpers (not exposed through the API) ──────────────────────────────────────────────────────────────────────

-- {"en": "<base>", "hi": "...", "gu": "..."}: the base text plus whichever translations exist for `p_field`.
create or replace function app.i18n(p_base text, p_translations jsonb, p_field text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('en', coalesce(p_base, '')) || coalesce((
    select jsonb_object_agg(e.key, e.value ->> p_field)
      from jsonb_each(p_translations) e
     where e.key in ('hi', 'gu') and nullif(btrim(e.value ->> p_field), '') is not null
  ), '{}'::jsonb)
$$;

-- One order in the app's `Order` shape. `p_with_guest` adds the diner's name and mobile (staff screens only).
create or replace function app.order_json(p_order uuid, p_with_guest boolean default false)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id,
    'number', o.order_number::text,
    'status', o.status::text,
    'createdAt', o.created_at,
    'table', case when t.id is null then null else jsonb_build_object('id', t.id, 'number', t.table_number, 'isParcel', t.table_number = 0) end,
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'itemId', i.id,
        'name', jsonb_build_object('en', i.name) || i.name_i18n,
        'price', i.price, 'quantity', i.quantity, 'dietary', i.dietary, 'imageUrl', i.image_url
      ) order by i.created_at, i.id)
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
$$;

revoke all on function app.i18n(text, jsonb, text), app.order_json(uuid, boolean) from public;
grant execute on function app.i18n(text, jsonb, text), app.order_json(uuid, boolean) to authenticated, service_role;

-- ── guest_entry: resolve a scanned link (`/r/<slug>?table=5&t=<token>`) ───────────────────────────────────────────────
create or replace function public.guest_entry(p_slug text, p_table integer default null, p_token text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  r public.restaurants%rowtype;
  t public.tables%rowtype;
  info jsonb;
begin
  select * into r from public.restaurants where slug = lower(btrim(p_slug));
  if not found then return jsonb_build_object('status', 'not-found'); end if;

  info := jsonb_build_object(
    'id', r.id, 'slug', r.slug, 'name', r.name, 'logoUrl', r.logo_url, 'currency', r.currency,
    'taxRateBps', r.tax_rate_bps, 'defaultLocale', r.default_locale, 'enabledLocales', to_jsonb(r.enabled_locales), 'brandSeed', r.brand_seed
  );
  if not r.is_active then return jsonb_build_object('status', 'inactive', 'restaurant', info); end if;
  if p_table is null then return jsonb_build_object('status', 'ok', 'restaurant', info, 'table', null); end if;

  select * into t from public.tables where restaurant_id = r.id and table_number = p_table;
  -- A table that does not exist or is switched off is refused, and so is a printed code whose secret was rotated.
  if not found or not t.is_active
     or (coalesce(p_token, '') <> '' and p_token <> t.qr_token)
     or (r.require_table_token and coalesce(p_token, '') = '') then
    return jsonb_build_object('status', 'invalid-table', 'restaurant', info);
  end if;
  return jsonb_build_object('status', 'ok', 'restaurant', info, 'table', jsonb_build_object('id', t.id, 'number', t.table_number, 'isParcel', t.table_number = 0));
end
$$;

-- ── guest_menu: categories with their dishes, names in every language the restaurant provided ───────────────────────────
create or replace function public.guest_menu(p_restaurant uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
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
        'prepMinutes', m.prep_minutes
      ) order by m.sort_order, m.created_at, m.id)
      from public.menu_items m where m.category_id = c.id), '[]'::jsonb)
  ) order by c.sort_order, c.created_at, c.id), '[]'::jsonb)
  from public.categories c
  join public.restaurants r on r.id = c.restaurant_id and r.is_active
  where c.restaurant_id = p_restaurant
$$;

-- ── guest_offers: the promo codes a diner may use right now ───────────────────────────────────────────────────────────
create or replace function public.guest_offers(p_restaurant uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'code', o.code,
    'title', app.i18n(o.title, o.translations, 'title'),
    'description', app.i18n(o.description, o.translations, 'description'),
    'percentOff', o.percent_off,
    'minSubtotal', o.min_subtotal,
    'maxDiscount', o.max_discount
  ) order by o.created_at, o.code), '[]'::jsonb)
  from public.offers o
  join public.restaurants r on r.id = o.restaurant_id and r.is_active
  where o.restaurant_id = p_restaurant
    and o.is_active
    and (o.starts_at is null or o.starts_at <= now())
    and (o.ends_at is null or o.ends_at > now())
    and (o.max_redemptions is null or o.redeemed_count < o.max_redemptions)
$$;

-- ── place_order ───────────────────────────────────────────────────────────────────────────────────────────────────────
-- p_lines: [{"itemId": "<uuid>", "quantity": 2}, ...]   Returns {"ok": true, "order": {...}} or {"ok": false, "reason": "..."}.
create or replace function public.place_order(
  p_restaurant uuid, p_table integer, p_lines jsonb, p_instructions text, p_promo text, p_payment text,
  p_guest_name text, p_guest_mobile text, p_idempotency text, p_guest_key text
) returns jsonb language plpgsql security definer set search_path = '' as $$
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
  v_recent integer;
  v_name text := left(nullif(btrim(coalesce(p_guest_name, '')), ''), 80);
  v_mobile text := left(nullif(regexp_replace(coalesce(p_guest_mobile, ''), '\D', '', 'g'), ''), 15);
begin
  if p_guest_key is null or char_length(p_guest_key) not between 16 and 128 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_idempotency is null or char_length(p_idempotency) not between 8 and 128 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_payment is null or p_payment not in ('cash', 'upi') then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if jsonb_array_length(p_lines) > 60 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  select * into r from public.restaurants where id = p_restaurant;
  if not found or not r.is_active then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;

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

  -- Price every line from the menu. An unknown, other-restaurant or sold-out dish refuses the whole order.
  begin
    for v_line in
      select q.qty, m.id as menu_id, m.price, m.is_available
        from (select (e ->> 'itemId')::uuid as item_id, sum((e ->> 'quantity')::integer) as qty from jsonb_array_elements(p_lines) e group by 1) q
        left join public.menu_items m on m.id = q.item_id and m.restaurant_id = r.id
    loop
      if v_line.menu_id is null or not v_line.is_available then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
      if v_line.qty is null or v_line.qty < 1 or v_line.qty > 99 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
      v_subtotal := v_subtotal + v_line.price * v_line.qty;
    end loop;
  exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value or null_value_not_allowed then
    return jsonb_build_object('ok', false, 'reason', 'rejected');
  end;
  v_subtotal := round(v_subtotal, 2);

  begin
    if p_promo is not null and btrim(p_promo) <> '' then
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

    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, name_i18n, price, quantity, dietary, image_url)
    select v_order, r.id, m.id, m.name, app.i18n(m.name, m.translations, 'name') - 'en', m.price, q.qty, m.dietary, m.image_url
      from (select (e ->> 'itemId')::uuid as item_id, sum((e ->> 'quantity')::integer) as qty from jsonb_array_elements(p_lines) e group by 1) q
      join public.menu_items m on m.id = q.item_id and m.restaurant_id = r.id;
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
$$;

-- ── guest_orders: the orders this device placed (and only those) ──────────────────────────────────────────────────────
create or replace function public.guest_orders(p_restaurant uuid, p_guest_key text, p_ids uuid[] default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(app.order_json(o.id) order by o.created_at desc), '[]'::jsonb)
  from (
    select id, created_at from public.orders
     where restaurant_id = p_restaurant
       and char_length(coalesce(p_guest_key, '')) >= 16
       and guest_key = p_guest_key
       and (p_ids is null or id = any (p_ids))
     order by created_at desc
     limit 50
  ) o
$$;

-- ── call_waiter ───────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.call_waiter(p_restaurant uuid, p_table integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_table is null or not exists (
    select 1 from public.tables t join public.restaurants r on r.id = t.restaurant_id and r.is_active
     where t.restaurant_id = p_restaurant and t.table_number = p_table and t.is_active
  ) then
    return jsonb_build_object('ok', false, 'reason', 'network');
  end if;
  if exists (select 1 from public.waiter_calls where restaurant_id = p_restaurant and table_number = p_table and created_at > now() - interval '45 seconds') then
    return jsonb_build_object('ok', false, 'reason', 'throttled');
  end if;
  insert into public.waiter_calls (restaurant_id, table_number) values (p_restaurant, p_table);
  return jsonb_build_object('ok', true);
end
$$;

-- ── Who may call what ─────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.guest_entry(text, integer, text), public.guest_menu(uuid), public.guest_offers(uuid),
  public.place_order(uuid, integer, jsonb, text, text, text, text, text, text, text),
  public.guest_orders(uuid, text, uuid[]), public.call_waiter(uuid, integer) from public;

grant execute on function public.guest_entry(text, integer, text), public.guest_menu(uuid), public.guest_offers(uuid),
  public.place_order(uuid, integer, jsonb, text, text, text, text, text, text, text),
  public.guest_orders(uuid, text, uuid[]), public.call_waiter(uuid, integer) to anon, authenticated, service_role;
