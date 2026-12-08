-- Menu upgrade, phase C: buy-X-get-Y offers, and offers that apply AUTOMATICALLY (docs/menu/offer-rules-spec.md, Part 2; decisions M-8 in docs/menu/PROGRESS.md).
--
-- WHAT THIS DOES
--   * offers gain: kind ('percent' | 'buy_get'), buy_qty, get_qty, a scope (the whole basket, one category, or a list of dishes), auto_apply.
--   * app.offer_discount(offer, lines, subtotal) is the one place that says how much an offer takes off a basket, exactly as the spec: min_subtotal against
--     the whole subtotal; percent = round half up of subtotal * percent; buy_get = the n cheapest eligible units, n = floor(E / (buy + get)) * get,
--     times percent_off (100 = free); then max_discount, then never more than the subtotal.
--   * place_order picks the offer: the candidates are every automatic offer that is active, in its window and has redemptions left (only while the
--     offers module is on) plus the code the guest typed; the largest discount wins; ties go to the typed code, then the older offer, then the smaller
--     code. A typed code that is not applicable (unknown, inactive, outside its window, used up, below min_subtotal, or worth nothing) refuses the order; a
--     typed code that merely loses to a better automatic offer is not used and not refused. Only the winner's redemption counter goes up.
--   * orders.offer_snapshot keeps which offer was applied (code, title in every language, kind, whether it was automatic) for receipts.
--   * guest_offers returns what the app needs to work out the same winner locally; app.order_json returns the offer snapshot.
--
-- place_order is replaced whole again (it is the phase B body with the promo section changed). It keeps BOTH live guards, the plan <> 'pro'
-- refusal and the offers-module gate, and the DO block at the end asserts that; the migration rolls back if anything is missing. The function bodies
-- before this change are saved in supabase/backups/fn-snapshots-2026-12-08-*/ (the rollback).

-- ── Columns and constraints ────────────────────────────────────────────────────────────────────────────────────────────

alter table public.offers add column if not exists kind text not null default 'percent';
alter table public.offers add column if not exists buy_qty smallint;
alter table public.offers add column if not exists get_qty smallint;
alter table public.offers add column if not exists scope_kind text not null default 'all';
alter table public.offers add column if not exists scope_category_id uuid;
alter table public.offers add column if not exists scope_item_ids uuid[] not null default '{}'::uuid[];
alter table public.offers add column if not exists auto_apply boolean not null default false;
alter table public.orders add column if not exists offer_snapshot jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'offers_kind') then
    alter table public.offers add constraint offers_kind check (kind in ('percent', 'buy_get'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'offers_buy_get_qty') then
    alter table public.offers add constraint offers_buy_get_qty check (kind = 'percent' or coalesce(buy_qty between 1 and 20 and get_qty between 1 and 20, false));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'offers_scope') then
    alter table public.offers add constraint offers_scope check (
      scope_kind in ('all', 'category', 'items')
      and (scope_kind <> 'category' or scope_category_id is not null)
      and (scope_kind <> 'items' or cardinality(scope_item_ids) between 1 and 50));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'orders_offer_snapshot_object') then
    alter table public.orders add constraint orders_offer_snapshot_object check (offer_snapshot is null or jsonb_typeof(offer_snapshot) = 'object');
  end if;
end
$$;

-- ── How much one offer takes off a basket ──────────────────────────────────────────────────────────────────────────────
-- p_lines is the priced basket place_order builds: [{item, cat, pos, qty, unit, options}], `unit` already including the chosen options.
create or replace function app.offer_discount(o public.offers, p_lines jsonb, p_subtotal numeric)
returns numeric language plpgsql stable set search_path = '' as $$
declare
  v_d numeric := 0;
  v_units numeric[];
  v_eligible integer;
  v_free_units integer;
  v_free numeric;
begin
  if p_subtotal < o.min_subtotal then return 0; end if;

  if o.kind = 'buy_get' then
    select array_agg(x.unit order by x.unit) into v_units
      from (
        select (l ->> 'unit')::numeric as unit
          from jsonb_array_elements(p_lines) as l
          cross join lateral generate_series(1, (l ->> 'qty')::integer) as g
         where o.scope_kind = 'all'
            or (o.scope_kind = 'category' and (l ->> 'cat')::uuid is not distinct from o.scope_category_id)
            or (o.scope_kind = 'items' and (l ->> 'item')::uuid = any (o.scope_item_ids))
      ) x;
    v_eligible := coalesce(array_length(v_units, 1), 0);
    v_free_units := (v_eligible / (o.buy_qty + o.get_qty)) * o.get_qty;
    if v_free_units < 1 then return 0; end if;
    select coalesce(sum(u), 0) into v_free from unnest(v_units[1:v_free_units]) as u;
    v_d := round(v_free * o.percent_off / 100, 2);
  else
    v_d := round(p_subtotal * o.percent_off / 100, 2);
  end if;

  if o.max_discount is not null then v_d := least(v_d, o.max_discount); end if;
  return greatest(least(v_d, p_subtotal), 0);
end
$$;

revoke all on function app.offer_discount(public.offers, jsonb, numeric) from public;

-- ── What a guest's app needs to work out the same winner ───────────────────────────────────────────────────────────────

create or replace function public.guest_offers(p_restaurant uuid)
returns jsonb language sql stable security definer set search_path = '' as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'code', o.code,
    'title', app.i18n(o.title, o.translations, 'title'),
    'description', app.i18n(o.description, o.translations, 'description'),
    'percentOff', o.percent_off,
    'minSubtotal', o.min_subtotal,
    'maxDiscount', o.max_discount,
    'kind', o.kind,
    'buyQty', o.buy_qty,
    'getQty', o.get_qty,
    'scope', case o.scope_kind
               when 'category' then jsonb_build_object('type', 'category', 'categoryId', o.scope_category_id)
               when 'items' then jsonb_build_object('type', 'items', 'itemIds', to_jsonb(o.scope_item_ids))
               else jsonb_build_object('type', 'all') end,
    'autoApply', o.auto_apply,
    'createdAt', o.created_at
  ) order by o.created_at, o.code), '[]'::jsonb)
  from public.offers o
  join public.restaurants r on r.id = o.restaurant_id and r.is_active
  where o.restaurant_id = p_restaurant and app.module_enabled(p_restaurant, 'offers')
    and o.is_active
    and (o.starts_at is null or o.starts_at <= now())
    and (o.ends_at is null or o.ends_at > now())
    and (o.max_redemptions is null or o.redeemed_count < o.max_redemptions)
$function$;

-- ── Every order returns which offer was applied ────────────────────────────────────────────────────────────────────────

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
    'offer', o.offer_snapshot,
    'acceptedAt', o.accepted_at,
    'closedAt', o.closed_at,
    'onHold', o.on_hold,
    'prepChecked', to_jsonb(o.prep_checked)
  ) || case when p_with_guest then jsonb_build_object('guest', jsonb_build_object('name', o.customer_name, 'mobile', o.customer_mobile)) else '{}'::jsonb end
  from public.orders o
  left join public.tables t on t.id = o.table_id
  where o.id = p_order
$function$;

-- ── Placing an order: the phase B function with the new choice of offer ────────────────────────────────────────────────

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
  v_typed public.offers%rowtype;
  v_typed_code text;
  v_try public.offers%rowtype;
  v_cand record;
  v_snapshot jsonb;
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
        'item', v_item.id, 'cat', v_item.category_id, 'pos', v_line.pos, 'qty', v_line.qty, 'unit', (v_resolved ->> 'unit')::numeric, 'options', v_resolved -> 'options'));
    end loop;
  exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value or null_value_not_allowed then
    return jsonb_build_object('ok', false, 'reason', 'rejected');
  end;
  v_subtotal := round(v_subtotal, 2);

  begin
    -- The offer: a typed code that is not applicable refuses the order; otherwise the biggest discount among the typed code and the automatic
    -- offers wins (ties: the typed code, then the older offer, then the smaller code). Only the winner is counted as redeemed.
    v_typed_code := nullif(upper(btrim(coalesce(p_promo, ''))), '');
    if v_typed_code is not null then
      if not app.module_enabled(r.id, 'offers') then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
      select * into v_typed from public.offers
       where restaurant_id = r.id and code = v_typed_code and is_active
         and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
         and (max_redemptions is null or redeemed_count < max_redemptions);
      if not found or app.offer_discount(v_typed, v_lines, v_subtotal) <= 0 then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
    end if;

    for v_cand in
      select q.id, q.d, q.is_typed
        from (
          select o.id, o.created_at, o.code, app.offer_discount(o, v_lines, v_subtotal) as d, coalesce(o.code = v_typed_code, false) as is_typed
            from public.offers o
           where o.restaurant_id = r.id and o.is_active
             and (o.starts_at is null or o.starts_at <= now()) and (o.ends_at is null or o.ends_at > now())
             and (o.max_redemptions is null or o.redeemed_count < o.max_redemptions)
             and ((o.auto_apply and app.module_enabled(r.id, 'offers')) or o.code = v_typed_code)
        ) q
       where q.d > 0
       order by q.d desc, q.is_typed desc, q.created_at asc, q.code collate "C" asc
    loop
      select * into v_try from public.offers where id = v_cand.id for update;
      if v_try.is_active and (v_try.starts_at is null or v_try.starts_at <= now()) and (v_try.ends_at is null or v_try.ends_at > now())
         and (v_try.max_redemptions is null or v_try.redeemed_count < v_try.max_redemptions) then
        v_offer := v_try;
        v_discount := v_cand.d;
        update public.offers set redeemed_count = redeemed_count + 1 where id = v_offer.id;
        exit;
      end if;
      -- The code the guest typed was used up a moment ago: refuse. An automatic offer used up meanwhile: try the next best.
      if v_cand.is_typed then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
    end loop;

    if v_offer.id is not null then
      v_snapshot := jsonb_build_object('code', v_offer.code, 'title', app.i18n(v_offer.title, v_offer.translations, 'title'), 'kind', v_offer.kind,
                                       'auto', v_offer.code is distinct from v_typed_code);
    end if;

    -- GST applies to what is left after the discount, rounded to the paisa, exactly as the app shows it.
    v_tax := round((v_subtotal - v_discount) * r.tax_rate_bps / 10000.0, 2);

    insert into public.order_counters (restaurant_id, last_number) values (r.id, 1)
    on conflict (restaurant_id) do update set last_number = public.order_counters.last_number + 1
    returning last_number into v_number;

    insert into public.orders (
      id, restaurant_id, order_number, customer_name, customer_mobile, table_id, payment_method,
      subtotal, discount_amount, tax_amount, tax_rate_bps, total_amount, promo_code, offer_snapshot, instructions, idempotency_key, guest_key
    ) values (
      v_order, r.id, v_number, v_name, v_mobile, v_table_id, p_payment,
      v_subtotal, v_discount, v_tax, r.tax_rate_bps, v_subtotal - v_discount + v_tax, v_offer.code, v_snapshot,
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

-- ── Safety net: the migration fails (and rolls back) unless every function carries what it must ───────────────────────

do $$
declare
  d text;
begin
  d := pg_get_functiondef('public.place_order(uuid,integer,jsonb,text,text,text,text,text,text,text)'::regprocedure);
  if position('r.plan <> ''pro''' in d) = 0 then raise exception 'place_order lost the plan <> pro refusal'; end if;
  if position('app.module_enabled(r.id, ''offers'')' in d) = 0 then raise exception 'place_order lost the offers-module gate'; end if;
  if position('app.resolve_options' in d) = 0 then raise exception 'place_order lost the option resolving'; end if;
  if position('app.offer_discount' in d) = 0 or position('offer_snapshot' in d) = 0 then raise exception 'place_order does not choose an offer'; end if;
  if position('idempotency_key = p_idempotency' in d) = 0 then raise exception 'place_order lost the idempotency part'; end if;

  d := pg_get_functiondef('public.guest_offers(uuid)'::regprocedure);
  if position('app.module_enabled(p_restaurant, ''offers'')' in d) = 0 then raise exception 'guest_offers lost the offers-module gate'; end if;
  if position('autoApply' in d) = 0 then raise exception 'guest_offers does not return autoApply'; end if;

  d := pg_get_functiondef('app.order_json(uuid,boolean)'::regprocedure);
  if position('''offer'', o.offer_snapshot' in d) = 0 or position('''options'', i.options' in d) = 0 then raise exception 'order_json lost options or the offer'; end if;
end
$$;
