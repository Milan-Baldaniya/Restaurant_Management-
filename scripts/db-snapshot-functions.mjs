// Saves the CURRENT definitions of the functions a migration is about to replace (and the constraints of the tables it touches) from the live Supabase
// project into supabase/backups/fn-snapshots-<date>/ (git-ignored). The migration files do not tell the whole story: some live functions were patched in
// place by DO blocks (pg_get_functiondef + replace), so the database is the only source of truth. Each saved file is a runnable `create or replace`
// script: it is the ROLLBACK for the migration (run it with node scripts/apply-migration.mjs <file>).
//   node scripts/db-snapshot-functions.mjs [label]
// Read-only: it only runs SELECTs.
import fs from 'node:fs';
import path from 'node:path';
import { mask, sql } from './lib/management-api.mjs';

const FUNCTIONS = [
  'public.place_order',
  'app.order_json',
  'public.guest_menu',
  'public.guest_offers',
  'public.guest_orders',
  'public.invoice_issue',
  'public.kitchen_snapshot',
  'public.kitchen_toggle_checked',
  'public.admin_orders',
  'public.admin_overview',
  'app.orders_guard',
];
const TABLES = ['menu_items', 'order_items', 'orders', 'offers', 'categories'];

const label = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const dir = path.join('supabase', 'backups', `fn-snapshots-${label}`);
fs.mkdirSync(dir, { recursive: true });

try {
  for (const fn of FUNCTIONS) {
    const [schema, name] = fn.split('.');
    const rows = await sql(
      `select p.oid::regprocedure::text as signature, pg_get_functiondef(p.oid) as def
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = '${schema}' and p.proname = '${name}' order by 1`,
    );
    if (!rows.length) {
      console.log(`missing  ${fn}`);
      continue;
    }
    const body = rows.map((r) => `-- ${r.signature}\n${r.def.trimEnd()};\n`).join('\n');
    fs.writeFileSync(path.join(dir, `${schema}.${name}.sql`), `-- Snapshot of ${fn} taken ${new Date().toISOString()}. Running this file restores it.\n\n${body}`);
    console.log(`saved    ${fn}  (${rows.length} definition${rows.length > 1 ? 's' : ''}, ${rows.reduce((n, r) => n + r.def.length, 0)} chars)`);
  }
  for (const table of TABLES) {
    const columns = await sql(
      `select column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema = 'public' and table_name = '${table}' order by ordinal_position`,
    );
    const constraints = await sql(
      `select conname, pg_get_constraintdef(c.oid) as def from pg_constraint c join pg_class t on t.oid = c.conrelid join pg_namespace n on n.oid = t.relnamespace where n.nspname = 'public' and t.relname = '${table}' order by conname`,
    );
    const triggers = await sql(
      `select tgname, pg_get_triggerdef(t.oid) as def from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = '${table}' and not t.tgisinternal order by tgname`,
    );
    fs.writeFileSync(path.join(dir, `table.${table}.json`), JSON.stringify({ table, columns, constraints, triggers }, null, 2));
    console.log(`saved    table ${table} (${columns.length} columns, ${constraints.length} constraints, ${triggers.length} triggers)`);
  }
  console.log(`\nSnapshot folder: ${dir}`);
} catch (error) {
  console.error(mask(String(error)));
  process.exit(1);
}
