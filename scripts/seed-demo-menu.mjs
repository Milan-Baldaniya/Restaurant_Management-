// Fills one restaurant's menu with a demo: categories and dishes, most of them with a photo, so the guest menu can be judged with real content.
//   node --experimental-strip-types --no-warnings scripts/seed-demo-menu.mjs raju@gmail.com
// It is safe to run again: a dish or category that already exists (same name, same restaurant) is left alone, and nothing that was there before
// is changed except that the owner's earlier categories move to the end of the menu so the demo reads first. Keys come from .env / .env.local.
//
// Photos: each is downloaded once, cropped to 4:3 around its subject, saved as a small WebP (about 60 KB) in the app's public `media` bucket
// under <restaurant>/dishes/, exactly where the dish editor puts a photo, and its address is stored on the dish. All photos are licensed for
// free commercial use without permission or credit (Pexels License, Unsplash License); the photographer is named below out of courtesy.
// Hindi and Gujarati are filled in afterwards by the automatic translation worker with the real engine, for this restaurant only.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import { configuredEngines } from '../src/lib/translate/engines/index.ts';
import { runTranslationBatch } from '../src/lib/translate/run.ts';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = { ...process.env };
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const email = process.argv[2];
if (!email) throw new Error('usage: seed-demo-menu.mjs <owner email>');
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const ok = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };

const pexels = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1000`;
// photo: [direct url, photographer]
const PHOTO = {
  dabeli: [pexels(10675801), 'Nourishment DECODED (Pexels)'],
  pavbhaji: ['https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=1000&q=80', 'Umesh Soni (Unsplash)'],
  samosa: [pexels(9027521), 'I Own My Food Art (Pexels)'],
  dhokla: [pexels(35041878), 'Milton Das (Pexels)'],
  tikka: [pexels(33430558), 'Anil Sharma (Pexels)'],
  dosa: [pexels(20422129), 'Jack Baghel (Pexels)'],
  dal: [pexels(33430562), 'Anil Sharma (Pexels)'],
  chole: ['https://images.unsplash.com/photo-1788602564560-9bcbf0f9acb6?w=1000&q=80', 'Zoshua Colah (Unsplash)'],
  thali: [pexels(5775684), 'Anand Raj (Pexels)'],
  naan: [pexels(35066813), 'Milton Das (Pexels)'],
  biryani: [pexels(7593267), 'Ahmad No More (Pexels)'],
  jamun: [pexels(11887844), 'kailash kumar (Pexels)'],
  jalebi: [pexels(39852584), 'Jahra Tasfia Reza (Pexels)'],
  chai: [pexels(29650995), 'Abhinav Singh (Pexels)'],
  lassi: [pexels(14509267), 'SimplyArt4794 (Pexels)'],
  lime: [pexels(4045205), 'prasannabaarathi (Pexels)'],
  coffee: [pexels(18142624), 'Denys Gromov (Pexels)'],
};

// spice: 0 mild, 1 medium, 2 hot, 3 extra hot. A Gujarati vegetarian kitchen, so every dish is vegetarian.
const MENU = [
  { name: 'Farsan and street food', dishes: [
    { name: 'Kutchi dabeli', price: 60, photo: 'dabeli', popular: true, spice: 1, prep: 10, description: 'Spiced potato in a soft bun with tamarind and garlic chutney, pomegranate, peanuts and sev.' },
    { name: 'Pav bhaji', price: 130, photo: 'pavbhaji', popular: true, spice: 1, prep: 15, description: 'Mashed vegetable bhaji cooked on the tawa with butter, served with buttered pav, onion and lemon.' },
    { name: 'Samosa (2 pieces)', price: 40, photo: 'samosa', spice: 1, prep: 8, description: 'Crisp pastry filled with spiced potato and peas, with green and tamarind chutney.' },
    { name: 'Khaman dhokla', price: 80, photo: 'dhokla', popular: true, spice: 0, prep: 10, description: 'Steamed gram flour cake tempered with mustard seeds and curry leaves, with green chutney.' },
    { name: 'Pani puri', price: 50, spice: 2, prep: 8, description: 'Six crisp puris with spiced potato, sprouts and cold mint water.' },
  ] },
  { name: 'Starters', dishes: [
    { name: 'Paneer tikka', price: 260, photo: 'tikka', popular: true, spice: 1, prep: 20, description: 'Cottage cheese marinated in spiced yoghurt and grilled in the tandoor with peppers and onion.' },
    { name: 'Hara bhara kabab', price: 220, spice: 1, prep: 15, description: 'Spinach, pea and potato patties, shallow fried until crisp, with mint chutney.' },
    { name: 'Crispy corn', price: 190, spice: 1, prep: 12, description: 'Sweet corn tossed in a light batter and spices.' },
  ] },
  { name: 'South Indian', dishes: [
    { name: 'Masala dosa', price: 140, photo: 'dosa', popular: true, spice: 1, prep: 15, description: 'Crisp rice crepe filled with spiced potato. Served with sambar and two chutneys.' },
    { name: 'Idli sambar', price: 90, spice: 0, prep: 10, description: 'Three steamed rice cakes with sambar and coconut chutney.' },
  ] },
  { name: 'Main course', dishes: [
    { name: 'Dal tadka', price: 180, photo: 'dal', spice: 1, prep: 15, description: 'Yellow lentils tempered with garlic, cumin and dried chilli.' },
    { name: 'Paneer butter masala', price: 250, spice: 1, prep: 20, description: 'Cottage cheese in a creamy tomato and butter gravy.' },
    { name: 'Chole bhature', price: 150, photo: 'chole', spice: 2, prep: 20, description: 'Chickpea curry with two puffed, fried bhature, onion and pickle.' },
    { name: 'Veg thali', price: 320, photo: 'thali', popular: true, spice: 1, prep: 25, description: 'Two sabzi, dal, rice, roti, papad, raita and a sweet.' },
  ] },
  { name: 'Breads and rice', dishes: [
    { name: 'Garlic naan', price: 60, photo: 'naan', spice: 0, prep: 10, description: 'Leavened bread from the tandoor, brushed with garlic and butter.' },
    { name: 'Tandoori roti', price: 25, spice: 0, prep: 8, description: 'Whole wheat bread baked in the tandoor.' },
    { name: 'Veg biryani', price: 220, photo: 'biryani', spice: 1, prep: 25, description: 'Basmati rice cooked with vegetables and whole spices, served with raita.' },
    { name: 'Jeera rice', price: 120, spice: 0, prep: 10, description: 'Steamed basmati rice tempered with cumin.' },
  ] },
  { name: 'Desserts', dishes: [
    { name: 'Gulab jamun (2 pieces)', price: 70, photo: 'jamun', popular: true, prep: 5, description: 'Milk dumplings soaked in warm cardamom syrup.' },
    { name: 'Jalebi', price: 80, photo: 'jalebi', prep: 8, description: 'Crisp, syrupy spirals, served warm.' },
    { name: 'Shrikhand', price: 90, prep: 5, soldOut: true, description: 'Thick strained yoghurt with saffron and cardamom.' },
  ] },
  { name: 'Drinks', dishes: [
    { name: 'Masala chai', price: 30, photo: 'chai', prep: 5, description: 'Tea simmered with milk, ginger and cardamom.' },
    { name: 'Mango lassi', price: 90, photo: 'lassi', prep: 5, description: 'Chilled yoghurt drink blended with mango.' },
    { name: 'Fresh lime soda', price: 60, photo: 'lime', prep: 3, description: 'Fresh lime with soda, sweet or salted.' },
    { name: 'Cold coffee', price: 110, photo: 'coffee', prep: 5, description: 'Iced coffee blended with milk.' },
  ] },
];

// ── Find the restaurant of this owner ───────────────────────────────────────────────────────────────────────────────────
const users = ok(await db.auth.admin.listUsers({ page: 1, perPage: 1000 }), 'list users').users;
const owner = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
if (!owner) throw new Error(`no account ${email}`);
const link = ok(await db.from('restaurant_users').select('restaurant_id, role').eq('user_id', owner.id).limit(1).maybeSingle(), 'restaurant link');
if (!link) throw new Error(`${email} belongs to no restaurant`);
const restaurant = ok(await db.from('restaurants').select('id, name, slug, plan').eq('id', link.restaurant_id).single(), 'restaurant');
console.log(`Restaurant: ${restaurant.name} (${restaurant.slug}, ${restaurant.plan})`);

// ── Photos ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const hosted = new Map();
async function hostPhoto(key) {
  if (hosted.has(key)) return hosted.get(key);
  const [url, credit] = PHOTO[key];
  const response = await fetch(url);
  if (!response.ok) throw new Error(`photo ${key}: HTTP ${response.status}`);
  // 4:3 around the subject, small enough for a phone on a poor connection (the bucket accepts 2 MB; this is about 60 KB).
  const webp = await sharp(Buffer.from(await response.arrayBuffer())).rotate().resize(800, 600, { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 78 }).toBuffer();
  const path = `${restaurant.id}/dishes/${crypto.randomUUID()}.webp`;
  ok(await db.storage.from('media').upload(path, webp, { contentType: 'image/webp', cacheControl: '31536000' }), `upload ${key}`);
  const publicUrl = db.storage.from('media').getPublicUrl(path).data.publicUrl;
  console.log(`  photo ${key.padEnd(9)} ${(webp.length / 1024).toFixed(0).padStart(3)} KB  ${credit}`);
  hosted.set(key, publicUrl);
  return publicUrl;
}

// ── Categories and dishes ───────────────────────────────────────────────────────────────────────────────────────────────
const before = ok(await db.from('categories').select('id, name, sort_order').eq('restaurant_id', restaurant.id).order('sort_order'), 'categories');
const known = new Map(before.map((c) => [c.name.trim().toLowerCase(), c]));
// The owner's earlier categories go to the end, after the demo's.
const afterDemo = 100;
for (const c of before.filter((c) => !MENU.some((m) => m.name.toLowerCase() === c.name.trim().toLowerCase()))) {
  if (c.sort_order < afterDemo) ok(await db.from('categories').update({ sort_order: afterDemo + c.sort_order }).eq('id', c.id), 'move category');
}

let madeCategories = 0, madeDishes = 0, madePhotos = 0, skipped = 0;
for (const [index, group] of MENU.entries()) {
  let category = known.get(group.name.toLowerCase());
  if (!category) {
    category = ok(await db.from('categories').insert({ restaurant_id: restaurant.id, name: group.name, sort_order: index + 1 }).select('id, name').single(), `category ${group.name}`);
    madeCategories++;
  }
  const have = new Set(ok(await db.from('menu_items').select('name').eq('restaurant_id', restaurant.id).eq('category_id', category.id), 'dishes').map((d) => d.name.trim().toLowerCase()));
  for (const [position, dish] of group.dishes.entries()) {
    if (have.has(dish.name.toLowerCase())) { skipped++; continue; }
    const imageUrl = dish.photo ? await hostPhoto(dish.photo) : null;
    if (imageUrl) madePhotos++;
    ok(await db.from('menu_items').insert({
      restaurant_id: restaurant.id, category_id: category.id, name: dish.name, description: dish.description, price: dish.price, image_url: imageUrl,
      dietary: 'veg', is_available: !dish.soldOut, is_popular: dish.popular === true, spice_level: dish.spice ?? null, prep_minutes: dish.prep ?? null, sort_order: position + 1,
    }), `dish ${dish.name}`);
    madeDishes++;
  }
}
console.log(`Made ${madeCategories} categories, ${madeDishes} dishes (${madePhotos} with a photo); left ${skipped} existing dishes alone.`);

// ── Hindi and Gujarati, with the real engine, for this restaurant only ──────────────────────────────────────────────────
const engines = configuredEngines(env);
if (engines.length === 0) console.log('No translation engine is switched on: Hindi and Gujarati will be filled in when one is.');
else {
  let total = { applied: 0, failed: 0, retried: 0, skipped: 0, stale: 0 };
  for (let round = 0; round < 6; round++) {
    const summary = await runTranslationBatch(db, { engines, restaurantId: restaurant.id, budgetMs: 100_000 });
    for (const k of Object.keys(total)) total[k] += summary[k];
    if (summary.claimed === 0) break;
  }
  console.log(`Translations (${engines.map((e) => e.name).join(', ')}): ${total.applied} filled in, ${total.failed} failed, ${total.retried} to retry, ${total.skipped} skipped.`);
}
