#!/usr/bin/env node
// One-time onboarding for Patel Dosa. Generated assets are kept in
// tmp/patel-dosa-assets/ and credentials are written only to ignored files.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'tmp', 'patel-dosa-assets');
const MOBILE = '8200355117';
const RESTAURANT = {
  name: 'Patel Dosa',
  slug: 'patel-dosa',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395011',
};

const assets = [
  'logo-generated.png',
  'college-bhel.png', 'kachori-bhel.png',
  'green-chili-pav.png',
  'sev-alupuri.png', 'schezwan-alupuri.png', 'cheese-alupuri.png',
  'masala-dosa.png', 'garlic-paper-dosa.png', 'cheese-paper-dosa.png', 'chocolate-paper-dosa.png',
  'mysore-dosa.png', 'paneer-mysore-dosa.png', 'cheese-mysore-dosa.png', 'gotalo-dosa.png',
  'palak-paneer-masala-dosa.png', 'paneer-dosa.png',
];

// These overlap with the reusable black-dish assets already generated for the first restaurant.
// Keep one shared copy instead of uploading a second tenant-scoped copy.
const sharedAssets = {
  'ghughra-regular.png': 'shared/menu/ghughra-regular.webp',
  'ghughra-schezwan.png': 'shared/menu/ghughra-schezwan.webp',
  'ghughra-cheese.png': 'shared/menu/ghughra-cheese.webp',
  'masala-pav.png': 'shared/menu/masala-pav.webp',
  'cheese-masala-pav.png': 'shared/menu/cheese-masala-pav.webp',
};

const categories = [
  { key: 'bhel', name: 'Bhel', gu: 'ભેલ', hi: 'भेल', icon: 'restaurant' },
  { key: 'ghughra', name: 'Ghughra', gu: 'ઘુઘરા', hi: 'घुघरा', icon: 'lunch_dining' },
  { key: 'pav', name: 'Pav', gu: 'પાંઉ', hi: 'पाव', icon: 'bakery_dining' },
  { key: 'aloo-puri', name: 'Aloo Puri', gu: 'આલુપુરી', hi: 'आलूपुरी', icon: 'ramen_dining' },
  { key: 'paper-dosa', name: 'Paper Dosa', gu: 'પેપર ઢોસા', hi: 'पेपर डोसा', icon: 'restaurant' },
  { key: 'mysore-dosa', name: 'Mysore Dosa', gu: 'મૈસુર ઢોસા', hi: 'मैसूर डोसा', icon: 'set_meal' },
  { key: 'fancy-dosa', name: 'Fancy Dosa', gu: 'ફેન્સી ઢોસા', hi: 'फैंसी डोसा', icon: 'dinner_dining' },
];

const item = (category, name, gu, hi, price, image, extra = {}) => ({
  category, name, gu, hi, price, image,
  description: `${name} with fresh ingredients and Patel Dosa street-food flavour.`,
  descriptionHi: `${hi} ताज़ी सामग्री और पटेल डोसा के चटपटे स्वाद के साथ।`,
  descriptionGu: `${gu} તાજી સામગ્રી અને પટેલ ઢોસાના ચટપટા સ્વાદ સાથે.`,
  dietary: 'veg',
  isAvailable: true,
  prep: extra.prep ?? 12,
  spice: extra.spice ?? 1,
  popular: Boolean(extra.popular),
});

const items = [
  item('bhel', 'Collegeyan Bhel', 'કોલેજિયન ભેલ', 'कॉलेजियन भेल', 50, 'college-bhel.png', { popular: true }),
  item('bhel', 'Karari Bhel', 'કરારી ભેલ', 'करारी भेल', 40, 'college-bhel.png'),
  item('bhel', 'Dhanawali Bhel', 'ધાણાવાળી ભેલ', 'धनिया वाली भेल', 40, 'college-bhel.png'),
  item('bhel', 'Kachori Bhel', 'કચોરી ભેલ', 'कचौरी भेल', 40, 'kachori-bhel.png', { popular: true }),
  item('bhel', 'Wafer Chutney', 'વેફર ચટણી', 'वेफर चटनी', 30, 'college-bhel.png'),
  item('bhel', 'Cheese Papdi', 'ચીઝ પાપડી', 'चीज़ पापड़ी', 40, 'cheese-alupuri.png'),
  item('bhel', 'Papdi Chaat', 'પાપડી ચાટ', 'पापड़ी चाट', 40, 'sev-alupuri.png', { popular: true }),

  item('ghughra', 'Ghughra', 'ઘુઘરા', 'घुघरा', 40, 'ghughra-regular.png', { popular: true }),
  item('ghughra', 'Schezwan Ghughra', 'સેઝવાન ઘુઘરા', 'शेज़वान घुघरा', 50, 'ghughra-schezwan.png', { spice: 3 }),
  item('ghughra', 'Mayonnaise Ghughra', 'માયોનીઝ ઘુઘરા', 'मेयोनीज़ घुघरा', 60, 'ghughra-regular.png'),
  item('ghughra', 'Peri Peri Ghughra', 'પેરી પેરી ઘુઘરા', 'पेरी पेरी घुघरा', 50, 'ghughra-schezwan.png', { spice: 3 }),
  item('ghughra', 'Dahi Ghughra', 'દહીં ઘુઘરા', 'दही घुघरा', 50, 'ghughra-regular.png'),
  item('ghughra', 'Cheese Ghughra', 'ચીઝ ઘુઘરા', 'चीज़ घुघरा', 70, 'ghughra-cheese.png', { popular: true }),
  item('ghughra', 'Cheese Schezwan Ghughra', 'ચીઝ સેઝવાન ઘુઘરા', 'चीज़ शेज़वान घुघरा', 80, 'ghughra-schezwan.png', { spice: 3, popular: true }),

  item('pav', 'Masala Pav', 'મસાલા પાંઉ', 'मसाला पाव', 30, 'masala-pav.png', { popular: true }),
  item('pav', 'Katka Masala Pav', 'કટકા મસાલા પાંઉ', 'कटका मसाला पाव', 40, 'masala-pav.png'),
  item('pav', 'Green Chilli Masala Pav', 'લીલું મરચી મસાલા પાંઉ', 'हरी मिर्च मसाला पाव', 40, 'green-chili-pav.png', { spice: 3 }),
  item('pav', 'Cheese Masala Pav', 'ચીઝ મસાલા પાંઉ', 'चीज़ मसाला पाव', 50, 'cheese-masala-pav.png', { popular: true }),
  item('pav', 'Cheese Katka Masala Pav', 'ચીઝ કટકા મસાલા પાંઉ', 'चीज़ कटका मसाला पाव', 60, 'cheese-masala-pav.png'),
  item('pav', 'Cheese Green Chilli Masala Pav', 'ચીઝ લીલું મરચી મસાલા પાંઉ', 'चीज़ हरी मिर्च मसाला पाव', 60, 'green-chili-pav.png', { spice: 3 }),

  item('aloo-puri', 'Sev Aloo Puri (Small)', 'સેવ આલુપુરી (નાની)', 'सेव आलूपुरी (छोटी)', 30, 'sev-alupuri.png'),
  item('aloo-puri', 'Sev Aloo Puri (Large)', 'સેવ આલુપુરી (મોટી)', 'सेव आलूपुरी (बड़ी)', 40, 'sev-alupuri.png', { popular: true }),
  item('aloo-puri', 'Papdi Aloo Puri (Small)', 'પાપડી આલુપુરી (નાની)', 'पापड़ी आलूपुरी (छोटी)', 30, 'sev-alupuri.png'),
  item('aloo-puri', 'Papdi Aloo Puri (Large)', 'પાપડી આલુપુરી (મોટી)', 'पापड़ी आलूपुरी (बड़ी)', 40, 'sev-alupuri.png'),
  item('aloo-puri', 'Schezwan Aloo Puri (Small)', 'સેઝવાન આલુપુરી (નાની)', 'शेज़वान आलूपुरी (छोटी)', 40, 'schezwan-alupuri.png', { spice: 3 }),
  item('aloo-puri', 'Schezwan Aloo Puri (Large)', 'સેઝવાન આલુપુરી (મોટી)', 'शेज़वान आलूपुरी (बड़ी)', 50, 'schezwan-alupuri.png', { spice: 3 }),
  item('aloo-puri', 'Mayonnaise Aloo Puri (Small)', 'માયોનીઝ આલુપુરી (નાની)', 'मेयोनीज़ आलूपुरी (छोटी)', 40, 'sev-alupuri.png'),
  item('aloo-puri', 'Mayonnaise Aloo Puri (Large)', 'માયોનીઝ આલુપુરી (મોટી)', 'मेयोनीज़ आलूपुरी (बड़ी)', 50, 'sev-alupuri.png'),
  item('aloo-puri', 'Tandoori Mayonnaise Aloo Puri (Small)', 'તંદૂરી માયોનીઝ આલુપુરી (નાની)', 'तंदूरी मेयोनीज़ आलूपुरी (छोटी)', 40, 'cheese-alupuri.png', { spice: 2 }),
  item('aloo-puri', 'Tandoori Mayonnaise Aloo Puri (Large)', 'તંદૂરી માયોનીઝ આલુપુરી (મોટી)', 'तंदूरी मेयोनीज़ आलूपुरी (बड़ी)', 50, 'cheese-alupuri.png', { spice: 2 }),
  item('aloo-puri', 'Cheese Aloo Puri (Small)', 'ચીઝ આલુપુરી (નાની)', 'चीज़ आलूपुरी (छोटी)', 50, 'cheese-alupuri.png', { popular: true }),
  item('aloo-puri', 'Cheese Aloo Puri (Large)', 'ચીઝ આલુપુરી (મોટી)', 'चीज़ आलूपुरी (बड़ी)', 60, 'cheese-alupuri.png', { popular: true }),
  item('aloo-puri', 'Cheese Schezwan Aloo Puri (Small)', 'ચીઝ સેઝવાન આલુપુરી (નાની)', 'चीज़ शेज़वान आलूपुरी (छोटी)', 60, 'schezwan-alupuri.png', { spice: 3 }),
  item('aloo-puri', 'Cheese Schezwan Aloo Puri (Large)', 'ચીઝ સેઝવાન આલુપુરી (મોટી)', 'चीज़ शेज़वान आलूपुरी (बड़ी)', 80, 'schezwan-alupuri.png', { spice: 3 }),
  item('aloo-puri', 'Cheese Tandoori Mayonnaise Aloo Puri (Small)', 'ચીઝ તંદૂરી માયોનીઝ આલુપુરી (નાની)', 'चीज़ तंदूरी मेयोनीज़ आलूपुरी (छोटी)', 60, 'cheese-alupuri.png', { spice: 2 }),
  item('aloo-puri', 'Cheese Tandoori Mayonnaise Aloo Puri (Large)', 'ચીઝ તંદૂરી માયોનીઝ આલુપુરી (મોટી)', 'चीज़ तंदूरी मेयोनीज़ आलूपुरी (बड़ी)', 80, 'cheese-alupuri.png', { spice: 2 }),
  item('aloo-puri', 'Bhungla Bateta', 'ભુંગળા બટેટા', 'भूंगला बटाटा', 40, 'sev-alupuri.png', { popular: true }),

  item('paper-dosa', 'Butter Paper Dosa', 'બટર પેપર ઢોસા', 'बटर पेपर डोसा', 50, 'masala-dosa.png'),
  item('paper-dosa', 'Nylon Paper Dosa', 'નાયલોન પેપર ઢોસા', 'नायलॉन पेपर डोसा', 60, 'masala-dosa.png'),
  item('paper-dosa', 'Garlic Paper Dosa', 'ગાર્લિક પેપર ઢોસા', 'गार्लिक पेपर डोसा', 80, 'garlic-paper-dosa.png', { popular: true }),
  item('paper-dosa', 'Schezwan Paper Dosa', 'સેઝવાન પેપર ઢોસા', 'शेज़वान पेपर डोसा', 50, 'masala-dosa.png', { spice: 3 }),
  item('paper-dosa', 'Cheese Paper Dosa', 'ચીઝ પેપર ઢોસા', 'चीज़ पेपर डोसा', 60, 'cheese-paper-dosa.png', { popular: true }),
  item('paper-dosa', 'Cheese Garlic Paper Dosa', 'ચીઝ ગાર્લિક પેપર ઢોસા', 'चीज़ गार्लिक पेपर डोसा', 100, 'garlic-paper-dosa.png'),
  item('paper-dosa', 'Onion Garlic Paper Dosa', 'ઓનિયન ગાર્લિક પેપર ઢોસા', 'अनियन गार्लिक पेपर डोसा', 100, 'garlic-paper-dosa.png'),
  item('paper-dosa', 'Chocolate Paper Dosa', 'ચોકલેટ પેપર ઢોસા', 'चॉकलेट पेपर डोसा', 100, 'chocolate-paper-dosa.png'),

  item('mysore-dosa', 'Mysore Dosa', 'મૈસુર ઢોસા', 'मैसूर डोसा', 100, 'mysore-dosa.png', { popular: true }),
  item('mysore-dosa', 'Butter Mysore Dosa', 'બટર મૈસુર ઢોસા', 'बटर मैसूर डोसा', 120, 'mysore-dosa.png'),
  item('mysore-dosa', 'Paneer Mysore Dosa', 'પનીર મૈસુર ઢોસા', 'पनीर मैसूर डोसा', 130, 'paneer-mysore-dosa.png', { popular: true }),
  item('mysore-dosa', 'Paneer Churma Mysore Dosa', 'પનીર ચુરમા મૈસુર ઢોસા', 'पनीर चूरमा मैसूर डोसा', 150, 'paneer-mysore-dosa.png'),
  item('mysore-dosa', 'Cheese Mysore Dosa', 'ચીઝ મૈસુર ઢોસા', 'चीज़ मैसूर डोसा', 140, 'cheese-mysore-dosa.png'),
  item('mysore-dosa', 'Cheese Paneer Mysore Dosa', 'ચીઝ પનીર મૈસુર ઢોસા', 'चीज़ पनीर मैसूर डोसा', 150, 'cheese-mysore-dosa.png', { popular: true }),
  item('mysore-dosa', 'Cheese Paneer Churma Mysore Dosa', 'ચીઝ પનીર ચુરમા મૈસુર ઢોસા', 'चीज़ पनीर चूरमा मैसूर डोसा', 180, 'cheese-mysore-dosa.png'),
  item('mysore-dosa', 'Gotala Dosa', 'ગોટાળો ઢોસા', 'गोटाला डोसा', 220, 'gotalo-dosa.png', { popular: true }),
  item('mysore-dosa', 'Special Patel Mysore Dosa', 'સ્પે. પટેલ મૈસુર ઢોસા', 'स्पे. पटेल मैसूर डोसा', 250, 'gotalo-dosa.png', { popular: true }),

  item('fancy-dosa', 'Masala Dosa', 'મસાલા ઢોસા', 'मसाला डोसा', 90, 'masala-dosa.png', { popular: true }),
  item('fancy-dosa', 'Cheese Masala Dosa', 'ચીઝ મસાલા ઢોસા', 'चीज़ मसाला डोसा', 90, 'cheese-paper-dosa.png'),
  item('fancy-dosa', 'Schezwan Masala Dosa', 'સેઝવાન મસાલા ઢોસા', 'शेज़वान मसाला डोसा', 100, 'masala-dosa.png', { spice: 3 }),
  item('fancy-dosa', 'Cheese Paneer Masala Dosa', 'ચીઝ પનીર મસાલા ઢોસા', 'चीज़ पनीर मसाला डोसा', 120, 'paneer-dosa.png'),
  item('fancy-dosa', 'Jeeni Roll Dosa', 'જીની રોલ ઢોસા', 'जीनी रोल डोसा', 100, 'masala-dosa.png'),
  item('fancy-dosa', 'Palak Paneer Masala Dosa', 'પાલક પનીર મસાલા ઢોસા', 'पालक पनीर मसाला डोसा', 130, 'palak-paneer-masala-dosa.png', { popular: true }),
  item('fancy-dosa', 'Cheese Palak Paneer Masala Dosa', 'ચીઝ પાલક પનીર મસાલા ઢોસા', 'चीज़ पालक पनीर मसाला डोसा', 150, 'palak-paneer-masala-dosa.png'),
  item('fancy-dosa', 'Palak Dosa', 'પાલક ઢોસા', 'पालक डोसा', 100, 'palak-paneer-masala-dosa.png'),
  item('fancy-dosa', 'Cheese Palak Dosa', 'ચીઝ પાલક ઢોસા', 'चीज़ पालक डोसा', 130, 'palak-paneer-masala-dosa.png'),
  item('fancy-dosa', 'Paneer Dosa', 'પનીર ઢોસા', 'पनीर डोसा', 120, 'paneer-dosa.png', { popular: true }),
  item('fancy-dosa', 'Cheese Paneer Dosa', 'ચીઝ પનીર ઢોસા', 'चीज़ पनीर डोसा', 150, 'paneer-dosa.png'),
  item('fancy-dosa', 'Aloo Palak Dosa', 'આલુ પાલક ઢોસા', 'आलू पालक डोसा', 120, 'palak-paneer-masala-dosa.png'),
  item('fancy-dosa', 'Cheese Aloo Palak Dosa', 'ચીઝ આલુ પાલક ઢોસા', 'चीज़ आलू पालक डोसा', 150, 'palak-paneer-masala-dosa.png'),
  item('fancy-dosa', 'Special Masala Dosa', 'સ્પે. મસાલા ઢોસા', 'स्पे. मसाला डोसा', 100, 'gotalo-dosa.png', { popular: true }),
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

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');
for (const filename of assets) {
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

  const ownerPassword = `Ptl-${crypto.randomBytes(10).toString('base64url')}`;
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

  const imageUrls = Object.fromEntries(Object.entries(sharedAssets).map(([filename, storagePath]) => [
    filename,
    db.storage.from('media').getPublicUrl(storagePath).data.publicUrl,
  ]));
  for (const filename of assets.filter((filename) => filename !== 'logo-generated.png')) {
    const input = path.join(ASSETS, filename);
    const buffer = await sharp(input).resize(960, 960, { fit: 'cover' }).webp({ quality: 84 }).toBuffer();
    const storagePath = `${restaurantId}/menu/${filename.replace(/\.png$/i, '.webp')}`;
    must(await db.storage.from('media').upload(storagePath, buffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), `upload ${filename}`);
    uploadedPaths.push(storagePath);
    imageUrls[filename] = db.storage.from('media').getPublicUrl(storagePath).data.publicUrl;
  }

  const itemRows = items.map((dish, index) => ({
    restaurant_id: restaurantId,
    category_id: categoryId(categories.find((category) => category.key === dish.category).name),
    name: dish.name,
    description: dish.description,
    price: dish.price,
    dietary: dish.dietary,
    is_available: dish.isAvailable,
    is_popular: dish.popular,
    spice_level: dish.spice,
    prep_minutes: dish.prep,
    sort_order: index + 1,
    image_url: imageUrls[dish.image],
    translations: {
      hi: { name: dish.hi, description: dish.descriptionHi },
      gu: { name: dish.gu, description: dish.descriptionGu },
    },
    options: [],
    badges: dish.popular ? ['must_try'] : [],
  }));
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const logoBuffer = await sharp(path.join(ASSETS, 'logo-generated.png')).resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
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
  if (!fs.existsSync(onboardingPath)) fs.writeFileSync(onboardingPath, `${headers.map(csv).join(',')}\r\n`, 'utf8');
  fs.appendFileSync(onboardingPath, `${row.map(csv).join(',')}\r\n`, 'utf8');
  console.log(JSON.stringify({ restaurantId, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, guestUrl, dishes: items.length, categories: categories.length, languages: ['en', 'hi', 'gu'], logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await db.storage.from('media').remove(uploadedPaths);
  throw error;
}
