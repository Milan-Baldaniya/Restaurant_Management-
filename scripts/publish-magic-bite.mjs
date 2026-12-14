#!/usr/bin/env node
// One-time onboarding for Magic Bite Food Zone. Run only after the generated
// assets exist under tmp/magic-bite-assets/; it writes credentials locally and
// never prints the service key.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'tmp', 'magic-bite-assets');
const MOBILE = '7069308486';
const RESTAURANT = {
  name: 'Magic Bite Food Zone',
  slug: 'magic-bite-food-zone',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395011',
};

const assets = {
  logo: 'logo-generated.png',
  regularGhughra: 'ghughra-regular.png',
  masalaKatkaGhughra: 'ghughra-masala-katka.png',
  regularCheeseGhughra: 'ghughra-regular-cheese.png',
  cheeseKatkaGhughra: 'ghughra-cheese-katka.png',
  schezwanGhughra: 'ghughra-schezwan.png',
  schezwanCheeseGhughra: 'ghughra-schezwan-cheese.png',
  singapuriMasalaPav: 'pav-singapuri-masala.png',
  cheeseMasalaPav: 'pav-cheese-masala.png',
  schezwanMasalaPav: 'pav-schezwan-masala.png',
  cheeseSchezwanMasalaPav: 'pav-cheese-schezwan.png',
  bhunglaBateta: 'bhungla-bateta.png',
  coldDrink: 'cold-drink.png',
  chhas: 'chhas.png',
};

const categories = [
  { key: 'ghughra', name: 'Ghughra', gu: 'ઘુઘરા', hi: 'घुघरा', icon: 'restaurant' },
  { key: 'masala-pav', name: 'Masala Pav', gu: 'મસાલા પાંઉ', hi: 'मसाला पाव', icon: 'lunch_dining' },
  { key: 'sides-drinks', name: 'Sides & Drinks', gu: 'સાઇડ્સ અને ડ્રિન્ક્સ', hi: 'साइड्स और ड्रिंक्स', icon: 'local_drink' },
];

const items = [
  { category: 'ghughra', name: 'Regular Ghughra', gu: 'રેગ્યુલર ઘુઘરા', hi: 'रेग्युलर घुघरा', description: 'Crisp ghughra with a classic spiced filling. 3 pieces.', descriptionHi: 'क्लासिक मसालेदार भरावन वाले कुरकुरे घुघरा। 3 पीस।', descriptionGu: 'ક્લાસિક મસાલેદાર ફિલિંગવાળા ક્રિસ્પી ઘુઘરા. ૩ નંગ.', price: 40, image: assets.regularGhughra, popular: true, spice: 1, prep: 10 },
  { category: 'ghughra', name: 'Masala Katka Ghughra', gu: 'મસાલા કટકા ઘુઘરા', hi: 'मसाला कटका घुघरा', description: 'Chunky masala-filled ghughra with a bold spicy finish. 3 pieces.', descriptionHi: 'मसालेदार कटे हुए भरावन वाले घुघरा। 3 पीस।', descriptionGu: 'બટેટા અને શાકભાજીના મસાલેદાર કટકા ભરેલા ઘુઘરા. ૩ નંગ.', price: 50, image: assets.masalaKatkaGhughra, popular: true, spice: 2, prep: 12 },
  { category: 'ghughra', name: 'Regular Cheese Ghughra', gu: 'રેગ્યુલર ચીઝ ઘુઘરા', hi: 'रेग्युलर चीज़ घुघरा', description: 'Classic ghughra with a creamy cheese filling. 3 pieces.', descriptionHi: 'क्रीमी चीज़ भरावन वाले क्लासिक घुघरा। 3 पीस।', descriptionGu: 'ક્રીમી ચીઝ ફિલિંગવાળા ક્લાસિક ઘુઘરા. ૩ નંગ.', price: 60, image: assets.regularCheeseGhughra, spice: 1, prep: 12 },
  { category: 'ghughra', name: 'Cheese Katka Ghughra', gu: 'ચીઝ કટકા ઘુઘરા', hi: 'चीज़ कटका घुघरा', description: 'Crisp cut ghughra filled with spiced potato and cheese. 3 pieces.', descriptionHi: 'मसालेदार आलू और चीज़ से भरे कुरकुरे कटका घुघरा। 3 पीस।', descriptionGu: 'મસાલેદાર બટેટા અને ચીઝ ભરેલા ક્રિસ્પી ઘુઘરા. ૩ નંગ.', price: 70, image: assets.cheeseKatkaGhughra, popular: true, spice: 2, prep: 14 },
  { category: 'ghughra', name: 'Schezwan Ghughra', gu: 'સેઝવાન ઘુઘરા', hi: 'शेज़वान घुघरा', description: 'Ghughra with a hot Indo-Chinese Schezwan filling. 3 pieces.', descriptionHi: 'तीखे इंडो-चाइनीज़ शेज़वान भरावन वाले घुघरा। 3 पीस।', descriptionGu: 'ગરમ સેઝવાન ફિલિંગવાળા ઘુઘરા. ૩ નંગ.', price: 60, image: assets.schezwanGhughra, spice: 3, prep: 12 },
  { category: 'ghughra', name: 'Schezwan Cheese Ghughra', gu: 'સેઝવાન ચીઝ ઘુઘરા', hi: 'शेज़वान चीज़ घुघरा', description: 'Schezwan-spiced ghughra with a rich cheese filling. 3 pieces.', descriptionHi: 'शेज़वान मसाला और चीज़ से भरे घुघरा। 3 पीस।', descriptionGu: 'સેઝવાન મસાલા અને ચીઝવાળા ઘુઘરા. ૩ નંગ.', price: 80, image: assets.schezwanCheeseGhughra, popular: true, spice: 3, prep: 14 },
  { category: 'masala-pav', name: 'Singapuri Masala Pav', gu: 'સિંગાપુરી મસાલા પાંઉ', hi: 'सिंगापुरी मसाला पाव', description: 'Toasted pav loaded with vibrant Indo-Chinese vegetable masala. 2 pieces.', descriptionHi: 'इंडो-चाइनीज़ सब्ज़ी मसाला से भरे टोस्टेड पाव। 2 पीस।', descriptionGu: 'ઇન્ડો-ચાઇનીઝ શાકભાજી મસાલાથી ભરેલા ટોસ્ટેડ પાંઉ. ૨ નંગ.', price: 30, image: assets.singapuriMasalaPav, spice: 2, prep: 10 },
  { category: 'masala-pav', name: 'Cheese Masala Pav', gu: 'ચીઝ મસાલા પાંઉ', hi: 'चीज़ मसाला पाव', description: 'Toasted pav with buttery masala and melted cheese. 2 pieces.', descriptionHi: 'बटर मसाला और पिघली चीज़ वाले टोस्टेड पाव। 2 पीस।', descriptionGu: 'બટર મસાલા અને ઓગળેલી ચીઝવાળા ટોસ્ટેડ પાંઉ. ૨ નંગ.', price: 50, image: assets.cheeseMasalaPav, spice: 1, prep: 10 },
  { category: 'masala-pav', name: 'Schezwan Masala Pav', gu: 'સેઝવાન મસાલા પાંઉ', hi: 'शेज़वान मसाला पाव', description: 'Toasted pav with a hot Schezwan vegetable masala. 2 pieces.', descriptionHi: 'तीखे शेज़वान सब्ज़ी मसाले वाले टोस्टेड पाव। 2 पीस।', descriptionGu: 'ગરમ સેઝવાન શાકભાજી મસાલાવાળા પાંઉ. ૨ નંગ.', price: 40, image: assets.schezwanMasalaPav, spice: 3, prep: 10 },
  { category: 'masala-pav', name: 'Cheese Schezwan Masala Pav', gu: 'ચીઝ સેઝવાન મસાલા પાંઉ', hi: 'चीज़ शेज़वान मसाला पाव', description: 'Schezwan masala pav finished with melted cheese. 2 pieces.', descriptionHi: 'शेज़वान मसाला और पिघली चीज़ वाले पाव। 2 पीस।', descriptionGu: 'સેઝવાન મસાલા અને ઓગળેલી ચીઝવાળા પાંઉ. ૨ નંગ.', price: 60, image: assets.cheeseSchezwanMasalaPav, popular: true, spice: 3, prep: 12 },
  { category: 'sides-drinks', name: 'Bhungla Bateta', gu: 'ભૂંગળા બટેટા', hi: 'भूंगला बटाटा', description: 'Crisp potatoes tossed with crunchy bhungla and Gujarati spices.', descriptionHi: 'कुरकुरे भूंगला और गुजराती मसालों के साथ टॉस किए हुए आलू।', descriptionGu: 'ભૂંગળા અને ગુજરાતી મસાલા સાથે ટોસ કરેલા ક્રિસ્પી બટેટા.', price: 40, image: assets.bhunglaBateta, popular: true, spice: 2, prep: 8 },
  { category: 'sides-drinks', name: 'Cold Drink', gu: 'કોલ્ડ ડ્રિંક', hi: 'कोल्ड ड्रिंक', description: 'Chilled soft drink served over ice.', descriptionHi: 'बर्फ के साथ परोसा गया ठंडा सॉफ्ट ड्रिंक।', descriptionGu: 'બરફ સાથે પીરસવામાં આવતું ઠંડું સોફ્ટ ડ્રિંક.', price: 20, image: assets.coldDrink, prep: 2 },
  { category: 'sides-drinks', name: 'Chhas', gu: 'છાસ', hi: 'छाछ', description: 'Chilled salted Gujarati buttermilk with coriander.', descriptionHi: 'धनिए के साथ ठंडी नमकीन गुजराती छाछ।', descriptionGu: 'કોથમીરવાળી ઠંડી મીઠી છાસ.', price: 20, image: assets.chhas, prep: 2 },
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

function csv(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function password() {
  return `Mbz-${crypto.randomBytes(10).toString('base64url')}`;
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');
for (const filename of Object.values(assets)) {
  if (!fs.existsSync(path.join(ASSETS, filename))) throw new Error(`Missing asset: ${filename}`);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let restaurantId = null;
let userId = null;
const uploadedPaths = [];

try {
  const existing = must(await db.from('restaurants').select('id').eq('slug', RESTAURANT.slug).maybeSingle(), 'check slug');
  if (existing) throw new Error(`Restaurant slug already exists: ${RESTAURANT.slug}`);

  const syntheticEmail = `mobile-${MOBILE}@phone.restaurant.local`;
  const { data: userPage, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (usersError) throw new Error(`check mobile account: ${usersError.message}`);
  const users = userPage?.users ?? [];
  if (users.find((user) => user.email?.toLowerCase() === syntheticEmail)) throw new Error(`Mobile account already exists: ${MOBILE}`);

  const restaurant = must(await db.from('restaurants').insert({
    name: RESTAURANT.name,
    slug: RESTAURANT.slug,
    plan: RESTAURANT.plan,
    city: RESTAURANT.city,
    state: RESTAURANT.state,
    pincode: RESTAURANT.pincode,
    address_line: RESTAURANT.address,
    legal_name: RESTAURANT.name,
    enabled_locales: ['en', 'hi', 'gu'],
    default_locale: 'gu',
  }).select('id').single(), 'create restaurant');
  restaurantId = restaurant.id;

  must(await db.from('tables').insert(Array.from({ length: 6 }, (_, number) => ({ restaurant_id: restaurantId, table_number: number }))), 'create tables');
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurantId, p_plan: RESTAURANT.plan }), 'apply plan');
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: RESTAURANT.address }).eq('restaurant_id', restaurantId), 'save contact');

  const ownerPassword = password();
  const owner = must(await db.auth.admin.createUser({ email: syntheticEmail, password: ownerPassword, email_confirm: true }), 'create owner account');
  userId = owner.user.id;
  must(await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: userId, p_email: null, p_name: RESTAURANT.name, p_role: 'owner', p_invited_by: null, p_mobile: MOBILE }), 'add owner');

  const categoryRows = must(await db.from('categories').insert(categories.map((category, index) => ({
    restaurant_id: restaurantId,
    name: category.name,
    sort_order: index + 1,
    icon: category.icon,
    translations: { hi: { name: category.hi }, gu: { name: category.gu } },
  }))).select('id, name'), 'create categories');

  const categoryId = (name) => categoryRows.find((category) => category.name === name).id;
  const imageUrls = {};
  for (const [key, filename] of Object.entries(assets)) {
    if (key === 'logo') continue;
    const input = path.join(ASSETS, filename);
    const buffer = await sharp(input).resize(960, 960, { fit: 'cover' }).webp({ quality: 84 }).toBuffer();
    const storagePath = `${restaurantId}/menu/${filename.replace(/\.png$/i, '.webp')}`;
    must(await db.storage.from('media').upload(storagePath, buffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), `upload ${filename}`);
    uploadedPaths.push(storagePath);
    imageUrls[key] = db.storage.from('media').getPublicUrl(storagePath).data.publicUrl;
  }

  const itemRows = items.map((item, index) => ({
    restaurant_id: restaurantId,
    category_id: categoryId(categories.find((category) => category.key === item.category).name),
    name: item.name,
    description: item.description,
    price: item.price,
    dietary: 'veg',
    is_available: true,
    is_popular: Boolean(item.popular),
    spice_level: item.spice ?? null,
    prep_minutes: item.prep,
    sort_order: index + 1,
    image_url: imageUrls[Object.keys(assets).find((key) => assets[key] === item.image)],
    translations: {
      hi: { name: item.hi, description: item.descriptionHi },
      gu: { name: item.gu, description: item.descriptionGu },
    },
    options: [],
    badges: item.popular ? ['must_try'] : [],
  }));
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const logoBuffer = await sharp(path.join(ASSETS, assets.logo)).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  const logoPath = `${restaurantId}/brand/logo.webp`;
  must(await db.storage.from('media').upload(logoPath, logoBuffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), 'upload logo');
  uploadedPaths.push(logoPath);
  const logoUrl = db.storage.from('media').getPublicUrl(logoPath).data.publicUrl;
  must(await db.from('restaurants').update({ logo_url: logoUrl }).eq('id', restaurantId), 'save logo');

  const guestUrl = `https://www.restonu.in/r/${RESTAURANT.slug}?menu=v2`;
  const onboardingPath = path.join(ROOT, 'onboarding', 'customer-onboarding.csv');
  const headers = ['restaurant_id', 'restaurant_name', 'slug', 'owner_login_id', 'owner_password', 'plan', 'contact_phone', 'city', 'address', 'status', 'guest_menu_url'];
  const row = [restaurantId, RESTAURANT.name, RESTAURANT.slug, MOBILE, ownerPassword, RESTAURANT.plan, MOBILE, RESTAURANT.city, RESTAURANT.address, 'active', guestUrl];
  fs.mkdirSync(path.dirname(onboardingPath), { recursive: true });
  fs.writeFileSync(onboardingPath, `${headers.map(csv).join(',')}\r\n${row.map(csv).join(',')}\r\n`, 'utf8');
  console.log(JSON.stringify({ restaurantId, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, guestUrl, dishes: items.length, languages: ['en', 'hi', 'gu'], logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) {
    await db.from('restaurants').delete().eq('id', restaurantId);
  }
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await db.storage.from('media').remove(uploadedPaths);
  throw error;
}
