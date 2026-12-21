-- A new restaurant starts with NO tables. Until now platform_create_customer (the company portal) and create_restaurant inserted table 0 (takeaway) and 1-5, which printed
-- QR codes then never matched: a restaurant now gets only the tables its owner adds (tables_add, numbered from 1) and prints. A guest link without ?table= is takeaway and
-- needs no table row. Existing restaurants are not touched.
-- The live definitions are dumped and patched (as 20261221120000_guest_reviews.sql does for guest_entry) so nothing else in them is guessed; the patch raises if it finds nothing.

do $$
declare
  fn text;
  def text;
  patched text;
  marker constant text := '  -- A new restaurant starts with no tables: its owner adds the ones he prints (tables_add).';
begin
  foreach fn in array array['public.platform_create_customer(text, text, text, jsonb)', 'public.create_restaurant(text, text)'] loop
    def := pg_get_functiondef(fn::regprocedure);
    patched := regexp_replace(def, E'\\n  -- A takeaway counter \\(0\\) and five tables to start with\\.', '');
    patched := regexp_replace(patched, E'  insert into public\\.tables \\(restaurant_id, table_number\\) select v_id, n from generate_series\\(0, 5\\) n;', marker);
    if patched = def or position(marker in patched) = 0 then raise exception 'could not patch %', fn; end if;
    execute patched;
  end loop;
end
$$;
