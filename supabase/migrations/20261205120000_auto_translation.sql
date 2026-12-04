-- Automatic translation: an owner writes a dish, category or offer ONCE, in any language they like; the other languages are filled in
-- the background and stored here, so a guest's phone only ever reads finished text.
--
-- How the pieces fit
--   * `translations` (jsonb on categories, menu_items, offers) is unchanged and still what guests read. The English text stays in the
--     base column (`name`, `description`, `title`); every other language lives under its own key: {"hi": {"name": "..."}, "mr": {...}}.
--     Any language code works. Nothing here names a language, except 'en', which is always on and is the base column.
--   * `content_translations` has one row per (item, field, language) that says WHO wrote that text: the owner ('manual', never
--     overwritten) or the machine ('auto'), and which source text an auto translation was made from (a hash), so only changed fields
--     are translated again.
--   * A trigger on the three content tables keeps that table honest on every save: it notices what the owner typed or edited, picks the
--     source language, queues the gaps, and HIDES an auto translation whose source just changed (a stale allergen word is worse than
--     a missing one: guests then read the source text).
--   * operator_translation_* functions (service role only) are what the background worker calls: claim a batch, apply a result
--     (refused when the source changed meanwhile or the owner has since written that language), or report a failure.
--
-- Typing in another language: if the English field is empty and, say, Gujarati is filled, the trigger copies the Gujarati text into the
-- English column as a placeholder (the column cannot be empty), marks English as pending, and the worker later replaces it with real
-- English. Until then the placeholder is simply shown, never a blank.

-- ── 1. Any language, not a fixed three ───────────────────────────────────────────────────────────────────────────────────
alter table public.restaurants drop constraint if exists restaurants_locales;
alter table public.restaurants add constraint restaurants_locales check (
  'en' = any (enabled_locales)
  and default_locale = any (enabled_locales)
  and cardinality(enabled_locales) between 1 and 12
  and array_to_string(enabled_locales, ',') ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?(,[a-z]{2,3}(-[A-Za-z0-9]{2,8})?)*$'
);

-- Every translated language a restaurant stored, not just hi and gu.
create or replace function app.i18n(p_base text, p_translations jsonb, p_field text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('en', coalesce(p_base, '')) || coalesce((
    select jsonb_object_agg(e.key, e.value ->> p_field)
      from jsonb_each(p_translations) e
     where e.key <> 'en'
       and e.key ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'
       and jsonb_typeof(e.value) = 'object'
       and nullif(btrim(e.value ->> p_field), '') is not null
  ), '{}'::jsonb)
$$;

-- ── 2. Who wrote what ───────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.content_translations (
  entity        text    not null check (entity in ('category', 'menu_item', 'offer')),
  entity_id     uuid    not null,
  field         text    not null check (field in ('name', 'description', 'title')),
  locale        text    not null check (locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'),
  restaurant_id uuid    not null references public.restaurants (id) on delete cascade,
  -- 'manual': the owner wrote or edited it; it is never overwritten. 'auto': the machine wrote it (or will).
  origin        text    not null default 'auto' check (origin in ('auto', 'manual')),
  -- pending: waiting; working: a worker holds it; done; failed: gave up (the owner can retry); skipped: no engine handles this language.
  status        text    not null default 'pending' check (status in ('pending', 'working', 'done', 'failed', 'skipped')),
  -- The language and fingerprint of the source text an auto translation is made from. Null for manual rows.
  source_locale text    check (source_locale is null or source_locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'),
  source_hash   text,
  attempts      integer not null default 0,
  last_error    text,
  not_before    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (entity, entity_id, field, locale)
);
create index if not exists content_translations_queue_idx on public.content_translations (status, not_before) where origin = 'auto';
create index if not exists content_translations_restaurant_idx on public.content_translations (restaurant_id);

-- What each restaurant has used today, so one restaurant cannot use up the free allowance of everybody.
create table if not exists public.translation_usage (
  restaurant_id uuid    not null references public.restaurants (id) on delete cascade,
  day           date    not null,
  chars         integer not null default 0,
  primary key (restaurant_id, day)
);

alter table public.content_translations enable row level security;
alter table public.translation_usage enable row level security;
revoke all on public.content_translations, public.translation_usage from anon, authenticated;
grant select on public.content_translations to authenticated;
grant all on public.content_translations, public.translation_usage to service_role;
drop policy if exists content_translations_select on public.content_translations;
create policy content_translations_select on public.content_translations for select to authenticated using (app.is_manager(restaurant_id));

-- ── 3. Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function app.tr_hash(p_locale text, p_text text)
returns text language sql immutable set search_path = '' as $$
  select md5(coalesce(p_locale, '') || ':' || coalesce(p_text, ''))
$$;

-- `p` without the text of one field in one language (and without the language when nothing else is left in it).
create or replace function app.tr_strip(p jsonb, p_locale text, p_field text)
returns jsonb language sql immutable set search_path = '' as $$
  select case
    when coalesce(jsonb_typeof(p -> p_locale), '') <> 'object' then p
    when (p -> p_locale) - p_field = '{}'::jsonb then p - p_locale
    else jsonb_set(p, array[p_locale], (p -> p_locale) - p_field)
  end
$$;

-- The text a translation is made from: the base column for English, else the stored text of that language.
create or replace function app.tr_source_text(p_entity text, p_id uuid, p_field text, p_locale text)
returns text language sql stable security definer set search_path = '' as $$
  select nullif(btrim(case when p_locale = 'en' then j.base ->> p_field else j.tr -> p_locale ->> p_field end), '')
    from (
      select to_jsonb(m) as base, m.translations as tr from public.menu_items m where p_entity = 'menu_item' and m.id = p_id
      union all
      select to_jsonb(c), c.translations from public.categories c where p_entity = 'category' and c.id = p_id
      union all
      select to_jsonb(o), o.translations from public.offers o where p_entity = 'offer' and o.id = p_id
    ) j
$$;

-- Characters one restaurant may have translated per day (the engine's free allowance is shared by everybody).
create or replace function app.translation_daily_cap()
returns integer language sql immutable set search_path = '' as $$ select 100000 $$;

-- ── 4. The trigger: runs on every save of a dish, category or offer ─────────────────────────────────────────────────────
create or replace function app.queue_translations()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_entity   text   := case tg_table_name when 'menu_items' then 'menu_item' when 'categories' then 'category' else 'offer' end;
  v_fields   text[] := case tg_table_name when 'menu_items' then array['name', 'description'] when 'categories' then array['name'] else array['title', 'description'] end;
  v_enabled  text[];
  v_tr       jsonb  := coalesce(new.translations, '{}'::jsonb);
  v_tr_old   jsonb  := case when tg_op = 'UPDATE' then coalesce(old.translations, '{}'::jsonb) else '{}'::jsonb end;
  v_base     jsonb  := to_jsonb(new);
  v_base_old jsonb  := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_patch    jsonb  := '{}'::jsonb;
  v_locs     text[];
  v_targets  text[];
  v_manual   text[];
  v_changed  text[];
  v_pivot    text;
  v_prev     text;
  v_src      text;
  v_hash     text;
  f          text;
  loc        text;
  cur        text;
  prev       text;
  st         public.content_translations;
begin
  -- The worker's own write: the text it stores is not "the owner typed something".
  if coalesce(current_setting('app.translating', true), '') = '1' then return new; end if;

  select r.enabled_locales into v_enabled from public.restaurants r where r.id = new.restaurant_id;
  v_enabled := coalesce(v_enabled, array['en']);

  foreach f in array v_fields loop
    v_manual := '{}'; v_changed := '{}';
    v_locs := array(
      select distinct x from unnest(array['en'] || v_enabled || array(select jsonb_object_keys(v_tr)) || array(select jsonb_object_keys(v_tr_old))) x
       where x ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' order by x
    );

    -- Pass 1: what did the owner write or change in each language?
    foreach loc in array v_locs loop
      cur  := nullif(btrim(case when loc = 'en' then v_base ->> f else v_tr -> loc ->> f end), '');
      prev := nullif(btrim(case when loc = 'en' then v_base_old ->> f else v_tr_old -> loc ->> f end), '');
      select * into st from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;

      if cur is not null and (tg_op = 'INSERT' or cur is distinct from prev) then
        insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status)
        values (v_entity, new.id, f, loc, new.restaurant_id, 'manual', 'done')
        on conflict (entity, entity_id, field, locale) do update
          set origin = 'manual', status = 'done', source_locale = null, source_hash = null, attempts = 0, last_error = null, updated_at = now();
        v_manual := v_manual || loc;
        v_changed := v_changed || loc;
      elsif cur is null and prev is not null then
        -- The owner emptied it: it becomes a gap the machine fills again ("revert to automatic").
        delete from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;
      elsif cur is not null then
        if st.entity is null then
          -- Text from before automatic translation existed: someone typed it, so it is protected.
          insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status)
          values (v_entity, new.id, f, loc, new.restaurant_id, 'manual', 'done')
          on conflict (entity, entity_id, field, locale) do nothing;
          v_manual := v_manual || loc;
        elsif st.origin = 'manual' then
          v_manual := v_manual || loc;
        end if;
      end if;
    end loop;

    -- Pass 2: which language do the others come from? English when the owner wrote it; else the language the owner wrote in, keeping the
    -- earlier choice when it is still valid so an edit to one translation does not change where the rest come from.
    v_pivot := null;
    if 'en' = any (v_manual) then
      v_pivot := 'en';
    elsif cardinality(v_manual) > 0 then
      select ct.source_locale into v_prev from public.content_translations ct
       where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.origin = 'auto' and ct.source_locale is not null
       order by ct.updated_at desc limit 1;
      if v_prev = any (v_manual) then v_pivot := v_prev;
      elsif cardinality(v_changed) > 0 then v_pivot := v_changed[1];
      else
        select ct.locale into v_pivot from public.content_translations ct
         where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.origin = 'manual' and ct.locale = any (v_manual)
         order by ct.updated_at desc, ct.locale limit 1;
        v_pivot := coalesce(v_pivot, v_manual[1]);
      end if;
    end if;

    if v_pivot is null then
      -- Nothing is written in any language for this field any more: the machine text and its queue go too.
      delete from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f;
      foreach loc in array v_locs loop
        if loc <> 'en' then v_tr := app.tr_strip(v_tr, loc, f); end if;
      end loop;
      if f = 'description' then
        v_patch := v_patch || jsonb_build_object(f, case when tg_table_name = 'offers' then '' else null end);
      end if;
    else
      v_src := nullif(btrim(case when v_pivot = 'en' then v_base ->> f else v_tr -> v_pivot ->> f end), '');
      v_hash := app.tr_hash(v_pivot, v_src);
      v_targets := array(select distinct x from unnest(array['en'] || v_enabled) x where x ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$');

      -- Pass 3: every language that is not the owner's own text is a target. Fresh ones stay; stale or missing ones are queued.
      foreach loc in array v_targets loop
        continue when loc = v_pivot or loc = any (v_manual);
        select * into st from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;
        cur := nullif(btrim(case when loc = 'en' then v_base ->> f else v_tr -> loc ->> f end), '');

        continue when st.entity is not null and st.origin = 'auto' and st.source_hash = v_hash
          and (st.status in ('pending', 'working', 'skipped') or (st.status = 'done' and cur is not null));

        insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status, source_locale, source_hash, attempts, last_error, not_before)
        values (v_entity, new.id, f, loc, new.restaurant_id, 'auto', 'pending', v_pivot, v_hash, 0, null, now())
        on conflict (entity, entity_id, field, locale) do update
          set origin = 'auto', status = 'pending', source_locale = v_pivot, source_hash = v_hash, attempts = 0, last_error = null, not_before = now(), updated_at = now();

        -- Until the new text exists, guests read the source text instead of an out-of-date translation.
        if loc = 'en' then v_patch := v_patch || jsonb_build_object(f, v_src);
        else v_tr := app.tr_strip(v_tr, loc, f);
        end if;
      end loop;
    end if;
  end loop;

  new.translations := v_tr;
  if v_patch <> '{}'::jsonb then new := jsonb_populate_record(new, v_patch); end if;
  return new;
end
$$;

revoke all on function app.queue_translations() from public;

drop trigger if exists queue_translations on public.menu_items;
drop trigger if exists queue_translations on public.categories;
drop trigger if exists queue_translations on public.offers;
create trigger queue_translations before insert or update of name, description, translations on public.menu_items for each row execute function app.queue_translations();
create trigger queue_translations before insert or update of name, translations on public.categories for each row execute function app.queue_translations();
create trigger queue_translations before insert or update of title, description, translations on public.offers for each row execute function app.queue_translations();

-- A deleted dish takes its queue rows with it.
create or replace function app.drop_translations()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.content_translations ct
   where ct.entity = case tg_table_name when 'menu_items' then 'menu_item' when 'categories' then 'category' else 'offer' end and ct.entity_id = old.id;
  return old;
end
$$;
revoke all on function app.drop_translations() from public;
drop trigger if exists drop_translations on public.menu_items;
drop trigger if exists drop_translations on public.categories;
drop trigger if exists drop_translations on public.offers;
create trigger drop_translations after delete on public.menu_items for each row execute function app.drop_translations();
create trigger drop_translations after delete on public.categories for each row execute function app.drop_translations();
create trigger drop_translations after delete on public.offers for each row execute function app.drop_translations();

-- The worker's writes are not the owner's: they stay out of the activity feed.
create or replace function app.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  rid uuid := case when tg_table_name = 'restaurants' then (rec ->> 'id')::uuid else (rec ->> 'restaurant_id')::uuid end;
  label text := coalesce(
    nullif(rec ->> 'name', ''),
    nullif(rec ->> 'code', ''),
    nullif(rec ->> 'display_name', ''),
    nullif(rec ->> 'email', ''),
    nullif(rec ->> 'mobile', ''),
    case when tg_table_name = 'tables' then 'Table ' || (rec ->> 'table_number') end
  );
  diff jsonb;
begin
  if coalesce(current_setting('app.translating', true), '') = '1' then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)), '{}'::jsonb) into diff
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value and n.key not in ('updated_at', 'qr_token');
    if diff = '{}'::jsonb then return new; end if;
  else
    diff := rec - 'qr_token';
  end if;

  insert into public.audit_log (restaurant_id, actor_id, actor_email, action, entity, entity_id, changes)
  values (rid, auth.uid(), auth.jwt() ->> 'email', lower(tg_op), tg_table_name, rec ->> 'id', diff || jsonb_build_object('_label', label));
  return coalesce(new, old);
end
$$;
revoke all on function app.audit_row() from public;

-- ── 5. Text that existed before this feature is the owner's: protect it ─────────────────────────────────────────────────
insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status)
select 'menu_item', m.id, f.field, 'en', m.restaurant_id, 'manual', 'done'
  from public.menu_items m cross join (values ('name'), ('description')) f(field)
 where nullif(btrim(to_jsonb(m) ->> f.field), '') is not null
union all
select 'menu_item', m.id, f.field, k.key, m.restaurant_id, 'manual', 'done'
  from public.menu_items m cross join (values ('name'), ('description')) f(field), jsonb_each(m.translations) k
 where k.key <> 'en' and k.key ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' and jsonb_typeof(k.value) = 'object' and nullif(btrim(k.value ->> f.field), '') is not null
union all
select 'category', c.id, 'name', 'en', c.restaurant_id, 'manual', 'done' from public.categories c where nullif(btrim(c.name), '') is not null
union all
select 'category', c.id, 'name', k.key, c.restaurant_id, 'manual', 'done'
  from public.categories c, jsonb_each(c.translations) k
 where k.key <> 'en' and k.key ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' and jsonb_typeof(k.value) = 'object' and nullif(btrim(k.value ->> 'name'), '') is not null
union all
select 'offer', o.id, f.field, 'en', o.restaurant_id, 'manual', 'done'
  from public.offers o cross join (values ('title'), ('description')) f(field)
 where nullif(btrim(to_jsonb(o) ->> f.field), '') is not null
union all
select 'offer', o.id, f.field, k.key, o.restaurant_id, 'manual', 'done'
  from public.offers o cross join (values ('title'), ('description')) f(field), jsonb_each(o.translations) k
 where k.key <> 'en' and k.key ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' and jsonb_typeof(k.value) = 'object' and nullif(btrim(k.value ->> f.field), '') is not null
on conflict do nothing;

-- ── 6. What the background worker calls (service role only) ─────────────────────────────────────────────────────────────
-- Takes up to p_limit waiting translations (of one restaurant, or of all) and returns what each needs:
-- [{entity, id, field, locale, sourceLocale, text, hash, restaurantId, maxLength}]
create or replace function public.operator_translation_claim(p_limit integer default 20, p_restaurant uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_out jsonb;
begin
  with picked as (
    select ct.entity, ct.entity_id, ct.field, ct.locale
      from public.content_translations ct
     where ct.origin = 'auto'
       and ct.attempts < 6
       and ((ct.status = 'pending' and ct.not_before <= now()) or (ct.status = 'working' and ct.updated_at < now() - interval '3 minutes'))
       and (p_restaurant is null or ct.restaurant_id = p_restaurant)
       and coalesce((select u.chars from public.translation_usage u where u.restaurant_id = ct.restaurant_id and u.day = (now() at time zone 'utc')::date), 0) < app.translation_daily_cap()
       and app.tr_source_text(ct.entity, ct.entity_id, ct.field, ct.source_locale) is not null
     order by ct.updated_at
     limit greatest(1, least(coalesce(p_limit, 20), 100))
       for update of ct skip locked
  ), marked as (
    update public.content_translations ct
       set status = 'working', attempts = ct.attempts + 1, updated_at = now()
      from picked p
     where ct.entity = p.entity and ct.entity_id = p.entity_id and ct.field = p.field and ct.locale = p.locale
    returning ct.entity, ct.entity_id, ct.field, ct.locale, ct.source_locale, ct.restaurant_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'entity', m.entity, 'id', m.entity_id, 'field', m.field, 'locale', m.locale, 'sourceLocale', m.source_locale,
    'text', app.tr_source_text(m.entity, m.entity_id, m.field, m.source_locale),
    'hash', app.tr_hash(m.source_locale, app.tr_source_text(m.entity, m.entity_id, m.field, m.source_locale)),
    'restaurantId', m.restaurant_id,
    'maxLength', case when m.entity = 'category' then 60 when m.field = 'description' and m.entity = 'menu_item' then 500 when m.field = 'description' then 300 else 80 end
  )), '[]'::jsonb) into v_out from marked m;
  return v_out;
end
$$;

-- Stores one finished translation, but only if it is still wanted: the row is still a machine one this worker holds, and the source text
-- is still the one that was translated. Returns 'applied' or 'stale' (the result is simply thrown away).
create or replace function public.operator_translation_apply(
  p_entity text, p_id uuid, p_field text, p_locale text, p_hash text, p_text text
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_row public.content_translations;
  v_src text;
  v_table text;
begin
  if p_entity not in ('category', 'menu_item', 'offer') or p_field not in ('name', 'description', 'title') or p_locale !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' then
    raise exception 'bad-translation-target';
  end if;
  if nullif(btrim(coalesce(p_text, '')), '') is null then raise exception 'empty-translation'; end if;

  select * into v_row from public.content_translations ct
   where ct.entity = p_entity and ct.entity_id = p_id and ct.field = p_field and ct.locale = p_locale for update;
  if not found or v_row.origin <> 'auto' or v_row.status <> 'working' then return 'stale'; end if;

  v_src := app.tr_source_text(p_entity, p_id, p_field, v_row.source_locale);
  if v_src is null or app.tr_hash(v_row.source_locale, v_src) <> p_hash then return 'stale'; end if;

  v_table := case p_entity when 'menu_item' then 'menu_items' when 'category' then 'categories' else 'offers' end;
  perform set_config('app.translating', '1', true);
  if p_locale = 'en' then
    execute format('update public.%I set %I = $1 where id = $2', v_table, p_field) using btrim(p_text), p_id;
  else
    execute format(
      'update public.%I set translations = jsonb_set(coalesce(translations, ''{}''::jsonb), array[$1], coalesce(translations -> $1, ''{}''::jsonb) || jsonb_build_object($2::text, $3::text), true) where id = $4',
      v_table
    ) using p_locale, p_field, btrim(p_text), p_id;
  end if;
  perform set_config('app.translating', '0', true);

  update public.content_translations ct
     set status = 'done', source_hash = p_hash, last_error = null, updated_at = now()
   where ct.entity = p_entity and ct.entity_id = p_id and ct.field = p_field and ct.locale = p_locale;

  insert into public.translation_usage (restaurant_id, day, chars)
  values (v_row.restaurant_id, (now() at time zone 'utc')::date, char_length(v_src))
  on conflict (restaurant_id, day) do update set chars = public.translation_usage.chars + excluded.chars;
  return 'applied';
end
$$;

-- A worker that could not finish one: 'retry' puts it back (waiting a little longer each time), 'failed' stops (the owner can retry),
-- 'skipped' means no engine handles that language, 'later' means the engine's free allowance is used up: wait an hour without
-- counting it as a failed attempt.
create or replace function public.operator_translation_fail(
  p_entity text, p_id uuid, p_field text, p_locale text, p_error text, p_outcome text default 'retry'
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.content_translations ct
     set status = case
           when p_outcome = 'skipped' then 'skipped'
           when p_outcome = 'failed' or (p_outcome = 'retry' and ct.attempts >= 6) then 'failed'
           else 'pending' end,
         attempts = case when p_outcome = 'later' then greatest(ct.attempts - 1, 0) else ct.attempts end,
         not_before = case when p_outcome = 'later' then now() + interval '1 hour'
                           else now() + least(interval '1 hour', interval '30 seconds' * power(2, least(ct.attempts, 7))) end,
         last_error = left(coalesce(p_error, ''), 300),
         updated_at = now()
   where ct.entity = p_entity and ct.entity_id = p_id and ct.field = p_field and ct.locale = p_locale and ct.origin = 'auto' and ct.status = 'working';
end
$$;

-- Failed and skipped translations go back in the queue (an engine key was added, or the owner pressed "Try again").
create or replace function public.operator_translation_retry(p_restaurant uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  update public.content_translations ct
     set status = 'pending', attempts = 0, last_error = null, not_before = now(), updated_at = now()
   where ct.origin = 'auto' and ct.status in ('failed', 'skipped') and (p_restaurant is null or ct.restaurant_id = p_restaurant);
  get diagnostics v_count = row_count;
  return v_count;
end
$$;

revoke all on function public.operator_translation_claim(integer, uuid), public.operator_translation_apply(text, uuid, text, text, text, text),
  public.operator_translation_fail(text, uuid, text, text, text, text), public.operator_translation_retry(uuid) from public, anon, authenticated;
grant execute on function public.operator_translation_claim(integer, uuid), public.operator_translation_apply(text, uuid, text, text, text, text),
  public.operator_translation_fail(text, uuid, text, text, text, text), public.operator_translation_retry(uuid) to service_role;

-- ── 7. What a restaurant's manager may ask for ───────────────────────────────────────────────────────────────────────────
-- "Translate what is missing": queues every gap in this restaurant's menu, categories and offers (also Try again for failed ones). A save
-- that changes nothing still runs the trigger, which is what finds the gaps. Returns how many translations are waiting afterwards.
create or replace function public.translation_fill_missing(p_restaurant uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_waiting integer;
begin
  if not app.is_manager(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.content_translations ct
     set status = 'pending', attempts = 0, last_error = null, not_before = now(), updated_at = now()
   where ct.restaurant_id = p_restaurant and ct.origin = 'auto' and ct.status in ('failed', 'skipped');
  update public.categories set name = name where restaurant_id = p_restaurant;
  update public.menu_items set name = name where restaurant_id = p_restaurant;
  update public.offers set title = title where restaurant_id = p_restaurant;
  select count(*) into v_waiting from public.content_translations ct
   where ct.restaurant_id = p_restaurant and ct.origin = 'auto' and ct.status in ('pending', 'working');
  return v_waiting;
end
$$;
revoke all on function public.translation_fill_missing(uuid) from public, anon;
grant execute on function public.translation_fill_missing(uuid) to authenticated, service_role;

-- How many automatic translations are in each state for a restaurant ({"done": 120, "pending": 3, "failed": 1}); managers only.
create or replace function public.translation_status(p_restaurant uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_manager(p_restaurant) then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_object_agg(s.status, s.n)
      from (select ct.status, count(*)::int as n from public.content_translations ct
             where ct.restaurant_id = p_restaurant and ct.origin = 'auto' group by ct.status) s
  ), '{}'::jsonb);
end
$$;
revoke all on function public.translation_status(uuid) from public, anon;
grant execute on function public.translation_status(uuid) to authenticated, service_role;
