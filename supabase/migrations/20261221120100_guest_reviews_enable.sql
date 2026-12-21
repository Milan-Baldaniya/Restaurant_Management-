-- Switches guest reviews on: the `reviews` module (Free and Pro) for every restaurant, new ones included.
-- Apply ONLY after the build that knows the `reviews` module is deployed: an older back office crashes on a module key it has no icon for
-- (see the note in 20261221120000_guest_reviews.sql). Idempotent.

-- Same as before with `reviews` (on for both plans) placed after `offers`.
create or replace function app.apply_plan(p_restaurant uuid, p_plan text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  all_keys constant text[] := array['overview', 'orders', 'invoices', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen'];
  free_keys constant text[] := array['menu', 'offers', 'reviews', 'tables', 'activity', 'settings'];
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

-- Existing restaurants: the module goes in just before `tables`, without touching any other module's on/off state or custom order. The modules
-- from `tables` on move up by one only when the slot before `tables` is taken. (A module with no row counts as off: this row turns it on.)
update public.restaurant_modules m set sort_order = m.sort_order + 1
  from public.restaurant_modules t
 where t.restaurant_id = m.restaurant_id and t.module_key = 'tables' and m.sort_order >= t.sort_order
   and exists (select 1 from public.restaurant_modules p where p.restaurant_id = t.restaurant_id and p.module_key <> 'tables' and p.sort_order = t.sort_order - 1)
   and not exists (select 1 from public.restaurant_modules r where r.restaurant_id = m.restaurant_id and r.module_key = 'reviews');

insert into public.restaurant_modules (restaurant_id, module_key, is_enabled, sort_order)
select t.restaurant_id, 'reviews', true, greatest(t.sort_order - 1, 0)
  from public.restaurant_modules t where t.module_key = 'tables'
on conflict (restaurant_id, module_key) do nothing;

insert into public.restaurant_modules (restaurant_id, module_key, is_enabled, sort_order)
select r.id, 'reviews', true, 200 from public.restaurants r
on conflict (restaurant_id, module_key) do nothing;
