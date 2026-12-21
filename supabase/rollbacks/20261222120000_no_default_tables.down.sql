-- Rollback for supabase/migrations/20261222120000_no_default_tables.sql: new restaurants get table 0 and tables 1-5 again.
-- Never applied automatically; run with: node scripts/apply-migration.mjs <this file>
do $$
declare
  fn text;
  def text;
  patched text;
  marker constant text := '  -- A new restaurant starts with no tables: its owner adds the ones he prints (tables_add).';
begin
  foreach fn in array array['public.platform_create_customer(text, text, text, jsonb)', 'public.create_restaurant(text, text)'] loop
    def := pg_get_functiondef(fn::regprocedure);
    patched := replace(def, marker, '  insert into public.tables (restaurant_id, table_number) select v_id, n from generate_series(0, 5) n;');
    if patched = def then raise exception 'could not unpatch %', fn; end if;
    execute patched;
  end loop;
end
$$;
