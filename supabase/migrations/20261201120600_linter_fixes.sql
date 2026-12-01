-- 7/7  Fixes for what Supabase's own database linter reported (an independent check of migrations 1-6).
--
--   * Four foreign keys had no index that STARTS with their columns in their order, so deleting a category or a table (or an auth
--     user) would scan the whole child table. They get matching indexes.
--   * categories, menu_items, offers and tables each had a "for all" write policy next to their select policy, so every read
--     evaluated two policies per row. Writes are split into insert / update / delete policies so a read evaluates exactly one.
-- Behaviour is unchanged: the same people may do the same things (tests/db/tenancy.test.mjs proves it).

create index if not exists menu_items_category_idx on public.menu_items (category_id, restaurant_id);

drop index if exists public.orders_table_idx;
create index if not exists orders_table_fk_idx on public.orders (table_id, restaurant_id);

create index if not exists restaurant_users_invited_by_idx on public.restaurant_users (invited_by);
create index if not exists waiter_calls_acknowledged_by_idx on public.waiter_calls (acknowledged_by);

do $$
declare
  t text;
begin
  foreach t in array array['categories', 'menu_items', 'offers', 'tables'] loop
    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (app.is_manager(restaurant_id))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (app.is_manager(restaurant_id)) with check (app.is_manager(restaurant_id))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (app.is_manager(restaurant_id))', t || '_delete', t);
  end loop;
end
$$;
