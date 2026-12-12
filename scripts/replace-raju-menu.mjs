// Replace Raju's catalog with the curated Indian menu and the generated black-plate image set.
//
// Safe by default:
//   node --experimental-strip-types --no-warnings scripts/replace-raju-menu.mjs
// writes a JSON backup and only prints the planned changes.
// Apply after reviewing the backup/preflight:
//   node --experimental-strip-types --no-warnings scripts/replace-raju-menu.mjs --apply
//
// The image sources live in tmp/raju-black-plates (ignored); they are converted to WebP
// and uploaded to the restaurant's existing `media` bucket. No schema changes are needed.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import { configuredEngines } from '../src/lib/translate/engines/index.ts';
import { runTranslationBatch } from '../src/lib/translate/run.ts';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SOURCE_DIR = path.join(ROOT, 'tmp', 'raju-black-plates');
const BACKUP_DIR = path.join(ROOT, 'supabase', 'backups');
const args = process.argv.slice(2);
const email = args.find((arg) => !arg.startsWith('--'));
const apply = process.argv.includes('--apply');

if (!email) throw new Error('usage: replace-raju-menu.mjs raju@gmail.com [--apply]');

const env = { ...process.env };
for (const file of ['.env', '.env.local']) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) continue;
  for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (match && env[match[1]] === undefined) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (see .env and .env.local).');
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ok = (result, what) => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
};

// Image prompt lock used for the whole set. Masala Dosa was the first generated reference.
export const IMAGE_PROMPT = 'Top-down 1:1 food photograph of [DISH] served in a matte black ceramic plate or bowl, centered and filling most of the frame, appetizing realistic Indian food, consistent soft diffused light from the upper left, subtle natural shadow, dark charcoal-brown background, no props, no cutlery, no hands, no text, no logo, no watermark, one dish only, square composition.';

const MENU = [
  { name: 'Farsan and street food', dishes: [
    { key: 'kutchi-dabeli', name: 'Kutchi dabeli', price: 60, popular: true, spice: 1, prep: 10, description: 'Spiced potato in a soft bun with tamarind and garlic chutney, pomegranate, peanuts and sev.' },
    { key: 'pav-bhaji', name: 'Pav bhaji', price: 130, popular: true, spice: 1, prep: 15, description: 'Mashed vegetable bhaji cooked on the tawa with butter, served with buttered pav, onion and lemon.' },
    { key: 'samosa-2-pieces', name: 'Samosa (2 pieces)', price: 40, spice: 1, prep: 8, description: 'Crisp pastry filled with spiced potato and peas, with green and tamarind chutney.' },
    { key: 'khaman-dhokla', name: 'Khaman dhokla', price: 80, popular: true, spice: 0, prep: 10, description: 'Steamed gram flour cake tempered with mustard seeds and curry leaves, with green chutney.' },
    { key: 'pani-puri', name: 'Pani puri', price: 50, spice: 2, prep: 8, description: 'Six crisp puris with spiced potato, sprouts and cold mint water.' },
  ] },
  { name: 'Starters', dishes: [
    { key: 'paneer-tikka', name: 'Paneer tikka', price: 260, popular: true, spice: 1, prep: 20, description: 'Cottage cheese marinated in spiced yoghurt and grilled in the tandoor with peppers and onion.' },
    { key: 'hara-bhara-kabab', name: 'Hara bhara kabab', price: 220, spice: 1, prep: 15, description: 'Spinach, pea and potato patties, shallow fried until crisp, with mint chutney.' },
    { key: 'crispy-corn', name: 'Crispy corn', price: 190, spice: 1, prep: 12, description: 'Sweet corn tossed in a light batter and spices.' },
  ] },
  { name: 'South Indian', dishes: [
    { key: 'masala-dosa', name: 'Masala dosa', price: 140, popular: true, spice: 1, prep: 15, description: 'Crisp rice crepe filled with spiced potato. Served with sambar and two chutneys.' },
    { key: 'idli-sambar', name: 'Idli sambar', price: 90, spice: 0, prep: 10, description: 'Three steamed rice cakes with sambar and coconut chutney.' },
  ] },
  { name: 'Main course', dishes: [
    { key: 'dal-tadka', name: 'Dal tadka', price: 180, spice: 1, prep: 15, description: 'Yellow lentils tempered with garlic, cumin and dried chilli.' },
    { key: 'paneer-butter-masala', name: 'Paneer butter masala', price: 250, spice: 1, prep: 20, description: 'Cottage cheese in a creamy tomato and butter gravy.' },
    { key: 'chole-bhature', name: 'Chole bhature', price: 150, spice: 2, prep: 20, description: 'Chickpea curry with two puffed, fried bhature, onion and pickle.' },
    { key: 'veg-thali', name: 'Veg thali', price: 320, popular: true, spice: 1, prep: 25, description: 'Two sabzi, dal, rice, roti, papad, raita and a sweet.' },
  ] },
  { name: 'Breads and rice', dishes: [
    { key: 'garlic-naan', name: 'Garlic naan', price: 60, spice: 0, prep: 10, description: 'Leavened bread from the tandoor, brushed with garlic and butter.' },
    { key: 'tandoori-roti', name: 'Tandoori roti', price: 25, spice: 0, prep: 8, description: 'Whole wheat bread baked in the tandoor.' },
    { key: 'veg-biryani', name: 'Veg biryani', price: 220, spice: 1, prep: 25, description: 'Basmati rice cooked with vegetables and whole spices, served with raita.' },
    { key: 'jeera-rice', name: 'Jeera rice', price: 120, spice: 0, prep: 10, description: 'Steamed basmati rice tempered with cumin.' },
  ] },
  { name: 'Desserts', dishes: [
    { key: 'gulab-jamun-2-pieces', name: 'Gulab jamun (2 pieces)', price: 70, popular: true, prep: 5, description: 'Milk dumplings soaked in warm cardamom syrup.' },
    { key: 'jalebi', name: 'Jalebi', price: 80, prep: 8, description: 'Crisp, syrupy spirals, served warm.' },
    { key: 'shrikhand', name: 'Shrikhand', price: 90, prep: 5, soldOut: true, description: 'Thick strained yoghurt with saffron and cardamom.' },
  ] },
  { name: 'Drinks', dishes: [
    { key: 'masala-chai', name: 'Masala chai', price: 30, prep: 5, description: 'Tea simmered with milk, ginger and cardamom.' },
    { key: 'mango-lassi', name: 'Mango lassi', price: 90, prep: 5, description: 'Chilled yoghurt drink blended with mango.' },
    { key: 'fresh-lime-soda', name: 'Fresh lime soda', price: 60, prep: 3, description: 'Fresh lime with soda, sweet or salted.' },
    { key: 'cold-coffee', name: 'Cold coffee', price: 110, prep: 5, description: 'Iced coffee blended with milk.' },
  ] },
];

const allDishes = MENU.flatMap((category) => category.dishes);
const sourceFiles = new Map(allDishes.map((dish) => [dish.key, path.join(SOURCE_DIR, `${dish.key}.png`)]));
for (const [key, file] of sourceFiles) {
  if (!fs.existsSync(file)) throw new Error(`Missing generated image for ${key}: ${file}`);
}

const users = ok(await db.auth.admin.listUsers({ page: 1, perPage: 1000 }), 'list users').users;
const owner = users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
if (!owner) throw new Error(`No account ${email}`);
const link = ok(await db.from('restaurant_users').select('restaurant_id, role').eq('user_id', owner.id).limit(1).maybeSingle(), 'restaurant link');
if (!link) throw new Error(`${email} belongs to no restaurant`);
const restaurant = ok(await db.from('restaurants').select('id, name, slug, plan').eq('id', link.restaurant_id).single(), 'restaurant');
const categories = ok(await db.from('categories').select('*').eq('restaurant_id', restaurant.id).order('sort_order'), 'categories');
const items = ok(await db.from('menu_items').select('*').eq('restaurant_id', restaurant.id).order('sort_order'), 'menu items');

const capturedAt = new Date().toISOString();
const backupFile = path.join(BACKUP_DIR, `raju-menu-${capturedAt.replace(/[.:]/g, '-')}.json`);
fs.mkdirSync(BACKUP_DIR, { recursive: true });
fs.writeFileSync(backupFile, JSON.stringify({ capturedAt, owner: { id: owner.id, email: owner.email }, restaurant, categories, items }, null, 2));

const oldStoragePaths = [...new Set(items.map((item) => storagePath(item.image_url, restaurant.id)).filter(Boolean))];
const expected = { categories: MENU.length, dishes: allDishes.length, images: sourceFiles.size };
console.log(`${apply ? 'APPLY' : 'DRY RUN'} ${restaurant.name} (${restaurant.slug})`);
console.log(`Snapshot: ${backupFile}`);
console.log(`Current: ${categories.length} categories, ${items.length} dishes, ${oldStoragePaths.length} removable media objects`);
console.log(`Replacement: ${expected.categories} categories, ${expected.dishes} dishes, ${expected.images} generated images`);
if (!apply) {
  console.log('No database or storage mutation made. Re-run with --apply after reviewing the snapshot.');
  process.exit(0);
}

const uploaded = new Map();
for (const dish of allDishes) {
  const pathInBucket = `${restaurant.id}/dishes/raju-black-plates/${dish.key}.webp`;
  const webp = await sharp(sourceFiles.get(dish.key)).rotate().resize(900, 900, { fit: 'cover' }).webp({ quality: 84 }).toBuffer();
  ok(await db.storage.from('media').upload(pathInBucket, webp, { contentType: 'image/webp', cacheControl: '31536000', upsert: true }), `upload ${dish.key}`);
  uploaded.set(dish.key, db.storage.from('media').getPublicUrl(pathInBucket).data.publicUrl);
  console.log(`  uploaded ${dish.key.padEnd(24)} ${(webp.length / 1024).toFixed(0).padStart(4)} KB`);
}

ok(await db.from('menu_items').delete().eq('restaurant_id', restaurant.id), 'delete old menu items');
ok(await db.from('categories').delete().eq('restaurant_id', restaurant.id), 'delete old categories');

const categoryRows = MENU.map((category, index) => ({ restaurant_id: restaurant.id, name: category.name, sort_order: index + 1 }));
const createdCategories = ok(await db.from('categories').insert(categoryRows).select('id, name'), 'insert new categories');
const categoryIds = new Map(createdCategories.map((category) => [category.name, category.id]));
const itemRows = MENU.flatMap((category) => category.dishes.map((dish, index) => ({
  restaurant_id: restaurant.id,
  category_id: categoryIds.get(category.name),
  name: dish.name,
  description: dish.description,
  price: dish.price,
  image_url: uploaded.get(dish.key),
  dietary: 'veg',
  is_available: !dish.soldOut,
  is_popular: dish.popular === true,
  spice_level: dish.spice ?? null,
  prep_minutes: dish.prep ?? null,
  sort_order: index + 1,
})));
ok(await db.from('menu_items').insert(itemRows), 'insert new menu items');

if (oldStoragePaths.length) {
  for (let index = 0; index < oldStoragePaths.length; index += 100) {
    ok(await db.storage.from('media').remove(oldStoragePaths.slice(index, index + 100)), 'remove old menu media');
  }
}

const engines = configuredEngines(env);
if (engines.length) {
  let total = { applied: 0, failed: 0, retried: 0, skipped: 0, stale: 0 };
  for (let round = 0; round < 8; round++) {
    const summary = await runTranslationBatch(db, { engines, restaurantId: restaurant.id, budgetMs: 100_000 });
    for (const key of Object.keys(total)) total[key] += summary[key] ?? 0;
    if (summary.claimed === 0) break;
  }
  console.log(`Translations (${engines.map((engine) => engine.name).join(', ')}): ${total.applied} applied, ${total.failed} failed.`);
} else {
  console.log('No translation engine configured; English is live and the translation worker can fill Hindi/Gujarati later.');
}

console.log(`Done: ${categoryRows.length} categories, ${itemRows.length} dishes, ${uploaded.size} WebP images.`);

function storagePath(imageUrl, restaurantId) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  try {
    const url = new URL(imageUrl);
    const marker = '/storage/v1/object/public/media/';
    const index = url.pathname.indexOf(marker);
    if (index < 0) return null;
    const value = decodeURIComponent(url.pathname.slice(index + marker.length));
    return value.startsWith(`${restaurantId}/`) ? value : null;
  } catch {
    return null;
  }
}
