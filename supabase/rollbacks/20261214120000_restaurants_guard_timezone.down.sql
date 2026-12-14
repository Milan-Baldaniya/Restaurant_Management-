-- Rollback for supabase/migrations/20261214120000_restaurants_guard_timezone.sql: restores the original body (the timezone is looked up in
-- pg_timezone_names on every update). Never applied automatically; run with: node scripts/apply-migration.mjs <this file>
create or replace function app.restaurants_guard()
returns trigger language plpgsql set search_path = '' as $$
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
$$;
