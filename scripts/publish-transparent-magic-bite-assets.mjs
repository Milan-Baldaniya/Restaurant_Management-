#!/usr/bin/env node
// Replace the generated dish visuals with transparent, black-vessel assets.
// Shared visuals are written once under shared/menu and referenced by both
// Mr. Ghughra Wala and Patel Dosa; tenant-only visuals stay under Magic's path.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INPUT_DIR = path.join(ROOT, 'tmp', 'magic-bite-transparent');
const CACHE_VERSION = 'transparent-20261215-r2';

const assets = [
  { file: 'ghughra-regular.png', target: 'shared/menu/ghughra-regular.webp', old: ['ghughra-regular.webp'] },
  { file: 'ghughra-schezwan.png', target: 'shared/menu/ghughra-schezwan.webp', old: ['ghughra-schezwan.webp'] },
  { file: 'ghughra-regular-cheese.png', target: 'shared/menu/ghughra-cheese.webp', old: ['ghughra-regular-cheese.webp', 'ghughra-cheese.webp'] },
  { file: 'pav-singapuri-masala.png', target: 'shared/menu/masala-pav.webp', old: ['pav-singapuri-masala.webp', 'masala-pav.webp'] },
  { file: 'pav-cheese-masala.png', target: 'shared/menu/cheese-masala-pav.webp', old: ['pav-cheese-masala.webp', 'cheese-masala-pav.webp'] },
  { file: 'bhungla-bateta.png', target: 'shared/menu/bhungla-bateta.webp', old: ['bhungla-bateta.webp'] },
  { file: 'ghughra-masala-katka.png', target: 'MAGIC/menu/ghughra-masala-katka.webp', old: ['ghughra-masala-katka.webp'] },
  { file: 'ghughra-cheese-katka.png', target: 'MAGIC/menu/ghughra-cheese-katka.webp', old: ['ghughra-cheese-katka.webp'] },
  { file: 'ghughra-schezwan-cheese.png', target: 'MAGIC/menu/ghughra-schezwan-cheese.webp', old: ['ghughra-schezwan-cheese.webp'] },
  { file: 'pav-schezwan-masala.png', target: 'MAGIC/menu/pav-schezwan-masala.webp', old: ['pav-schezwan-masala.webp'] },
  { file: 'pav-cheese-schezwan.png', target: 'MAGIC/menu/pav-cheese-schezwan.webp', old: ['pav-cheese-schezwan.webp'] },
  { file: 'cold-drink.png', target: 'MAGIC/menu/cold-drink.webp', old: ['cold-drink.webp'] },
  { file: 'chhas.png', target: 'MAGIC/menu/chhas.webp', old: ['chhas.webp'] },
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
for (const asset of assets) {
  if (!fs.existsSync(path.join(INPUT_DIR, asset.file))) throw new Error(`Missing asset: ${asset.file}`);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = db.storage.from('media');

const magic = must(await db.from('restaurants').select('id').eq('slug', 'mr-ghughra-wala').single(), 'find Mr. Ghughra Wala');
const patel = must(await db.from('restaurants').select('id').eq('slug', 'patel-dosa').single(), 'find Patel Dosa');
const magicId = magic.id;
const restaurantIds = [magicId, patel.id];

const menuItems = must(
  await db.from('menu_items').select('id,restaurant_id,image_url').in('restaurant_id', restaurantIds),
  'read Magic and Patel menu images',
);

const uploaded = [];
const updated = [];
for (const asset of assets) {
  const target = asset.target.replace('MAGIC', magicId);
  const input = path.join(INPUT_DIR, asset.file);
  const buffer = await sharp(input)
    .resize(960, 960, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer();

  must(await bucket.upload(target, buffer, {
    contentType: 'image/webp',
    upsert: true,
    cacheControl: '31536000',
  }), `upload ${target}`);
  uploaded.push(target);

  const nextUrl = `${publicUrl(bucket, target)}?v=${CACHE_VERSION}`;
  const oldPaths = new Set();
  for (const oldName of asset.old) {
    oldPaths.add(`${magicId}/menu/${oldName}`);
    oldPaths.add(`${patel.id}/menu/${oldName}`);
    oldPaths.add(`shared/menu/${oldName}`);
  }

  for (const item of menuItems) {
    const currentPath = storagePathFromUrl(item.image_url);
    const shouldUpdate = oldPaths.has(currentPath) || currentPath === target;
    if (!shouldUpdate || item.image_url === nextUrl) continue;
    must(await db.from('menu_items').update({ image_url: nextUrl }).eq('id', item.id), `update menu item ${item.id}`);
    updated.push({ id: item.id, from: currentPath, to: target });
    item.image_url = nextUrl;
  }
}

const finalRows = must(
  await db.from('menu_items').select('id,restaurant_id,image_url').in('restaurant_id', restaurantIds),
  'verify menu image URLs',
);
const missing = finalRows.filter((item) => {
  const imagePath = storagePathFromUrl(item.image_url);
  return item.restaurant_id === magicId && imagePath && imagePath.includes(`${magicId}/menu/`) && !item.image_url.includes(`?v=${CACHE_VERSION}`);
});
if (missing.length) throw new Error(`Some Magic menu images were not cache-busted: ${missing.length}`);

console.log(JSON.stringify({
  uploaded: uploaded.length,
  updated: updated.length,
  sharedAssets: assets.filter((asset) => asset.target.startsWith('shared/')).length,
  magicId,
  patelId: patel.id,
  cacheVersion: CACHE_VERSION,
}, null, 2));
