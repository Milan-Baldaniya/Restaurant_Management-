#!/usr/bin/env node
// Replace Gita's generic burger/pizza visuals with one distinct, reusable
// black-dish asset per menu variety. This script is deliberately scoped to the
// Gita tenant and removes old generic assets only after a database reference check.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'gita-assets');
const RESTAURANT_SLUG = 'gitas-fast-food-punagam';
const CACHE_VERSION = 'gitas-varieties-20261219-r1';
const BUCKET = 'media';

const env = {};
for (const filename of ['.env', '.env.local']) {
  const filePath = path.join(ROOT, filename);
  if (!fs.existsSync(filePath)) continue;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (match) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const media = db.storage.from(BUCKET);
const must = (result, label) => {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
};
const publicUrl = (storagePath) => media.getPublicUrl(storagePath).data.publicUrl;

const varieties = [
  ['Tomtom Burger', 'varieties-tomtom-burger.png', 'shared/menu/gita-tomtom-burger.webp'],
  ['Spicy Schezwan Burger', 'varieties-spicy-schezwan-burger.png', 'shared/menu/gita-spicy-schezwan-burger.webp'],
  ['Tandoori Burger', 'varieties-tandoori-burger.png', 'shared/menu/gita-tandoori-burger.webp'],
  ['Chatpata Burger', 'varieties-chatpata-burger.png', 'shared/menu/gita-chatpata-burger.webp'],
  ['Mexican Burger', 'varieties-mexican-burger.png', 'shared/menu/gita-mexican-burger.webp'],
  ['Peri-Peri Burger', 'varieties-peri-peri-burger.png', 'shared/menu/gita-peri-peri-burger.webp'],
  ['Double Decker Burger', 'varieties-double-decker-burger.png', 'shared/menu/gita-double-decker-burger.webp'],
  ['Cheese Loaded Burger', 'varieties-cheese-loaded-burger.png', 'shared/menu/gita-cheese-loaded-burger.webp'],
  ['Paneer Burger', 'varieties-paneer-burger.png', 'shared/menu/gita-paneer-burger.webp'],
  ['Margherita Pizza (J)', 'varieties-margherita-pizza.png', 'shared/menu/gita-margherita-pizza.webp'],
  ['Veg Delight Pizza', 'varieties-veg-delight-pizza.png', 'shared/menu/gita-veg-delight-pizza.webp'],
  ['Corn Capsicum Pizza (J)', 'varieties-corn-capsicum-pizza.png', 'shared/menu/gita-corn-capsicum-pizza.webp'],
  ['Paneer Chilli Pizza (J)', 'varieties-paneer-chilli-pizza.png', 'shared/menu/gita-paneer-chilli-pizza.webp'],
  ['Spicy Schezwan Pizza', 'varieties-schezwan-pizza.png', 'shared/menu/gita-schezwan-pizza.webp'],
  ['Mexican Pizza', 'varieties-mexican-pizza.png', 'shared/menu/gita-mexican-pizza.webp'],
  ["Gita's Special Pizza", 'varieties-gita-special-pizza.png', 'shared/menu/gita-special-pizza.webp'],
  ['Extra Cheese', 'varieties-extra-cheese-pizza.png', 'shared/menu/gita-extra-cheese-pizza.webp'],
];

for (const [, localName] of varieties) {
  const localPath = path.join(ASSET_DIR, localName);
  if (!fs.existsSync(localPath)) throw new Error(`Missing generated asset: ${localPath}`);
}

const restaurant = must(
  await db.from('restaurants').select('id,name,slug').eq('slug', RESTAURANT_SLUG).single(),
  `find restaurant ${RESTAURANT_SLUG}`,
);

const existingItems = must(
  await db.from('menu_items').select('id,name,image_url').eq('restaurant_id', restaurant.id),
  'read Gita menu items',
);
const itemByName = new Map(existingItems.map((item) => [item.name, item]));

let uploadedDistinct = 0;
const updated = [];
const assetUrls = new Map();

for (const [itemName, localName, storagePath] of varieties) {
  const item = itemByName.get(itemName);
  if (!item) throw new Error(`Menu item not found for image mapping: ${itemName}`);

  const fileName = path.basename(storagePath);
  const listed = must(await media.list('shared/menu', { search: fileName, limit: 100 }), `list ${storagePath}`);
  if (!listed.some((entry) => entry.name === fileName)) {
    const buffer = await sharp(path.join(ASSET_DIR, localName))
      .ensureAlpha()
      .resize(960, 960, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 86, alphaQuality: 100 })
      .toBuffer();
    must(
      await media.upload(storagePath, buffer, {
        contentType: 'image/webp',
        upsert: false,
        cacheControl: '31536000',
      }),
      `upload ${storagePath}`,
    );
    uploadedDistinct += 1;
  }

  const url = `${publicUrl(storagePath)}?v=${CACHE_VERSION}`;
  assetUrls.set(itemName, url);
  must(
    await db.from('menu_items').update({ image_url: url }).eq('id', item.id).eq('restaurant_id', restaurant.id),
    `update image for ${itemName}`,
  );
  updated.push({ id: item.id, name: itemName, storagePath });
}

const oldGenericPaths = ['shared/menu/gita-burger.webp', 'shared/menu/gita-veg-pizza.webp'];
const deletedOrphans = [];
for (const storagePath of oldGenericPaths) {
  const fileName = path.basename(storagePath);
  const refs = must(
    await db.from('menu_items').select('id,restaurant_id,image_url').ilike('image_url', `%${fileName}%`),
    `check references for ${storagePath}`,
  );
  if (refs.length) {
    console.log(JSON.stringify({ keptOldAsset: storagePath, references: refs.length }));
    continue;
  }

  const listed = must(await media.list('shared/menu', { search: fileName, limit: 100 }), `check old asset ${storagePath}`);
  if (listed.some((entry) => entry.name === fileName)) {
    must(await media.remove([storagePath]), `remove orphan ${storagePath}`);
    deletedOrphans.push(storagePath);
  }
}

const currentRows = must(
  await db.from('menu_items').select('name,image_url').eq('restaurant_id', restaurant.id),
  'verify Gita menu image URLs',
);
const mappedRows = currentRows.filter((row) => assetUrls.has(row.name));
const uniqueMappedUrls = new Set(mappedRows.map((row) => row.image_url?.split('?')[0])).size;
if (mappedRows.length !== varieties.length || uniqueMappedUrls !== varieties.length) {
  throw new Error(`Image mapping verification failed: ${mappedRows.length}/${varieties.length} rows, ${uniqueMappedUrls} unique URLs.`);
}

console.log(JSON.stringify({
  restaurant: restaurant.name,
  restaurantId: restaurant.id,
  updated: updated.length,
  uploadedDistinct,
  uniqueBurgerPizzaImages: uniqueMappedUrls,
  deletedOrphans,
}, null, 2));
