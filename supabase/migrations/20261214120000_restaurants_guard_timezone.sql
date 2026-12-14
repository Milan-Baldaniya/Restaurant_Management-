-- Speed (docs/perf/PROGRESS.md D3a). app.restaurants_guard() looked the restaurant's timezone up in pg_catalog.pg_timezone_names on EVERY
-- update of a restaurants row. That view reads the whole tz database each time: measured 56 ms warm and about 540 ms cold per save of the
-- settings page, a plan change or an operator action. The rule is unchanged (a restaurant's timezone must be a real zone, the slug never
-- changes, updated_at is stamped by the server) but the lookup now runs only when the timezone is actually being changed, which is the only
-- time it can become invalid. Idempotent (create or replace); the previous body is in supabase/rollbacks/20261214120000_restaurants_guard_timezone.down.sql.
create or replace function app.restaurants_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- The slug is printed on QR codes and shared as a link, so it never changes after creation.
  if new.slug is distinct from old.slug then
    raise exception 'slug-locked' using errcode = '23514';
  end if;
  if new.timezone is distinct from old.timezone
     and not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.timezone) then
    raise exception 'timezone-invalid' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end
$$;
