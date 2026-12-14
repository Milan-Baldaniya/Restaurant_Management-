-- Speed program K1: the kitchen screen stops re-reading every order on every change.
--
--   * kitchen_snapshot(p_restaurant, p_history default 200): the same board as before, but the screen may ask for NO closed orders
--     (p_history = 0). Closed orders are only used by the History view, and they were most of the ~200 KB sent on every refresh.
--     The old one-argument signature is dropped in this same migration, so PostgREST sees one function and a call that passes only
--     p_restaurant still works (the default fills p_history) and returns the same shape.
--   * kitchen_orders(p_restaurant, p_ids): the same per-order JSON as the snapshot's `active` entries, for up to 50 ids of THIS restaurant.
--     The screen asks for one order when Realtime tells it an order arrived or changed in a way the event does not carry (its dishes).
--   * kitchen_history(p_restaurant, p_limit default 200): the closed orders (newest first), fetched when the History view opens.
--
-- Security is exactly the snapshot's: SECURITY DEFINER with an empty search_path, the caller must be a member of the restaurant and the
-- kitchen module must be on, execute is granted to signed-in staff and the server key only (never anon, never public). A restaurant's ids
-- are matched against that restaurant only, so another restaurant's order ids return nothing.
-- Idempotent. Rollback: supabase/rollbacks/20261214130000_kitchen_incremental.down.sql. Test: tests/db/kitchen-incremental.test.mjs.

create or replace function public.kitchen_snapshot(p_restaurant uuid, p_history integer default 200)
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
               order by created_at desc limit least(greatest(coalesce(p_history, 200), 0), 200)) h), '[]'::jsonb),
    'waiterCalls', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'tableNumber', w.table_number, 'createdAt', w.created_at, 'acknowledgedAt', w.acknowledged_at) order by w.created_at)
        from public.waiter_calls w where w.restaurant_id = p_restaurant and w.acknowledged_at is null), '[]'::jsonb)
  );
end
$$;

-- One signature only: with both, PostgREST could not tell `kitchen_snapshot(p_restaurant := x)` apart.
drop function if exists public.kitchen_snapshot(uuid);

create or replace function public.kitchen_orders(p_restaurant uuid, p_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_member(p_restaurant);
  perform app.require_module(p_restaurant, 'kitchen');
  -- At most 50 ids (the array is cut, not refused), only this restaurant's orders, oldest first like the board.
  return coalesce((
    select jsonb_agg(app.order_json(o.id) order by o.created_at, o.id)
      from public.orders o
     where o.restaurant_id = p_restaurant and o.id = any (p_ids[1:50])), '[]'::jsonb);
end
$$;

create or replace function public.kitchen_history(p_restaurant uuid, p_limit integer default 200)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_member(p_restaurant);
  perform app.require_module(p_restaurant, 'kitchen');
  return coalesce((
    select jsonb_agg(app.order_json(h.id) order by h.created_at desc, h.id desc)
      from (select id, created_at from public.orders where restaurant_id = p_restaurant and status in ('completed', 'cancelled')
             order by created_at desc, id desc limit least(greatest(coalesce(p_limit, 200), 0), 200)) h), '[]'::jsonb);
end
$$;

revoke all on function public.kitchen_snapshot(uuid, integer), public.kitchen_orders(uuid, uuid[]), public.kitchen_history(uuid, integer) from public, anon;
grant execute on function public.kitchen_snapshot(uuid, integer), public.kitchen_orders(uuid, uuid[]), public.kitchen_history(uuid, integer) to authenticated, service_role;
