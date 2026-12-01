-- 8/8  Order search that stays fast as a restaurant grows.
--
-- Measured with 100,000 orders and 300,000 lines: searching by order number, guest or dish took 550-630 ms, because the single
-- "a OR b OR exists(...)" condition could use no index and read every order. Fixed in two steps:
--   * trigram indexes, so `ilike '%text%'` on a guest name, a mobile number or a dish name is an index lookup;
--   * the search is written as three separate lookups combined, each of which can use its own index, and an order number is looked up
--     as a number (the unique index) instead of being compared as text.
-- Results are identical; only the way they are found changed (tests/db/tenancy.test.mjs, "order search filters and pages").

create extension if not exists pg_trgm with schema extensions;

create index if not exists orders_customer_name_trgm_idx on public.orders using gin (customer_name extensions.gin_trgm_ops);
create index if not exists orders_customer_mobile_trgm_idx on public.orders using gin (customer_mobile extensions.gin_trgm_ops);
create index if not exists order_items_name_trgm_idx on public.order_items using gin (name extensions.gin_trgm_ops);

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
  v_number integer;
  v_before_at timestamptz := nullif(p_filters -> 'before' ->> 'createdAt', '')::timestamptz;
  v_before_id uuid := nullif(p_filters -> 'before' ->> 'id', '')::uuid;
begin
  perform app.require_manager(p_restaurant);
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
$$;
