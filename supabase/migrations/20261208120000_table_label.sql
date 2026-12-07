-- The name printed on a table's QR standee ("TABLE NO.01", or the owner's own: "GARDEN 2", "FAMILY ROOM").
-- public.tables.label has existed since the foundation schema (text, at most 40 characters) and was never written. This makes the table
-- list carry it and gives managers one function to set it. A table with no label prints "TABLE NO.<number>" (the parcel counter: "PARCEL");
-- the standee never changes the table's number, the QR link or the secret. The screens limit the name to 24 characters so it fits the card.

create or replace function app.table_json(t public.tables)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('number', t.table_number, 'isActive', t.is_active, 'qrToken', t.qr_token, 'qrRotatedAt', t.qr_rotated_at, 'label', t.label)
$$;

revoke all on function app.table_json(public.tables) from public;
grant execute on function app.table_json(public.tables) to authenticated, service_role;

create or replace function public.tables_set_label(p_restaurant uuid, p_number integer, p_label text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_label text := nullif(btrim(coalesce(p_label, '')), '');
begin
  perform app.require_manager(p_restaurant);
  perform app.require_module(p_restaurant, 'tables');
  if v_label is not null and char_length(v_label) > 24 then raise exception 'label-too-long'; end if;
  update public.tables set label = v_label where restaurant_id = p_restaurant and table_number = p_number;
  if not found then raise exception 'not-found'; end if;
  return public.tables_list(p_restaurant);
end
$$;

revoke all on function public.tables_set_label(uuid, integer, text) from public;
grant execute on function public.tables_set_label(uuid, integer, text) to authenticated, service_role;
