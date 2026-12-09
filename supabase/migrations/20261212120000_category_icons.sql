-- A category can have an icon, shown on the tabs of the new guest menu (docs/menu/guest-v2-spec.md). `icon` is the name of a Material Symbols glyph chosen from a
-- short list in the app (src/lib/menu/category-icons.ts); null means "pick one from the category's name". The database only checks the shape (letters and
-- underscores): which names are real icons is the app's business, and the app never draws a name it does not know.
--
-- `public.guest_menu` is PATCHED, not rewritten: the live definition is read with pg_get_functiondef and one line is added (`'icon', c.icon` after the sort order);
-- the migration fails (and rolls back) if the text it expects is not there, and asserts at its end that the listed filter and the resolved links of the
-- combo migration are still in the function.

alter table public.categories add column if not exists icon text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categories_icon_shape') then
    alter table public.categories add constraint categories_icon_shape check (icon is null or icon ~ '^[a-z][a-z0-9_]{1,39}$');
  end if;
end
$$;

do $$
declare
  v_old text;
  v_new text;
begin
  select pg_get_functiondef('public.guest_menu(uuid)'::regprocedure) into v_old;
  v_new := replace(v_old, $a$'sortOrder', c.sort_order,$a$, $b$'sortOrder', c.sort_order,
    'icon', c.icon,$b$);
  if v_new = v_old then
    raise exception 'guest_menu: the sort order line this migration patches was not found, nothing was changed';
  end if;
  execute v_new;
end
$$;

do $$
declare
  d text;
begin
  select pg_get_functiondef('public.guest_menu(uuid)'::regprocedure) into d;
  if position('''icon'', c.icon' in d) = 0 then raise exception 'guest_menu does not return the category icon'; end if;
  if position('m.is_listed' in d) = 0 then raise exception 'guest_menu lost the listed filter'; end if;
  if position('options_with_links' in d) = 0 then raise exception 'guest_menu lost the resolved links'; end if;
end
$$;
