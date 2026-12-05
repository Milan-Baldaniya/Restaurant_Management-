// Applies one migration file to the linked Supabase project through the Management API (how the files in supabase/migrations are run from
// this machine; the token is read from .env and never printed). The repo's migrations are idempotent (create ... if not exists, create or
// replace), so running a file twice is safe.
//   node scripts/apply-migration.mjs supabase/migrations/20261207120000_platform_leads.sql
import fs from 'node:fs';
import { mask, sql } from './lib/management-api.mjs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/apply-migration.mjs <file.sql>');
  process.exit(2);
}

try {
  await sql(fs.readFileSync(file, 'utf8'));
  console.log(`applied ${file}`);
} catch (error) {
  console.error(mask(String(error)));
  process.exit(1);
}
