// Runs a migration file inside `begin; ...; rollback;` on the live Supabase project: it proves the file parses, applies, and passes its own
// assertions against the REAL schema, and then changes nothing. Nothing is committed (the last statement is a rollback). Use it before
// scripts/apply-migration.mjs for any migration that replaces a live function.
//   node scripts/dry-run-migration.mjs supabase/migrations/20261209120000_menu_options_badges.sql
import fs from 'node:fs';
import { mask, sql } from './lib/management-api.mjs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/dry-run-migration.mjs <file.sql>');
  process.exit(2);
}

try {
  await sql(`begin;\n${fs.readFileSync(file, 'utf8')}\nrollback;`, 1);
  console.log(`dry run clean (rolled back): ${file}`);
} catch (error) {
  console.error(mask(String(error)));
  console.error('dry run FAILED: nothing was changed');
  process.exit(1);
}
