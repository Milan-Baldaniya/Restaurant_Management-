-- 9/9  Two ordering bugs found by the orders screen's tests.
--
--   * The lines of an order had no position, and every line of one order is written in the same instant, so they came back in an
--     arbitrary (but repeatable) order. They now carry `line_no`: the order the guest added the dishes in. Existing lines are numbered
--     by id (their real order was never recorded).
--   * One statement can write many audit entries at once (a bulk "mark 30 dishes sold out"), and now() is the same for all of them, so
--     paging the activity log by time alone skipped some at a page boundary. Entries are stamped with the real clock instead, so no two
--     share an instant.

alter table public.order_items add column if not exists line_no integer not null default 0;
update public.order_items i set line_no = n.rn
  from (select id, row_number() over (partition by order_id order by created_at, id) rn from public.order_items) n
 where n.id = i.id;

alter table public.audit_log alter column created_at set default clock_timestamp();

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
$$;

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

    insert into public.order_items (order_id, restaurant_id, menu_item_id, line_no, name, name_i18n, price, quantity, dietary, image_url)
    select v_order, r.id, m.id, q.pos, m.name, app.i18n(m.name, m.translations, 'name') - 'en', m.price, q.qty, m.dietary, m.image_url
      from (select (e ->> 'itemId')::uuid as item_id, sum((e ->> 'quantity')::integer) as qty, min(ord)::integer as pos
              from jsonb_array_elements(p_lines) with ordinality as t(e, ord) group by 1) q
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
