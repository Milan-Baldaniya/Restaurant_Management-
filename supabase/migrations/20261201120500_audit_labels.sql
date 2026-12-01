-- 6/6  Audit entries name what they changed. An update only records the columns that differ, so "price 280 -> 300" said nothing
-- about WHICH dish; every entry now also carries `_label` (the dish, category, offer, table or person it is about).

create or replace function app.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  rid uuid := case when tg_table_name = 'restaurants' then (rec ->> 'id')::uuid else (rec ->> 'restaurant_id')::uuid end;
  label text := coalesce(
    nullif(rec ->> 'name', ''), nullif(rec ->> 'code', ''), nullif(rec ->> 'display_name', ''), nullif(rec ->> 'email', ''),
    case when tg_table_name = 'tables' then 'Table ' || (rec ->> 'table_number') end
  );
  diff jsonb;
begin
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
