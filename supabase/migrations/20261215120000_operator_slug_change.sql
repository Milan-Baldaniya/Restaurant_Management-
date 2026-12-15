-- Allow the platform operator to intentionally rename a restaurant's public slug.
-- Normal updates remain locked because a slug is the address printed on QR codes.
create or replace function app.restaurants_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.slug is distinct from old.slug
     and coalesce(pg_catalog.current_setting('app.allow_slug_change', true), '') <> '1' then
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

create or replace function public.operator_change_restaurant_slug(p_restaurant uuid, p_slug text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_slug text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_slug, '')));
  v_id uuid;
begin
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or pg_catalog.char_length(v_slug) < 3
     or pg_catalog.char_length(v_slug) > 40
     or v_slug = any (array['demo', 'admin', 'kitchen', 'api', 'auth']) then
    raise exception 'slug-invalid';
  end if;
  if exists (select 1 from public.restaurants where slug = v_slug and id <> p_restaurant) then
    raise exception 'slug-taken';
  end if;

  perform pg_catalog.set_config('app.allow_slug_change', '1', true);
  update public.restaurants
  set slug = v_slug
  where id = p_restaurant
  returning id into v_id;
  if v_id is null then raise exception 'restaurant-not-found'; end if;

  return pg_catalog.jsonb_build_object('id', v_id, 'slug', v_slug);
end
$$;

revoke all on function public.operator_change_restaurant_slug(uuid, text) from public, anon, authenticated;
grant execute on function public.operator_change_restaurant_slug(uuid, text) to service_role;
