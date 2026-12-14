-- Captured 2026-12-14T08:27:00.466Z from project kmqdezdtwlzwziajcpyg via pg_get_functiondef. READ-ONLY copy for the later set-based rewrite (D1/D3-D7). Do not apply.

-- app.audit_row()  volatility=v (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.audit_row()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if coalesce(current_setting('app.translating', true), '') = '1' then return coalesce(new, old); end if;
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
$function$;

-- app.drop_translations()  volatility=v (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.drop_translations()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.content_translations ct
   where ct.entity = case tg_table_name when 'menu_items' then 'menu_item' when 'categories' then 'category' else 'offer' end and ct.entity_id = old.id;
  return old;
end
$function$;

-- app.has_role(p_restaurant uuid, p_roles text[])  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.has_role(p_restaurant uuid, p_roles text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.restaurant_users ru
     where ru.restaurant_id = p_restaurant and ru.user_id = (select auth.uid()) and ru.is_active and ru.role = any (p_roles)
  )
$function$;

-- app.is_member(p_restaurant uuid)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.is_member(p_restaurant uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select app.has_role(p_restaurant, array['owner', 'manager', 'kitchen', 'waiter'])
$function$;

-- app.lock_restaurant()  volatility=v (i=immutable s=stable v=volatile) security_definer=false parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.lock_restaurant()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.restaurant_id is distinct from old.restaurant_id then
    raise exception 'restaurant_id cannot change' using errcode = '42501';
  end if;
  return new;
end
$function$;

-- app.menu_items_links_guard()  volatility=v (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.menu_items_links_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id text;
  v_linked public.menu_items%rowtype;
begin
  if not exists (
    select 1 from jsonb_array_elements(new.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId'
  ) then
    return new;
  end if;

  -- A dish that other dishes link to cannot itself become a combo (no nesting, in either direction).
  if tg_op = 'UPDATE' and exists (
    select 1 from public.menu_items o
     where o.restaurant_id = new.restaurant_id and o.id <> new.id
       and jsonb_path_exists(o.options, '$[*].choices[*] ? (@.itemId == $id)', jsonb_build_object('id', new.id::text))
  ) then
    raise exception 'menu-link-used: this dish is part of another combo, so it cannot be a combo itself' using errcode = '23514';
  end if;

  for v_id in
    select distinct c ->> 'itemId' from jsonb_array_elements(new.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId'
  loop
    if v_id = new.id::text then
      raise exception 'menu-link-self: a combo cannot contain itself' using errcode = '23514';
    end if;
    select * into v_linked from public.menu_items where id::text = v_id and restaurant_id = new.restaurant_id;
    if not found then
      raise exception 'menu-link-missing: a dish in this combo is not on this menu' using errcode = '23514';
    end if;
    if exists (select 1 from jsonb_array_elements(v_linked.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId') then
      raise exception 'menu-link-nested: a combo cannot contain another combo' using errcode = '23514';
    end if;
  end loop;
  return new;
end
$function$;

-- app.module_enabled(p_restaurant uuid, p_key text)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.module_enabled(p_restaurant uuid, p_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select m.is_enabled from public.restaurant_modules m where m.restaurant_id = p_restaurant and m.module_key = p_key), false)
$function$;

-- app.order_json(p_order uuid, p_with_guest boolean)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.order_json(p_order uuid, p_with_guest boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

-- app.orders_guard()  volatility=v (i=immutable s=stable v=volatile) security_definer=false parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.orders_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$;

-- app.queue_translations()  volatility=v (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.queue_translations()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_entity   text   := case tg_table_name when 'menu_items' then 'menu_item' when 'categories' then 'category' else 'offer' end;
  v_fields   text[] := case tg_table_name when 'menu_items' then array['name', 'description'] when 'categories' then array['name'] else array['title', 'description'] end;
  v_enabled  text[];
  v_tr       jsonb  := coalesce(new.translations, '{}'::jsonb);
  v_tr_old   jsonb  := case when tg_op = 'UPDATE' then coalesce(old.translations, '{}'::jsonb) else '{}'::jsonb end;
  v_base     jsonb  := to_jsonb(new);
  v_base_old jsonb  := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_patch    jsonb  := '{}'::jsonb;
  v_locs     text[];
  v_targets  text[];
  v_manual   text[];
  v_changed  text[];
  v_pivot    text;
  v_prev     text;
  v_src      text;
  v_hash     text;
  v_key      text;
  v_hit      text;
  f          text;
  loc        text;
  cur        text;
  prev       text;
  st         public.content_translations;
begin
  -- The worker's own write: the text it stores is not "the owner typed something".
  if coalesce(current_setting('app.translating', true), '') = '1' then return new; end if;

  select r.enabled_locales into v_enabled from public.restaurants r where r.id = new.restaurant_id;
  v_enabled := coalesce(v_enabled, array['en']);

  foreach f in array v_fields loop
    v_manual := '{}'; v_changed := '{}';
    v_locs := array(
      select distinct x from unnest(array['en'] || v_enabled || array(select jsonb_object_keys(v_tr)) || array(select jsonb_object_keys(v_tr_old))) x
       where x ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' order by x
    );

    -- Pass 1: what did the owner write or change in each language?
    foreach loc in array v_locs loop
      cur  := nullif(btrim(case when loc = 'en' then v_base ->> f else v_tr -> loc ->> f end), '');
      prev := nullif(btrim(case when loc = 'en' then v_base_old ->> f else v_tr_old -> loc ->> f end), '');
      select * into st from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;

      if cur is not null and (tg_op = 'INSERT' or cur is distinct from prev) then
        insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status)
        values (v_entity, new.id, f, loc, new.restaurant_id, 'manual', 'done')
        on conflict (entity, entity_id, field, locale) do update
          set origin = 'manual', status = 'done', source_locale = null, source_hash = null, source_key = null, attempts = 0, last_error = null, updated_at = now();
        v_manual := v_manual || loc;
        v_changed := v_changed || loc;
      elsif cur is null and prev is not null then
        -- The owner emptied it: it becomes a gap the machine fills again ("revert to automatic").
        delete from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;
      elsif cur is not null then
        if st.entity is null then
          -- Text from before automatic translation existed: someone typed it, so it is protected.
          insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status)
          values (v_entity, new.id, f, loc, new.restaurant_id, 'manual', 'done')
          on conflict (entity, entity_id, field, locale) do nothing;
          v_manual := v_manual || loc;
        elsif st.origin = 'manual' then
          v_manual := v_manual || loc;
        end if;
      end if;
    end loop;

    -- Pass 2: which language do the others come from? English when the owner wrote it; else the language the owner wrote in, keeping the
    -- earlier choice when it is still valid so an edit to one translation does not change where the rest come from.
    v_pivot := null;
    if 'en' = any (v_manual) then
      v_pivot := 'en';
    elsif cardinality(v_manual) > 0 then
      select ct.source_locale into v_prev from public.content_translations ct
       where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.origin = 'auto' and ct.source_locale is not null
       order by ct.updated_at desc limit 1;
      if v_prev = any (v_manual) then v_pivot := v_prev;
      elsif cardinality(v_changed) > 0 then v_pivot := v_changed[1];
      else
        select ct.locale into v_pivot from public.content_translations ct
         where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.origin = 'manual' and ct.locale = any (v_manual)
         order by ct.updated_at desc, ct.locale limit 1;
        v_pivot := coalesce(v_pivot, v_manual[1]);
      end if;
    end if;

    if v_pivot is null then
      -- Nothing is written in any language for this field any more: the machine text and its queue go too.
      delete from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f;
      foreach loc in array v_locs loop
        if loc <> 'en' then v_tr := app.tr_strip(v_tr, loc, f); end if;
      end loop;
      if f = 'description' then
        v_patch := v_patch || jsonb_build_object(f, case when tg_table_name = 'offers' then '' else null end);
      end if;
    else
      v_src := nullif(btrim(case when v_pivot = 'en' then v_base ->> f else v_tr -> v_pivot ->> f end), '');
      v_hash := app.tr_hash(v_pivot, v_src);
      v_key := app.tr_norm(v_src);
      v_targets := array(select distinct x from unnest(array['en'] || v_enabled) x where x ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$');

      -- Pass 3: every language that is not the owner's own text is a target. Fresh ones stay; stale or missing ones are filled from the
      -- memory when it has them, and queued for the worker when it does not.
      foreach loc in array v_targets loop
        continue when loc = v_pivot or loc = any (v_manual);
        select * into st from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;
        cur := nullif(btrim(case when loc = 'en' then v_base ->> f else v_tr -> loc ->> f end), '');

        continue when st.entity is not null and st.origin = 'auto' and st.source_hash = v_hash
          and (st.status in ('pending', 'working', 'skipped') or (st.status = 'done' and cur is not null));

        v_hit := app.tr_memory_hit(v_pivot, loc, v_src, app.tr_max_length(v_entity, f));

        insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status, source_locale, source_hash, source_key, attempts, last_error, not_before)
        values (v_entity, new.id, f, loc, new.restaurant_id, 'auto', case when v_hit is null then 'pending' else 'done' end, v_pivot, v_hash, v_key, 0, null, now())
        on conflict (entity, entity_id, field, locale) do update
          set origin = 'auto', status = excluded.status, source_locale = v_pivot, source_hash = v_hash, source_key = v_key, attempts = 0, last_error = null, not_before = now(), updated_at = now();

        if v_hit is not null then
          -- Known: shown at once.
          if loc = 'en' then v_patch := v_patch || jsonb_build_object(f, v_hit);
          else v_tr := app.tr_put(v_tr, loc, f, v_hit);
          end if;
        elsif loc = 'en' then
          -- Until the new text exists, guests read the source text instead of an out-of-date translation.
          v_patch := v_patch || jsonb_build_object(f, v_src);
        else
          v_tr := app.tr_strip(v_tr, loc, f);
        end if;
      end loop;
    end if;
  end loop;

  new.translations := v_tr;
  if v_patch <> '{}'::jsonb then new := jsonb_populate_record(new, v_patch); end if;
  return new;
end
$function$;

-- app.restaurants_guard()  volatility=v (i=immutable s=stable v=volatile) security_definer=false parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.restaurants_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$;

-- app.touch_updated_at()  volatility=v (i=immutable s=stable v=volatile) security_definer=false parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  new.updated_at := now();
  return new;
end
$function$;

-- public.admin_orders(p_restaurant uuid, p_filters jsonb)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.admin_orders(p_restaurant uuid, p_filters jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_limit integer := least(greatest(coalesce((p_filters ->> 'limit')::integer, 50), 1), 200);
  v_status text[] := case when jsonb_typeof(p_filters -> 'status') = 'array' then array(select jsonb_array_elements_text(p_filters -> 'status')) end;
  v_from timestamptz := nullif(p_filters ->> 'from', '')::timestamptz;
  v_to timestamptz := nullif(p_filters ->> 'to', '')::timestamptz;
  v_table integer := nullif(p_filters ->> 'table', '')::integer;
  v_payment text := nullif(p_filters ->> 'payment', '');
  v_q text := nullif(btrim(coalesce(p_filters ->> 'q', '')), '');
  v_like text;
  v_number integer;
  v_before_at timestamptz := nullif(p_filters -> 'before' ->> 'createdAt', '')::timestamptz;
  v_before_id uuid := nullif(p_filters -> 'before' ->> 'id', '')::uuid;
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'orders');
  if v_q is not null then
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    -- "#1042" or "1042" is an order number; anything else (or a number too long to be one) simply matches no order number.
    v_number := case when regexp_replace(v_q, '^#', '') ~ '^[0-9]{1,9}$' then regexp_replace(v_q, '^#', '')::integer end;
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
              or o.id in (select s.id from public.orders s
                           where s.restaurant_id = p_restaurant
                             and (s.order_number = v_number or s.customer_name ilike v_like or s.customer_mobile like v_like))
              or o.id in (select i.order_id from public.order_items i where i.restaurant_id = p_restaurant and i.name ilike v_like))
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
$function$;

-- public.admin_overview(p_restaurant uuid)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.admin_overview(p_restaurant uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_tz text;
  v_today date;
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'overview');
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
$function$;

-- public.guest_entry(p_slug text, p_table integer, p_token text)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.guest_entry(p_slug text, p_table integer DEFAULT NULL::integer, p_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.restaurants%rowtype;
  t public.tables%rowtype;
  info jsonb;
begin
  select * into r from public.restaurants where slug = lower(btrim(p_slug));
  if not found then return jsonb_build_object('status', 'not-found'); end if;

  info := jsonb_build_object(
    'id', r.id, 'slug', r.slug, 'name', r.name, 'logoUrl', r.logo_url, 'currency', r.currency,
    'taxRateBps', r.tax_rate_bps, 'defaultLocale', r.default_locale, 'enabledLocales', to_jsonb(r.enabled_locales), 'brandSeed', r.brand_seed, 'plan', r.plan, 'features', jsonb_build_object('ordering', r.plan = 'pro')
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
$function$;

-- public.guest_menu(p_restaurant uuid)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.guest_menu(p_restaurant uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', app.i18n(c.name, c.translations, 'name'),
    'sortOrder', c.sort_order,
    'icon', c.icon,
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
        'options', app.options_with_links(m.restaurant_id, m.options),
        'badges', to_jsonb(m.badges)
      ) order by m.sort_order, m.created_at, m.id)
      from public.menu_items m where m.category_id = c.id and m.is_listed), '[]'::jsonb)
  ) order by c.sort_order, c.created_at, c.id), '[]'::jsonb)
  from public.categories c
  join public.restaurants r on r.id = c.restaurant_id and r.is_active
  where c.restaurant_id = p_restaurant
$function$;

-- public.guest_offers(p_restaurant uuid)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.guest_offers(p_restaurant uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

-- public.guest_orders(p_restaurant uuid, p_guest_key text, p_ids uuid[])  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.guest_orders(p_restaurant uuid, p_guest_key text, p_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

-- public.kitchen_snapshot(p_restaurant uuid)  volatility=s (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.kitchen_snapshot(p_restaurant uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform app.require_member(p_restaurant);
  perform app.require_module(p_restaurant, 'kitchen');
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
$function$;

-- public.place_order(p_restaurant uuid, p_table integer, p_lines jsonb, p_instructions text, p_promo text, p_payment text, p_guest_name text, p_guest_mobile text, p_idempotency text, p_guest_key text)  volatility=v (i=immutable s=stable v=volatile) security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION public.place_order(p_restaurant uuid, p_table integer, p_lines jsonb, p_instructions text, p_promo text, p_payment text, p_guest_name text, p_guest_mobile text, p_idempotency text, p_guest_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      if not found or not v_item.is_available or not v_item.is_listed then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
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

-- ===== helper functions referenced by the above (added in the same capture) =====

-- app.i18n(p_base text, p_translations jsonb, p_field text)  volatility=i security_definer=false parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.i18n(p_base text, p_translations jsonb, p_field text)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object('en', coalesce(p_base, '')) || coalesce((
    select jsonb_object_agg(e.key, e.value ->> p_field)
      from jsonb_each(p_translations) e
     where e.key <> 'en'
       and e.key ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'
       and jsonb_typeof(e.value) = 'object'
       and nullif(btrim(e.value ->> p_field), '') is not null
  ), '{}'::jsonb)
$function$;

-- app.options_with_links(p_restaurant uuid, p_options jsonb)  volatility=s security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.options_with_links(p_restaurant uuid, p_options jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(
    jsonb_set(g, '{choices}', coalesce((
      select jsonb_agg(
        case when c ? 'itemId' then
          c || jsonb_build_object(
            'qty', coalesce(c -> 'qty', '1'::jsonb),
            'name', coalesce(d.names, c -> 'name'),
            'imageUrl', to_jsonb(d.image_url),
            'dietary', to_jsonb(d.dietary),
            'available', coalesce((c ->> 'available')::boolean, false) and coalesce(d.is_available, false))
        else c end
        order by t.ord)
      from jsonb_array_elements(g -> 'choices') with ordinality as t(c, ord)
      left join lateral (
        select app.i18n(m.name, m.translations, 'name') as names, m.image_url, m.dietary, m.is_available
          from public.menu_items m
         where t.c ? 'itemId' and m.id::text = (t.c ->> 'itemId') and m.restaurant_id = p_restaurant
      ) d on true), '[]'::jsonb))
    order by gt.gord), '[]'::jsonb)
  from jsonb_array_elements(coalesce(p_options, '[]'::jsonb)) with ordinality as gt(g, gord)
$function$;

-- app.require_manager(p_restaurant uuid)  volatility=s security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.require_manager(p_restaurant uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not app.is_manager(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
end
$function$;

-- app.require_member(p_restaurant uuid)  volatility=s security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.require_member(p_restaurant uuid)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not app.is_member(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
end
$function$;

-- app.require_module(p_restaurant uuid, p_key text)  volatility=s security_definer=true parallel=u config={"search_path=\"\""}
CREATE OR REPLACE FUNCTION app.require_module(p_restaurant uuid, p_key text)
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not app.module_enabled(p_restaurant, p_key) then raise exception 'module-disabled' using errcode = '42501'; end if;
end
$function$;
