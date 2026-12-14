#!/usr/bin/env node
// One-time live rename for the first onboarded restaurant. The public slug and QR URL stay unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLD_NAME = 'Magic Bite Food Zone';
const NEW_NAME = 'Mr. Ghughra Wala';
const SLUG = 'magic-bite-food-zone';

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
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const restaurant = must(
  await db.from('restaurants').select('id,name,slug,legal_name').eq('slug', SLUG).maybeSingle(),
  'find restaurant',
);
if (!restaurant) throw new Error(`Restaurant not found: ${SLUG}`);
if (restaurant.name !== OLD_NAME && restaurant.name !== NEW_NAME) {
  throw new Error(`Unexpected current name: ${restaurant.name}`);
}

must(
  await db.from('restaurants').update({ name: NEW_NAME, legal_name: NEW_NAME }).eq('id', restaurant.id),
  'rename restaurant',
);
must(
  await db.from('platform_accounts').update({ contact_name: NEW_NAME }).eq('restaurant_id', restaurant.id),
  'rename platform account',
);
must(
  await db.from('restaurant_users').update({ display_name: NEW_NAME }).eq('restaurant_id', restaurant.id),
  'rename restaurant users',
);

console.log(JSON.stringify({ id: restaurant.id, name: NEW_NAME, slug: SLUG, guestUrl: `https://www.restonu.in/r/${SLUG}?menu=v2` }, null, 2));
