-- Combos made of the menu's own dishes (docs/menu/combo-spec.md).
--
-- A combo is an ordinary dish whose option choices can LINK an existing dish of the same restaurant (`choice.itemId`, `choice.qty`) instead of a typed name, so a
-- renamed dish is renamed everywhere, a sold-out dish blocks the combos that need it, and counts go by dish id. A dish can also be kept off the guest menu
-- (`is_listed = false`) and still be a combo part: the solo item that exists only to sit in combos.
--
-- What this file changes (the pre-change definitions are in supabase/backups/fn-snapshots-2026-12-08-before-combos/, which is also the rollback):
--   1. `menu_items.is_listed` (default true).
--   2. `app.menu_options_valid`: a linked choice carries a dish uuid, a count of 1 to 10 (a count means nothing without a link).
--   3. `app.options_with_links(restaurant, options)`: the options with every linked choice resolved to the dish's live names, picture and dietary mark, and
--      `available` = the stored flag AND the dish exists AND is on sale. A dangling link (the dish is gone) is unavailable, never free.
--   4. `links_guard` trigger on `menu_items`: every link is a dish of the SAME restaurant, not the dish itself, not itself a combo (no nesting); a dish that
--      other dishes link to cannot become a combo.
--   5. `app.resolve_options` works on the resolved options and adds `itemId` and `qty` to the order snapshot of a linked choice.
--   6. `public.guest_menu` leaves unlisted dishes out and returns the resolved options.
--   7. `public.place_order` is PATCHED, not rewritten: a line for an unlisted dish is `unavailable`. The live definition is read with pg_get_functiondef and one
--      condition is replaced; the migration fails (and rolls back) if the text it expects is not there, and asserts at its end that the Free-plan refusal
--      (`r.plan <> 'pro'`), the offers-module gate and the new condition are all in the function.
-- Pricing, offers and GST are untouched: a combo's bill is its own price plus the deltas of the chosen choices.

-- ── 1. Column ──────────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.menu_items add column if not exists is_listed boolean not null default true;

-- ── 2. Validator: links on choices ─────────────────────────────────────────────────────────────────────────────────────

create or replace function app.menu_options_valid(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  g jsonb;
  c jsonb;
  v_ids text[] := '{}';
  v_id text;
  v_kind text;
  v_min integer;
  v_max integer;
  v_count integer;
  v_delta numeric;
begin
  if p is null or jsonb_typeof(p) is distinct from 'array' then return false; end if;
  if jsonb_array_length(p) > 8 then return false; end if;
  if octet_length(p::text) >= 16384 then return false; end if;
  for g in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(g) is distinct from 'object' then return false; end if;
    v_id := g ->> 'id';
    if v_id is null or v_id !~ '^[a-z0-9]{4,12}$' or v_id = any (v_ids) then return false; end if;
    v_ids := v_ids || v_id;
    if not app.option_name_valid(g -> 'name') then return false; end if;
    v_kind := g ->> 'kind';
    if v_kind is null or v_kind not in ('single', 'multi') then return false; end if;
    if jsonb_typeof(g -> 'min') is distinct from 'number' or jsonb_typeof(g -> 'max') is distinct from 'number' then return false; end if;
    if (g ->> 'min') !~ '^[0-9]{1,3}$' or (g ->> 'max') !~ '^[0-9]{1,3}$' then return false; end if;
    v_min := (g ->> 'min')::integer;
    v_max := (g ->> 'max')::integer;
    if jsonb_typeof(g -> 'choices') is distinct from 'array' then return false; end if;
    v_count := jsonb_array_length(g -> 'choices');
    if v_count < 1 or v_count > 24 then return false; end if;
    if v_kind = 'single' then
      if v_max <> 1 or v_min > 1 then return false; end if;
    elsif v_min > v_max or v_max > v_count then
      return false;
    end if;
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if jsonb_typeof(c) is distinct from 'object' then return false; end if;
      v_id := c ->> 'id';
      if v_id is null or v_id !~ '^[a-z0-9]{4,12}$' or v_id = any (v_ids) then return false; end if;
      v_ids := v_ids || v_id;
      if not app.option_name_valid(c -> 'name') then return false; end if;
      if jsonb_typeof(c -> 'delta') is distinct from 'number' then return false; end if;
      v_delta := (c ->> 'delta')::numeric;
      if v_delta < 0 or v_delta > 10000 or v_delta <> round(v_delta, 2) then return false; end if;
      if jsonb_typeof(c -> 'available') is distinct from 'boolean' then return false; end if;
      if c ? 'default' and jsonb_typeof(c -> 'default') is distinct from 'boolean' then return false; end if;
      -- A combo part: the link is a dish uuid; the count is 1 to 10 and only exists with a link. (Which dish it is, is the trigger's business.)
      if c ? 'itemId' then
        if jsonb_typeof(c -> 'itemId') is distinct from 'string'
           or (c ->> 'itemId') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
      end if;
      if c ? 'qty' then
        if not (c ? 'itemId') or jsonb_typeof(c -> 'qty') is distinct from 'number' or (c ->> 'qty') !~ '^([1-9]|10)$' then return false; end if;
      end if;
    end loop;
  end loop;
  return true;
exception when others then
  return false;
end
$$;

-- ── 3. Options with their links resolved ───────────────────────────────────────────────────────────────────────────────

create or replace function app.options_with_links(p_restaurant uuid, p_options jsonb)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(
    jsonb_set(g, '{choices}', coalesce((
      select jsonb_agg(
        case when c ? 'itemId' then
          c || jsonb_build_object(
            'qty', coalesce(c -> 'qty', '1'::jsonb),
            'name', coalesce(d.names, c -> 'name'),
            'imageUrl', to_jsonb(d.image_url),
            'dietary', to_jsonb(d.dietary),
            'available', coalesce((c ->> 'available')::boolean, false) and coalesce(d.is_available, false))
        else c end
        order by t.ord)
      from jsonb_array_elements(g -> 'choices') with ordinality as t(c, ord)
      left join lateral (
        select app.i18n(m.name, m.translations, 'name') as names, m.image_url, m.dietary, m.is_available
          from public.menu_items m
         where t.c ? 'itemId' and m.id::text = (t.c ->> 'itemId') and m.restaurant_id = p_restaurant
      ) d on true), '[]'::jsonb))
    order by gt.gord), '[]'::jsonb)
  from jsonb_array_elements(coalesce(p_options, '[]'::jsonb)) with ordinality as gt(g, gord)
$$;

revoke all on function app.options_with_links(uuid, jsonb) from public;

-- ── 4. The links of a dish are checked when it is written ──────────────────────────────────────────────────────────────

create or replace function app.menu_items_links_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_id text;
  v_linked public.menu_items%rowtype;
begin
  if not exists (
    select 1 from jsonb_array_elements(new.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId'
  ) then
    return new;
  end if;

  -- A dish that other dishes link to cannot itself become a combo (no nesting, in either direction).
  if tg_op = 'UPDATE' and exists (
    select 1 from public.menu_items o
     where o.restaurant_id = new.restaurant_id and o.id <> new.id
       and jsonb_path_exists(o.options, '$[*].choices[*] ? (@.itemId == $id)', jsonb_build_object('id', new.id::text))
  ) then
    raise exception 'menu-link-used: this dish is part of another combo, so it cannot be a combo itself' using errcode = '23514';
  end if;

  for v_id in
    select distinct c ->> 'itemId' from jsonb_array_elements(new.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId'
  loop
    if v_id = new.id::text then
      raise exception 'menu-link-self: a combo cannot contain itself' using errcode = '23514';
    end if;
    select * into v_linked from public.menu_items where id::text = v_id and restaurant_id = new.restaurant_id;
    if not found then
      raise exception 'menu-link-missing: a dish in this combo is not on this menu' using errcode = '23514';
    end if;
    if exists (select 1 from jsonb_array_elements(v_linked.options) as g, jsonb_array_elements(g -> 'choices') as c where c ? 'itemId') then
      raise exception 'menu-link-nested: a combo cannot contain another combo' using errcode = '23514';
    end if;
  end loop;
  return new;
end
$$;

revoke all on function app.menu_items_links_guard() from public;

drop trigger if exists links_guard on public.menu_items;
create trigger links_guard before insert or update of options on public.menu_items
  for each row execute function app.menu_items_links_guard();

-- ── 5. Choosing and pricing the options of one dish, with links ────────────────────────────────────────────────────────
-- As before (docs/menu/offer-rules-spec.md Part 1), on the RESOLVED options: a chosen linked choice whose dish is sold out or gone is `unavailable`.
-- The snapshot of a linked choice also carries `itemId` and `qty`, with the dish's names as they are at order time.

create or replace function app.resolve_options(p_item public.menu_items, p_choices text[])
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_opts jsonb := app.options_with_links(p_item.restaurant_id, p_item.options);
  g jsonb;
  c jsonb;
  v_chosen text[] := coalesce(p_choices, '{}'::text[]);
  v_known text[] := '{}';
  v_n integer;
  v_unit numeric := p_item.price;
  v_options jsonb := '[]'::jsonb;
begin
  if not p_item.is_available then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;

  for g in select * from jsonb_array_elements(v_opts) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      v_known := v_known || (c ->> 'id');
    end loop;
  end loop;

  if exists (select 1 from unnest(v_chosen) as x where not (x = any (v_known))) then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;

  for g in select * from jsonb_array_elements(v_opts) loop
    select count(*) into v_n from jsonb_array_elements(g -> 'choices') as k where (k ->> 'id') = any (v_chosen);
    if v_n > (g ->> 'max')::integer then return jsonb_build_object('ok', false, 'reason', 'rejected'); end if;
  end loop;

  for g in select * from jsonb_array_elements(v_opts) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if (c ->> 'id') = any (v_chosen) and not (c ->> 'available')::boolean then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
    end loop;
  end loop;

  for g in select * from jsonb_array_elements(v_opts) loop
    select count(*) into v_n from jsonb_array_elements(g -> 'choices') as k where (k ->> 'id') = any (v_chosen);
    if v_n < (g ->> 'min')::integer then return jsonb_build_object('ok', false, 'reason', 'unavailable'); end if;
  end loop;

  for g in select * from jsonb_array_elements(v_opts) loop
    for c in select * from jsonb_array_elements(g -> 'choices') loop
      if (c ->> 'id') = any (v_chosen) then
        v_unit := v_unit + (c ->> 'delta')::numeric;
        v_options := v_options || jsonb_build_array(
          jsonb_build_object('groupId', g ->> 'id', 'groupName', g -> 'name', 'choiceId', c ->> 'id', 'choiceName', c -> 'name', 'delta', (c ->> 'delta')::numeric)
          || case when c ? 'itemId' then jsonb_build_object('itemId', c -> 'itemId', 'qty', coalesce(c -> 'qty', '1'::jsonb)) else '{}'::jsonb end);
      end if;
    end loop;
  end loop;

  return jsonb_build_object('ok', true, 'unit', round(v_unit, 2), 'options', v_options);
end
$$;

revoke all on function app.resolve_options(public.menu_items, text[]) from public;

-- ── 6. The guest menu: unlisted dishes are left out, links come resolved ───────────────────────────────────────────────

create or replace function public.guest_menu(p_restaurant uuid)
returns jsonb language sql stable security definer set search_path = '' as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', app.i18n(c.name, c.translations, 'name'),
    'sortOrder', c.sort_order,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'categoryId', m.category_id,
        'name', app.i18n(m.name, m.translations, 'name'),
        'description', app.i18n(m.description, m.translations, 'description'),
        'price', m.price,
        'imageUrl', m.image_url,
        'dietary', m.dietary,
        'isAvailable', m.is_available,
        'isPopular', m.is_popular,
        'spiceLevel', m.spice_level,
        'prepMinutes', m.prep_minutes,
        'options', app.options_with_links(m.restaurant_id, m.options),
        'badges', to_jsonb(m.badges)
      ) order by m.sort_order, m.created_at, m.id)
      from public.menu_items m where m.category_id = c.id and m.is_listed), '[]'::jsonb)
  ) order by c.sort_order, c.created_at, c.id), '[]'::jsonb)
  from public.categories c
  join public.restaurants r on r.id = c.restaurant_id and r.is_active
  where c.restaurant_id = p_restaurant
$function$;

-- ── 7. place_order: one condition added to the live definition ─────────────────────────────────────────────────────────

do $$
declare
  v_old text;
  v_new text;
begin
  select pg_get_functiondef('public.place_order(uuid,integer,jsonb,text,text,text,text,text,text,text)'::regprocedure) into v_old;
  v_new := replace(v_old, 'if not found or not v_item.is_available then', 'if not found or not v_item.is_available or not v_item.is_listed then');
  if v_new = v_old then
    raise exception 'place_order: the dish check this migration patches was not found, nothing was changed';
  end if;
  execute v_new;
end
$$;

-- ── The migration asserts what it relies on, and rolls back if anything is missing ─────────────────────────────────────

do $$
declare
  d text;
begin
  select pg_get_functiondef('public.place_order(uuid,integer,jsonb,text,text,text,text,text,text,text)'::regprocedure) into d;
  if position('r.plan <> ''pro''' in d) = 0 then raise exception 'place_order lost the Free-plan refusal'; end if;
  if position('app.module_enabled(r.id, ''offers'')' in d) = 0 then raise exception 'place_order lost the offers-module gate'; end if;
  if position('not v_item.is_listed' in d) = 0 then raise exception 'place_order does not refuse unlisted dishes'; end if;
  if position('app.resolve_options' in d) = 0 then raise exception 'place_order no longer resolves options'; end if;

  select pg_get_functiondef('app.resolve_options(public.menu_items,text[])'::regprocedure) into d;
  if position('options_with_links' in d) = 0 then raise exception 'resolve_options does not resolve links'; end if;

  select pg_get_functiondef('public.guest_menu(uuid)'::regprocedure) into d;
  if position('options_with_links' in d) = 0 or position('m.is_listed' in d) = 0 then raise exception 'guest_menu is missing links or the listed filter'; end if;

  if not exists (select 1 from pg_trigger where tgname = 'links_guard' and tgrelid = 'public.menu_items'::regclass and not tgisinternal) then
    raise exception 'the links_guard trigger is missing';
  end if;
  if not app.menu_options_valid('[]'::jsonb) then raise exception 'the options validator rejects an empty list'; end if;
end
$$;
