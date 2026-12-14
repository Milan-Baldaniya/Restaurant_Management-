-- Rollback for supabase/migrations/20261214130000_kitchen_incremental.sql: the one-argument kitchen_snapshot comes back exactly as it was
-- (member check, kitchen module check, 200 closed orders) and the three new signatures go away. A screen built with the incremental flag ON
-- stops working after this (it asks for kitchen_orders / kitchen_history): switch the flag off first. Never applied automatically;
-- run with: node scripts/apply-migration.mjs <this file>
create or replace function public.kitchen_snapshot(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
$$;

revoke all on function public.kitchen_snapshot(uuid) from public, anon;
grant execute on function public.kitchen_snapshot(uuid) to authenticated, service_role;

drop function if exists public.kitchen_snapshot(uuid, integer);
drop function if exists public.kitchen_orders(uuid, uuid[]);
drop function if exists public.kitchen_history(uuid, integer);
