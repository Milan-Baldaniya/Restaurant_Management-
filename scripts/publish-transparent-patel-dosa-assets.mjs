#!/usr/bin/env node
// Publish Patel Dosa's normalized transparent dish cutouts in place.
// Menu rows that share a dish keep sharing one storage object; this script
// never creates one generated image per row.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INPUT_DIR = path.join(ROOT, 'tmp', 'patel-dosa-transparent');
const CACHE_VERSION = 'transparent-20261215-patel-r3';
const RESTAURANT_SLUG = 'patel-dosa';
const ASSETS = [
  'college-bhel',
  'kachori-bhel',
  'cheese-alupuri',
  'sev-alupuri',
  'schezwan-alupuri',
  'green-chili-pav',
  'masala-dosa',
  'garlic-paper-dosa',
  'cheese-paper-dosa',
  'chocolate-paper-dosa',
  'mysore-dosa',
  'paneer-mysore-dosa',
  'cheese-mysore-dosa',
  'gotalo-dosa',
  'paneer-dosa',
  'palak-paneer-masala-dosa',
];

function loadEnv() {
  const env = {};
  for (const file of ['.env', '.env.local']) {
    const filePath = path.join(ROOT, file);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (match) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function must(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

function publicUrl(bucket, storagePath) {
  return bucket.getPublicUrl(storagePath).data.publicUrl;
}

function storagePathFromUrl(value) {
  if (!value) return null;
  const marker = '/storage/v1/object/public/media/';
  const clean = value.split('?')[0];
  const index = clean.indexOf(marker);
  return index === -1 ? null : decodeURIComponent(clean.slice(index + marker.length));
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing Supabase service configuration.');
}
for (const asset of ASSETS) {
  if (!fs.existsSync(path.join(INPUT_DIR, `${asset}.png`))) throw new Error(`Missing asset: ${asset}.png`);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = db.storage.from('media');
const restaurant = must(await db.from('restaurants').select('id,name,slug').eq('slug', RESTAURANT_SLUG).single(), 'find Patel Dosa');
const restaurantId = restaurant.id;
const prefix = `${restaurantId}/menu/`;

const menuItems = must(
  await db.from('menu_items').select('id,image_url').eq('restaurant_id', restaurantId),
  'read Patel menu images',
);

const uploaded = [];
const updated = [];
for (const asset of ASSETS) {
  const target = `${prefix}${asset}.webp`;
  const buffer = await sharp(path.join(INPUT_DIR, `${asset}.png`))
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer();

  must(await bucket.upload(target, buffer, {
    contentType: 'image/webp',
    upsert: true,
    cacheControl: '31536000',
  }), `upload ${target}`);
  uploaded.push(target);

  const nextUrl = `${publicUrl(bucket, target)}?v=${CACHE_VERSION}`;
  for (const item of menuItems) {
    if (storagePathFromUrl(item.image_url) !== target || item.image_url === nextUrl) continue;
    must(await db.from('menu_items').update({ image_url: nextUrl }).eq('id', item.id), `update menu item ${item.id}`);
    updated.push({ id: item.id, asset, from: item.image_url, to: nextUrl });
    item.image_url = nextUrl;
  }
}

// Delete only objects in Patel's menu folder that no menu row references.
// Shared media and other restaurants are intentionally outside this cleanup.
const listed = must(await bucket.list(prefix, { limit: 1000 }), 'list Patel menu media');
const referenced = new Set(menuItems.map((item) => storagePathFromUrl(item.image_url)).filter(Boolean));
const unreferenced = listed
  .map((object) => `${prefix}${object.name}`)
  .filter((storagePath) => !referenced.has(storagePath));
if (unreferenced.length) must(await bucket.remove(unreferenced), 'remove unreferenced Patel menu media');

const finalRows = must(await db.from('menu_items').select('id,image_url').eq('restaurant_id', restaurantId), 'verify Patel menu image URLs');
const expected = new Set(ASSETS.map((asset) => `${prefix}${asset}.webp`));
const missingCache = finalRows.filter((item) => {
  const storagePath = storagePathFromUrl(item.image_url);
  return expected.has(storagePath) && !item.image_url.includes(`?v=${CACHE_VERSION}`);
});
if (missingCache.length) throw new Error(`Some Patel menu images were not cache-busted: ${missingCache.length}`);

console.log(JSON.stringify({
  restaurant: restaurant.name,
  restaurantId,
  uploaded: uploaded.length,
  updated: updated.length,
  removedUnreferenced: unreferenced,
  reusedStorageObjects: ASSETS.length,
  cacheVersion: CACHE_VERSION,
}, null, 2));
