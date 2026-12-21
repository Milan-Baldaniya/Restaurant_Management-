-- Rollback for supabase/migrations/20261221120000_guest_reviews.sql: the reviews table and its two guest functions go away (every stored review is
-- DELETED), the Google link column and the `reviews` module are removed, apply_plan and guest_entry return to their previous bodies.
-- Never applied automatically; run with: node scripts/apply-migration.mjs <this file>
-- Deploy the code that no longer reads `reviews` / `googleReviewUrl` first (the guest menu tolerates their absence).
drop function if exists public.guest_submit_review(uuid, integer, text, integer, text, text, uuid);
drop function if exists public.guest_review_opened_google(uuid, text);
drop table if exists public.guest_reviews;
drop function if exists app.guest_reviews_guard();

delete from public.restaurant_modules where module_key = 'reviews';
alter table public.restaurant_modules drop constraint restaurant_modules_module_key_check;
alter table public.restaurant_modules add constraint restaurant_modules_module_key_check
  check (module_key in ('overview', 'orders', 'invoices', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen'));

create or replace function app.apply_plan(p_restaurant uuid, p_plan text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  all_keys constant text[] := array['overview', 'orders', 'invoices', 'menu', 'offers', 'tables', 'staff', 'activity', 'settings', 'kitchen'];
  free_keys constant text[] := array['menu', 'offers', 'tables', 'activity', 'settings'];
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

do $$
declare
  def text;
  patched text;
begin
  def := pg_get_functiondef('public.guest_entry(text, integer, text)'::regprocedure);
  patched := replace(def, '''features'', jsonb_build_object(''ordering'', r.plan = ''pro'', ''reviews'', app.module_enabled(r.id, ''reviews'')), ''googleReviewUrl'', r.google_review_url',
                     '''features'', jsonb_build_object(''ordering'', r.plan = ''pro'')');
  if patched = def then raise exception 'could not unpatch guest_entry'; end if;
  execute patched;
end
$$;

alter table public.restaurants drop constraint if exists restaurants_google_review_url_check;
alter table public.restaurants drop column if exists google_review_url;
