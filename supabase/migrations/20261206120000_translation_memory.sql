-- Shared translation memory: a text that was translated once is never translated again, for any restaurant.
--
-- Restaurant A saves "Dabeli": the engine translates it and the result is remembered here. Restaurant B saves "Dabeli": the database finds it
-- in the memory while saving, so the Hindi and Gujarati are already in place when the save finishes. No queue, no wait, no engine call.
--
-- Order of lookup, for every language a save needs:
--   1. what the company staff wrote or corrected (origin 'staff'), then
--   2. what an engine made earlier for any restaurant (origin 'engine'),
--   3. only if neither exists, the background worker asks an engine (and the answer is remembered).
-- Both come from the same table; a staff entry simply replaces an engine one. Correcting an entry refreshes the automatic translations that
-- were made from the old wording, in every restaurant. An owner's own translation is never touched.
--
-- Safe sharing:
--   * Only a result that passed the worker's checks (right script, same numbers, fits the column) or a company person's text enters the
--     memory. Text an owner wrote is never remembered, so one owner cannot put words into another owner's menu.
--   * Only short texts are remembered (names, categories, allergen phrases, offer titles: 120 characters or fewer). Long descriptions are
--     almost always unique and would only fill the database.
--   * Matching is exact on the whole text, ignoring capitals, extra spaces and curly quotes. "Kutchi Dabeli" is not "Dabeli".
--   * A remembered text is used only where it fits the column it lands in (a 60-character category name, an 80-character dish name).
--   * A hit costs nothing: it does not count towards a restaurant's daily share or the engine's free allowance.

-- ── 1. The memory ───────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.translation_memory (
  source_locale text    not null check (source_locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'),
  target_locale text    not null check (target_locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'),
  -- The text, tidied for matching (app.tr_norm): lower case, one space between words.
  source_key    text    not null check (char_length(source_key) between 1 and 120),
  -- The text as first seen (spaces tidied), for the company portal to show.
  source_text   text    not null,
  text          text    not null check (nullif(btrim(text), '') is not null and char_length(text) <= 500),
  -- 'engine': a translation engine made it. 'staff': a company person wrote or corrected it.
  origin        text    not null default 'engine' check (origin in ('engine', 'staff')),
  -- A native speaker on the company side has confirmed this wording.
  verified      boolean not null default false,
  -- How many times it was reused instead of asking an engine.
  uses          integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (source_locale, target_locale, source_key),
  check (source_locale <> target_locale)
);
create index if not exists translation_memory_uses_idx on public.translation_memory (uses desc, updated_at desc);

alter table public.translation_memory enable row level security;
revoke all on public.translation_memory from anon, authenticated;
grant all on public.translation_memory to service_role;

-- The fingerprint of the tidied text a machine translation was made from, so a correction finds exactly the rows that came from it.
alter table public.content_translations add column if not exists source_key text;
create index if not exists content_translations_memory_idx on public.content_translations (locale, source_locale, source_key) where origin = 'auto';

-- ── 2. Helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function app.tr_norm(p_text text)
returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(replace(replace(btrim(coalesce(p_text, '')), E'’', ''''), E'‘', ''''), '\s+', ' ', 'g'))
$$;

create or replace function app.tr_memory_max_source()
returns integer language sql immutable set search_path = '' as $$ select 120 $$;

-- The longest text each column holds (the same limits the worker checks).
create or replace function app.tr_max_length(p_entity text, p_field text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_entity = 'category' then 60 when p_field = 'description' and p_entity = 'menu_item' then 500 when p_field = 'description' then 300 else 80 end
$$;

-- `p` with the text of one field in one language set (other fields of that language stay).
create or replace function app.tr_put(p jsonb, p_locale text, p_field text, p_text text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_set(
    coalesce(p, '{}'::jsonb), array[p_locale],
    coalesce(case when jsonb_typeof(p -> p_locale) = 'object' then p -> p_locale end, '{}'::jsonb) || jsonb_build_object(p_field, p_text), true)
$$;

-- The remembered translation of a text, or null. A hit is counted (it is one engine call saved) and only returned when it fits `p_max`.
create or replace function app.tr_memory_hit(p_source_locale text, p_target_locale text, p_text text, p_max integer)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_key text := app.tr_norm(p_text);
  v_hit text;
begin
  if v_key = '' or char_length(v_key) > app.tr_memory_max_source() or p_source_locale = p_target_locale then return null; end if;
  update public.translation_memory m set uses = m.uses + 1
   where m.source_locale = p_source_locale and m.target_locale = p_target_locale and m.source_key = v_key and char_length(m.text) <= p_max
  returning m.text into v_hit;
  return v_hit;
end
$$;

-- Remembers what an engine made. The first answer stays: it never replaces a company person's text or an earlier answer.
create or replace function app.tr_remember(p_source_locale text, p_target_locale text, p_text text, p_result text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_key text := app.tr_norm(p_text);
begin
  if v_key = '' or char_length(v_key) > app.tr_memory_max_source() or p_source_locale = p_target_locale
     or nullif(btrim(coalesce(p_result, '')), '') is null or char_length(btrim(p_result)) > 500 then
    return;
  end if;
  insert into public.translation_memory (source_locale, target_locale, source_key, source_text, text, origin)
  values (p_source_locale, p_target_locale, v_key, left(regexp_replace(btrim(p_text), '\s+', ' ', 'g'), 200), btrim(p_result), 'engine')
  on conflict (source_locale, target_locale, source_key) do nothing;
end
$$;

-- Writes one translation into its dish, category or offer and marks it done. The caller has already checked that the row is still wanted
-- and that the source text is still the one the text was made from. The worker's own write stays out of the trigger and the activity feed.
create or replace function app.tr_store(p_entity text, p_id uuid, p_field text, p_locale text, p_hash text, p_text text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_table text := case p_entity when 'menu_item' then 'menu_items' when 'category' then 'categories' else 'offers' end;
begin
  perform set_config('app.translating', '1', true);
  if p_locale = 'en' then
    execute format('update public.%I set %I = $1 where id = $2', v_table, p_field) using btrim(p_text), p_id;
  else
    execute format('update public.%I set translations = app.tr_put(translations, $1, $2, $3) where id = $4', v_table) using p_locale, p_field, btrim(p_text), p_id;
  end if;
  perform set_config('app.translating', '0', true);
  update public.content_translations ct
     set status = 'done', source_hash = p_hash, last_error = null, updated_at = now()
   where ct.entity = p_entity and ct.entity_id = p_id and ct.field = p_field and ct.locale = p_locale;
end
$$;

revoke all on function app.tr_memory_hit(text, text, text, integer), app.tr_remember(text, text, text, text),
  app.tr_store(text, uuid, text, text, text, text) from public;

-- ── 3. The trigger: look in the memory before queueing ─────────────────────────────────────────────────────────────────
-- Same as before (see 20261205120000_auto_translation.sql) except Pass 3: a language whose text is already remembered is filled in at once
-- (status 'done'); only the rest are queued for the worker.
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
  v_key      text;
  v_hit      text;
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
          set origin = 'manual', status = 'done', source_locale = null, source_hash = null, source_key = null, attempts = 0, last_error = null, updated_at = now();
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
      v_key := app.tr_norm(v_src);
      v_targets := array(select distinct x from unnest(array['en'] || v_enabled) x where x ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$');

      -- Pass 3: every language that is not the owner's own text is a target. Fresh ones stay; stale or missing ones are filled from the
      -- memory when it has them, and queued for the worker when it does not.
      foreach loc in array v_targets loop
        continue when loc = v_pivot or loc = any (v_manual);
        select * into st from public.content_translations ct where ct.entity = v_entity and ct.entity_id = new.id and ct.field = f and ct.locale = loc;
        cur := nullif(btrim(case when loc = 'en' then v_base ->> f else v_tr -> loc ->> f end), '');

        continue when st.entity is not null and st.origin = 'auto' and st.source_hash = v_hash
          and (st.status in ('pending', 'working', 'skipped') or (st.status = 'done' and cur is not null));

        v_hit := app.tr_memory_hit(v_pivot, loc, v_src, app.tr_max_length(v_entity, f));

        insert into public.content_translations (entity, entity_id, field, locale, restaurant_id, origin, status, source_locale, source_hash, source_key, attempts, last_error, not_before)
        values (v_entity, new.id, f, loc, new.restaurant_id, 'auto', case when v_hit is null then 'pending' else 'done' end, v_pivot, v_hash, v_key, 0, null, now())
        on conflict (entity, entity_id, field, locale) do update
          set origin = 'auto', status = excluded.status, source_locale = v_pivot, source_hash = v_hash, source_key = v_key, attempts = 0, last_error = null, not_before = now(), updated_at = now();

        if v_hit is not null then
          -- Known: shown at once.
          if loc = 'en' then v_patch := v_patch || jsonb_build_object(f, v_hit);
          else v_tr := app.tr_put(v_tr, loc, f, v_hit);
          end if;
        elsif loc = 'en' then
          -- Until the new text exists, guests read the source text instead of an out-of-date translation.
          v_patch := v_patch || jsonb_build_object(f, v_src);
        else
          v_tr := app.tr_strip(v_tr, loc, f);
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

-- ── 4. The worker's functions ───────────────────────────────────────────────────────────────────────────────────────────
-- Claim: texts the memory already has (queued before it had them) are filled in here, free, and are not handed to the worker. It keeps
-- going until a full batch of real work is ready or nothing is waiting, so a short batch still means "the queue is empty".
create or replace function public.operator_translation_claim(p_limit integer default 20, p_restaurant uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_limit, 20), 100));
  v_out   jsonb   := '[]'::jsonb;
  v_n     integer := 0;
  v_seen  integer;
  v_pass  integer := 0;
  r       record;
  v_src   text;
  v_hash  text;
  v_hit   text;
begin
  while v_n < v_limit and v_pass < 20 loop
    v_pass := v_pass + 1;
    v_seen := 0;
    for r in
      select ct.entity, ct.entity_id, ct.field, ct.locale, ct.source_locale, ct.restaurant_id
        from public.content_translations ct
       where ct.origin = 'auto'
         and ct.attempts < 6
         and ((ct.status = 'pending' and ct.not_before <= now()) or (ct.status = 'working' and ct.updated_at < now() - interval '3 minutes'))
         and (p_restaurant is null or ct.restaurant_id = p_restaurant)
         and coalesce((select u.chars from public.translation_usage u where u.restaurant_id = ct.restaurant_id and u.day = (now() at time zone 'utc')::date), 0) < app.translation_daily_cap()
         and app.tr_source_text(ct.entity, ct.entity_id, ct.field, ct.source_locale) is not null
       order by ct.updated_at
       limit v_limit - v_n
         for update of ct skip locked
    loop
      v_seen := v_seen + 1;
      v_src := app.tr_source_text(r.entity, r.entity_id, r.field, r.source_locale);
      v_hash := app.tr_hash(r.source_locale, v_src);
      v_hit := app.tr_memory_hit(r.source_locale, r.locale, v_src, app.tr_max_length(r.entity, r.field));
      if v_hit is not null then
        perform app.tr_store(r.entity, r.entity_id, r.field, r.locale, v_hash, v_hit);
      else
        update public.content_translations ct
           set status = 'working', attempts = ct.attempts + 1, updated_at = now()
         where ct.entity = r.entity and ct.entity_id = r.entity_id and ct.field = r.field and ct.locale = r.locale;
        v_out := v_out || jsonb_build_array(jsonb_build_object(
          'entity', r.entity, 'id', r.entity_id, 'field', r.field, 'locale', r.locale, 'sourceLocale', r.source_locale,
          'text', v_src, 'hash', v_hash, 'restaurantId', r.restaurant_id, 'maxLength', app.tr_max_length(r.entity, r.field)));
        v_n := v_n + 1;
      end if;
    end loop;
    exit when v_seen = 0;
  end loop;
  return v_out;
end
$$;

-- Apply: as before, and the engine's answer is remembered for every restaurant that writes the same text later.
create or replace function public.operator_translation_apply(
  p_entity text, p_id uuid, p_field text, p_locale text, p_hash text, p_text text
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_row public.content_translations;
  v_src text;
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

  perform app.tr_store(p_entity, p_id, p_field, p_locale, p_hash, p_text);

  insert into public.translation_usage (restaurant_id, day, chars)
  values (v_row.restaurant_id, (now() at time zone 'utc')::date, char_length(v_src))
  on conflict (restaurant_id, day) do update set chars = public.translation_usage.chars + excluded.chars;

  perform app.tr_remember(v_row.source_locale, p_locale, v_src, p_text);
  return 'applied';
end
$$;

revoke all on function public.operator_translation_claim(integer, uuid), public.operator_translation_apply(text, uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.operator_translation_claim(integer, uuid), public.operator_translation_apply(text, uuid, text, text, text, text) to service_role;

-- ── 5. Company staff: write, correct, confirm and remove entries ────────────────────────────────────────────────────────
-- Writes or corrects one entry and refreshes every automatic translation that was made from the old wording (all restaurants). Returns
-- {"refreshed": n}. The owner's own translations are never touched: only rows the machine wrote.
create or replace function app.tr_memory_set(p_source_locale text, p_target_locale text, p_source_text text, p_text text, p_verified boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_key   text := app.tr_norm(p_source_text);
  v_text  text := btrim(coalesce(p_text, ''));
  v_count integer := 0;
  r       record;
  v_src   text;
begin
  if coalesce(p_source_locale, '') !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$' or coalesce(p_target_locale, '') !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$'
     or p_source_locale = p_target_locale then
    raise exception 'locale-invalid';
  end if;
  if v_key = '' or char_length(v_key) > app.tr_memory_max_source() then raise exception 'source-invalid'; end if;
  if v_text = '' or char_length(v_text) > 500 then raise exception 'text-invalid'; end if;

  insert into public.translation_memory (source_locale, target_locale, source_key, source_text, text, origin, verified)
  values (p_source_locale, p_target_locale, v_key, left(regexp_replace(btrim(p_source_text), '\s+', ' ', 'g'), 200), v_text, 'staff', coalesce(p_verified, true))
  on conflict (source_locale, target_locale, source_key) do update
    set text = excluded.text, origin = 'staff', verified = excluded.verified, updated_at = now();

  for r in
    select ct.entity, ct.entity_id, ct.field, ct.source_hash
      from public.content_translations ct
     where ct.origin = 'auto' and ct.status = 'done' and ct.locale = p_target_locale and ct.source_locale = p_source_locale and ct.source_key = v_key
       for update of ct
  loop
    v_src := app.tr_source_text(r.entity, r.entity_id, r.field, p_source_locale);
    continue when v_src is null or app.tr_hash(p_source_locale, v_src) is distinct from r.source_hash or char_length(v_text) > app.tr_max_length(r.entity, r.field);
    perform app.tr_store(r.entity, r.entity_id, r.field, p_target_locale, r.source_hash, v_text);
    v_count := v_count + 1;
  end loop;
  return jsonb_build_object('refreshed', v_count);
end
$$;
revoke all on function app.tr_memory_set(text, text, text, text, boolean) from public;

create or replace function public.platform_translation_memory_save(
  p_source_locale text, p_target_locale text, p_source_text text, p_text text, p_verified boolean default true
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.require_platform();
  return app.tr_memory_set(p_source_locale, p_target_locale, p_source_text, p_text, p_verified);
end
$$;

-- The same for scripts and the server (service role only), e.g. loading a glossary a native speaker prepared.
create or replace function public.operator_translation_memory_save(
  p_source_locale text, p_target_locale text, p_source_text text, p_text text, p_verified boolean default true
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  return app.tr_memory_set(p_source_locale, p_target_locale, p_source_text, p_text, p_verified);
end
$$;

-- "This wording is right": confirms an entry as it is.
create or replace function public.platform_translation_memory_verify(p_source_locale text, p_target_locale text, p_key text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.require_platform();
  update public.translation_memory m set verified = true, updated_at = now()
   where m.source_locale = p_source_locale and m.target_locale = p_target_locale and m.source_key = p_key;
  if not found then raise exception 'not-found'; end if;
end
$$;

-- Removes an entry: the text is asked of an engine again next time. Translations already stored in menus stay as they are.
create or replace function public.platform_translation_memory_delete(p_source_locale text, p_target_locale text, p_key text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform app.require_platform();
  delete from public.translation_memory m where m.source_locale = p_source_locale and m.target_locale = p_target_locale and m.source_key = p_key;
  if not found then raise exception 'not-found'; end if;
end
$$;

-- The portal's list. Filters (all optional): q (text to find in either language), review ('unchecked' | 'checked'), target (a language
-- code), limit (1-200, default 50), offset. Most used first, so the entries that matter most get checked first.
-- → {"total", "rows": [{"key", "sourceLocale", "targetLocale", "sourceText", "text", "origin", "verified", "uses", "updatedAt"}],
--    "stats": {"entries", "checked", "unchecked", "uses", "charsSaved"}}
create or replace function public.platform_translation_memory(p_filters jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_q      text    := lower(nullif(btrim(coalesce(p_filters ->> 'q', '')), ''));
  v_review text    := coalesce(p_filters ->> 'review', '');
  v_target text    := nullif(btrim(coalesce(p_filters ->> 'target', '')), '');
  v_limit  integer := greatest(1, least(coalesce(nullif(p_filters ->> 'limit', '')::integer, 50), 200));
  v_offset integer := greatest(0, coalesce(nullif(p_filters ->> 'offset', '')::integer, 0));
begin
  perform app.require_platform();
  return (
    with f as (
      select m.* from public.translation_memory m
       where (v_q is null or position(v_q in lower(m.source_text)) > 0 or position(v_q in lower(m.text)) > 0)
         and (v_review <> 'unchecked' or not m.verified)
         and (v_review <> 'checked' or m.verified)
         and (v_target is null or m.target_locale = v_target)
    )
    select jsonb_build_object(
      'total', (select count(*) from f),
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object(
          'key', x.source_key, 'sourceLocale', x.source_locale, 'targetLocale', x.target_locale, 'sourceText', x.source_text, 'text', x.text,
          'origin', x.origin, 'verified', x.verified, 'uses', x.uses, 'updatedAt', x.updated_at) order by x.uses desc, x.updated_at desc, x.source_key)
          from (select * from f order by uses desc, updated_at desc, source_key limit v_limit offset v_offset) x
      ), '[]'::jsonb),
      'stats', (
        select jsonb_build_object(
          'entries', count(*), 'checked', count(*) filter (where verified), 'unchecked', count(*) filter (where not verified),
          'uses', coalesce(sum(uses), 0), 'charsSaved', coalesce(sum(uses::bigint * char_length(source_text)), 0))
          from public.translation_memory)
    )
  );
end
$$;

revoke all on function public.platform_translation_memory_save(text, text, text, text, boolean), public.platform_translation_memory_verify(text, text, text),
  public.platform_translation_memory_delete(text, text, text), public.platform_translation_memory(jsonb), public.operator_translation_memory_save(text, text, text, text, boolean)
  from public, anon;
grant execute on function public.platform_translation_memory_save(text, text, text, text, boolean), public.platform_translation_memory_verify(text, text, text),
  public.platform_translation_memory_delete(text, text, text), public.platform_translation_memory(jsonb) to authenticated, service_role;
grant execute on function public.operator_translation_memory_save(text, text, text, text, boolean) to service_role;
revoke execute on function public.operator_translation_memory_save(text, text, text, text, boolean) from authenticated;

-- ── 6. A starting glossary ──────────────────────────────────────────────────────────────────────────────────────────────
-- Menu words an engine gets wrong or too narrow (a first check gave "Starters" as "those who start", and "Contains nuts" as almonds only in
-- Gujarati and peanuts only in Marathi). They are used from the start but marked NOT checked: a native speaker confirms or corrects each one
-- in the company portal (Translations). Loan words (starters, nuts, gluten) are what Indian menus and food labels themselves print.
insert into public.translation_memory (source_locale, target_locale, source_key, source_text, text, origin, verified)
select 'en', g.locale, app.tr_norm(g.source), g.source, g.text, 'staff', false
  from (values
    ('Starters',          'hi', 'स्टार्टर्स'),            ('Starters',          'gu', 'સ્ટાર્ટર્સ'),             ('Starters',          'mr', 'स्टार्टर्स'),
    ('Main course',       'hi', 'मेन कोर्स'),             ('Main course',       'gu', 'મેઇન કોર્સ'),            ('Main course',       'mr', 'मेन कोर्स'),
    ('Contains nuts',     'hi', 'इसमें नट्स हैं'),         ('Contains nuts',     'gu', 'તેમાં નટ્સ છે'),          ('Contains nuts',     'mr', 'यात नट्स आहेत'),
    ('Contains dairy',    'hi', 'इसमें डेयरी उत्पाद हैं'),  ('Contains dairy',    'gu', 'તેમાં ડેરી ઉત્પાદનો છે'),  ('Contains dairy',    'mr', 'यात दुग्धजन्य पदार्थ आहेत'),
    ('Contains gluten',   'hi', 'इसमें ग्लूटेन है'),       ('Contains gluten',   'gu', 'તેમાં ગ્લૂટેન છે'),        ('Contains gluten',   'mr', 'यात ग्लूटेन आहे'),
    ('Chef''s special',   'hi', 'शेफ़ स्पेशल'),           ('Chef''s special',   'gu', 'શેફ સ્પેશિયલ'),           ('Chef''s special',   'mr', 'शेफ स्पेशल'),
    ('Today''s special',  'hi', 'आज का स्पेशल'),          ('Today''s special',  'gu', 'આજનું સ્પેશિયલ'),          ('Today''s special',  'mr', 'आजचे स्पेशल'),
    ('Veg',               'hi', 'शाकाहारी'),              ('Veg',               'gu', 'શાકાહારી'),               ('Veg',               'mr', 'शाकाहारी'),
    ('Non-veg',           'hi', 'मांसाहारी'),             ('Non-veg',           'gu', 'માંસાહારી'),              ('Non-veg',           'mr', 'मांसाहारी'),
    ('Non veg',           'hi', 'मांसाहारी'),             ('Non veg',           'gu', 'માંસાહારી'),              ('Non veg',           'mr', 'मांसाहारी'),
    ('Jain',              'hi', 'जैन'),                   ('Jain',              'gu', 'જૈન'),                   ('Jain',              'mr', 'जैन')
  ) as g(source, locale, text)
on conflict (source_locale, target_locale, source_key) do nothing;
