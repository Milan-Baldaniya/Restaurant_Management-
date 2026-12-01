-- 5/5  Kitchen actions that must be atomic or must not be forgeable from a browser.
--   * Ticking a prep-checklist item flips one element of an array; two screens ticking at once must not overwrite each other.
--   * Acknowledging a waiter call records WHO and WHEN on the server, never as a value the client chooses.

create or replace function public.kitchen_toggle_checked(p_order uuid, p_line uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.orders where id = p_order;
  if v_restaurant is null or not app.is_member(v_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
  if not exists (select 1 from public.order_items where id = p_line and order_id = p_order) then raise exception 'not-found'; end if;

  update public.orders
     set prep_checked = case when p_line = any (prep_checked) then array_remove(prep_checked, p_line) else array_append(prep_checked, p_line) end
   where id = p_order;
  return app.order_json(p_order);
end
$$;

create or replace function public.kitchen_ack_waiter(p_call uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.waiter_calls where id = p_call;
  if v_restaurant is null or not app.is_member(v_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.waiter_calls set acknowledged_at = now(), acknowledged_by = auth.uid() where id = p_call and acknowledged_at is null;
end
$$;

revoke all on function public.kitchen_toggle_checked(uuid, uuid), public.kitchen_ack_waiter(uuid) from public;
grant execute on function public.kitchen_toggle_checked(uuid, uuid), public.kitchen_ack_waiter(uuid) to authenticated, service_role;

-- With the functions in place, no browser may write a waiter call directly.
revoke update on public.waiter_calls from authenticated;
drop policy if exists waiter_calls_update on public.waiter_calls;
