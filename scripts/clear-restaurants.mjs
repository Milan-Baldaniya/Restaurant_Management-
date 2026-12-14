#!/usr/bin/env node
/**
 * One-time operator reset for the live Supabase project.
 *
 * This removes every public restaurant and all restaurant-scoped rows through
 * the database foreign-key cascades. It deliberately does not touch Storage,
 * auth.users, platform_staff, platform_leads, audit_log, or translation_memory.
 *
 * A backup is written before the delete. The command is intentionally gated:
 *
 *   node scripts/clear-restaurants.mjs --confirm DELETE_ALL_RESTAURANTS
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIRM = 'DELETE_ALL_RESTAURANTS';
const SCOPED_TABLES = [
  'restaurant_users',
  'categories',
  'menu_items',
  'tables',
  'offers',
  'orders',
  'order_items',
  'order_counters',
  'waiter_calls',
  'restaurant_modules',
  'platform_accounts',
  'invoice_counters',
  'invoices',
  'content_translations',
  'translation_usage',
];

function loadEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const filePath = path.join(ROOT, file);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (match) out[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return out;
}

function must(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
}
if (process.argv[2] !== '--confirm' || process.argv[3] !== CONFIRM) {
  throw new Error(`Refusing to run. Use: node scripts/clear-restaurants.mjs --confirm ${CONFIRM}`);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const restaurants = must(
  await db.from('restaurants').select('*').order('created_at'),
  'read restaurants',
);
if (!restaurants.length) {
  console.log('No restaurants found; nothing to delete. Storage was not touched.');
  process.exit(0);
}

const ids = restaurants.map((restaurant) => restaurant.id);
const snapshot = {
  generatedAt: new Date().toISOString(),
  scope: 'all public restaurants and restaurant-scoped rows; Storage untouched',
  restaurants,
  tables: {},
};

for (const table of SCOPED_TABLES) {
  snapshot.tables[table] = must(
    await db.from(table).select('*').in('restaurant_id', ids),
    `snapshot ${table}`,
  );
}

const backupDir = path.join(ROOT, 'supabase', 'backups');
fs.mkdirSync(backupDir, { recursive: true });
const stamp = snapshot.generatedAt.replace(/[:.]/g, '-');
const backupPath = path.join(backupDir, `restaurants-reset-${stamp}.json`);
fs.writeFileSync(backupPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

const removed = must(
  await db.from('restaurants').delete().in('id', ids).select('id, slug'),
  'delete restaurants',
);

const remaining = must(await db.from('restaurants').select('id').limit(1), 'verify restaurants');
if (remaining.length) throw new Error('Delete completed partially: at least one restaurant remains.');

for (const table of SCOPED_TABLES.filter((name) => name !== 'restaurant_users')) {
  const { count, error } = await db.from(table).select('*', { count: 'exact', head: true });
  if (error) throw new Error(`verify ${table}: ${error.message}`);
  if (count) throw new Error(`Delete completed partially: ${count} rows remain in ${table}.`);
}

console.log(`Deleted ${removed.length} restaurants: ${removed.map((restaurant) => restaurant.slug).join(', ')}`);
console.log(`Backup: ${path.relative(ROOT, backupPath)}`);
console.log('Storage was not touched; existing dish images remain reusable.');
console.log('auth.users, platform_staff, platform_leads, audit_log and translation_memory were preserved.');
