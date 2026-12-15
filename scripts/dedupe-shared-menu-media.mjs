#!/usr/bin/env node
// Move overlapping dish visuals to shared reusable storage and remove only the
// explicitly migrated tenant copies after every menu reference is updated.
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const env = {};
for (const file of ['.env', '.env.local']) {
  const filePath = path.join(ROOT, file);
  if (!fs.existsSync(filePath)) continue;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (match) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = db.storage.from('media');
const ids = {};
const must = (result, label) => {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
};

const shared = [
  { magic: 'ghughra-regular.webp', patel: 'ghughra-regular.webp', shared: 'ghughra-regular.webp' },
  { magic: 'ghughra-schezwan.webp', patel: 'ghughra-schezwan.webp', shared: 'ghughra-schezwan.webp' },
  { magic: 'ghughra-regular-cheese.webp', patel: 'ghughra-cheese.webp', shared: 'ghughra-cheese.webp' },
  { magic: 'pav-singapuri-masala.webp', patel: 'masala-pav.webp', shared: 'masala-pav.webp' },
  { magic: 'pav-cheese-masala.webp', patel: 'cheese-masala-pav.webp', shared: 'cheese-masala-pav.webp' },
  { magic: 'bhungla-bateta.webp', patel: 'bhungla-bateta.webp', shared: 'bhungla-bateta.webp' },
];
const magicMenu = (name) => `${ids.magic}/menu/${name}`;
const patelMenu = (name) => `${ids.patel}/menu/${name}`;

ids.magic = must(await db.from('restaurants').select('id').eq('slug', 'mr-ghughra-wala').single(), 'find Mr. Ghughra Wala').id;
ids.patel = must(await db.from('restaurants').select('id').eq('slug', 'patel-dosa').single(), 'find Patel Dosa').id;

const sourcePaths = shared.flatMap((asset) => [magicMenu(asset.magic), patelMenu(asset.patel)]);
const sharedPaths = shared.map((asset) => `shared/menu/${asset.shared}`);

for (const asset of shared) {
  const source = magicMenu(asset.magic);
  const target = `shared/menu/${asset.shared}`;
  const file = must(await bucket.download(source), `download ${source}`);
  must(await bucket.upload(target, file, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), `upload ${target}`);

  const sharedUrl = bucket.getPublicUrl(target).data.publicUrl;
  const [magicItems, patelItems] = await Promise.all([
    db.from('menu_items').select('id,image_url').eq('restaurant_id', ids.magic),
    db.from('menu_items').select('id,image_url').eq('restaurant_id', ids.patel),
  ]);
  const allItems = [...must(magicItems, 'read Magic Bite menu'), ...must(patelItems, 'read Patel Dosa menu')];
  const magicUrl = bucket.getPublicUrl(source).data.publicUrl;
  const patelUrl = bucket.getPublicUrl(patelMenu(asset.patel)).data.publicUrl;
  for (const menuItem of allItems) {
    if (menuItem.image_url === magicUrl || menuItem.image_url === patelUrl) {
      must(await db.from('menu_items').update({ image_url: sharedUrl }).eq('id', menuItem.id), `update menu item ${menuItem.id}`);
    }
  }
}

const sourceUrls = sourcePaths.map((storagePath) => bucket.getPublicUrl(storagePath).data.publicUrl);
const stillReferenced = must(await db.from('menu_items').select('id,restaurant_id,image_url').in('image_url', sourceUrls), 'check migrated references');
if (stillReferenced.length) throw new Error(`Refusing to delete ${stillReferenced.length} still-referenced source images.`);

must(await bucket.remove(sourcePaths), 'remove tenant duplicate images');
const remaining = must(await db.from('menu_items').select('id,image_url').in('image_url', sharedPaths.map((storagePath) => bucket.getPublicUrl(storagePath).data.publicUrl)), 'verify shared references');
console.log(JSON.stringify({ sharedPaths, removedTenantCopies: sourcePaths.length, sharedMenuReferences: remaining.length }, null, 2));
