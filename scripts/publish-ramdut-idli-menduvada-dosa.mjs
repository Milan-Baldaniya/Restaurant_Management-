#!/usr/bin/env node
// One-time onboarding for Ramdut Idli Menduvada Dosa.
// Existing transparent menu assets are reused. Only missing food visuals are
// uploaded once to shared/menu so future food-court stalls can reuse them.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8 } from 'fflate';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'ramdut-assets', 'webp');
const MOBILE = '9374708246';
const CACHE_VERSION = 'ramdut-idli-menduvada-dosa-20261216-r1';
const RESTAURANT = {
  name: 'Ramdut Idli Menduvada Dosa',
  slug: 'ramdut-idli-menduvada-dosa',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395011',
};

const PATEL_DOSA_ID = '7ed48488-f225-4335-a3e7-3397289df34d';
const DEV_CHEESE_ALOOPURI_ID = '30f32443-3b11-4769-ad29-961efa2981d9';

const categories = [
  { key: 'idli-vada', name: 'Idli & Vada', gu: 'ઈડલી અને વડા', hi: 'इडली और वड़ा', icon: 'restaurant' },
  { key: 'paper-dosa', name: 'Paper Dosa', gu: 'પેપર ઢોસા', hi: 'पेपर डोसा', icon: 'dinner_dining' },
  { key: 'masala-dosa', name: 'Masala Dosa', gu: 'મસાલા ઢોસા', hi: 'मसाला डोसा', icon: 'restaurant' },
  { key: 'special-dosa', name: 'Special Dosa', gu: 'સ્પેશિયલ ઢોસા', hi: 'स्पेशल डोसा', icon: 'set_meal' },
  { key: 'mysore-ghotala', name: 'Mysore & Ghotala', gu: 'મૈસુર અને ઘોટાળો', hi: 'मैसूर और घोटाला', icon: 'lunch_dining' },
  { key: 'sandwich-sides', name: 'Sandwich & Sides', gu: 'સેન્ડવિચ અને સાઇડ્સ', hi: 'सैंडविच और साइड्स', icon: 'bakery_dining' },
  { key: 'drinks', name: 'Drinks', gu: 'પીણાં', hi: 'पेय', icon: 'local_drink' },
];

const sizeOption = {
  id: 'size',
  name: { en: 'Size', hi: 'साइज़', gu: 'કદ' },
  kind: 'single',
  min: 1,
  max: 1,
  choices: [
    { id: 'small', name: { en: 'Small', hi: 'छोटी', gu: 'નાની' }, delta: 0, available: true, isDefault: true },
    { id: 'large', name: { en: 'Large', hi: 'बड़ी', gu: 'મોટી' }, delta: 10, available: true, isDefault: false },
  ],
};

const dish = (category, name, gu, hi, price, image, description, descriptionHi, descriptionGu, extra = {}) => ({
  category,
  name,
  gu,
  hi,
  price,
  image,
  description,
  descriptionHi,
  descriptionGu,
  dietary: 'veg',
  isAvailable: true,
  prep: extra.prep ?? 10,
  spice: extra.spice ?? null,
  popular: Boolean(extra.popular),
  options: extra.options ? [extra.options] : [],
});

const dishes = [
  dish('idli-vada', 'Idli', 'ઈડલી', 'इडली', 40, 'idli-sambar.webp', 'Soft steamed idlis served with sambar and coconut chutney.', 'सांभर और नारियल चटनी के साथ नरम भाप में पकी इडली।', 'સાંભાર અને નાળિયેરની ચટણી સાથે નરમ વરાળમાં બાફેલી ઈડલી.', { popular: true }),
  dish('idli-vada', 'Medu Vada', 'મેંદુ વડા', 'मेंदु वडा', 40, 'medu-vada.webp', 'Crisp, airy medu vadas served with sambar and coconut chutney.', 'सांभर और नारियल चटनी के साथ कुरकुरे, हल्के मेंदु वड़े।', 'સાંભાર અને નાળિયેરની ચટણી સાથે કરકરા, હળવા મેંદુ વડા.', { popular: true }),

  dish('paper-dosa', 'Butter Paper Dosa', 'બટર પેપર ઢોસા', 'बटर पेपर डोसा', 30, 'reuse:masala-dosa', 'Thin crisp paper dosa finished with butter and fresh chutneys.', 'मक्खन और ताज़ी चटनी के साथ पतला कुरकुरा पेपर डोसा।', 'બટર અને તાજી ચટણી સાથે પાતળો કરકરો પેપર ઢોસો.'),
  dish('paper-dosa', 'Cheese Butter Paper Dosa', 'ચીઝ બટર પેપર ઢોસા', 'चीज़ बटर पेपर डोसा', 50, 'reuse:cheese-paper-dosa', 'Crisp butter paper dosa topped with melted cheese.', 'पिघले हुए चीज़ से सजा कुरकुरा बटर पेपर डोसा।', 'પિગળેલા ચીઝ સાથે કરકરો બટર પેપર ઢોસો.'),

  dish('masala-dosa', 'Masala Dosa', 'મસાલા ઢોસા', 'मसाला डोसा', 50, 'reuse:masala-dosa', 'Crisp dosa filled with classic potato masala.', 'क्लासिक आलू मसाला से भरा कुरकुरा डोसा।', 'ક્લાસિક બટેટાના મસાલાથી ભરેલો કરકરો ઢોસો.', { popular: true }),
  dish('masala-dosa', 'Cheese Masala Dosa', 'ચીઝ મસાલા ઢોસા', 'चीज़ मसाला डोसा', 60, 'reuse:cheese-paper-dosa', 'Masala dosa finished with melted cheese.', 'मसाला डोसा, ऊपर से पिघले चीज़ के साथ।', 'મસાલા ઢોસા, ઉપરથી પિગળેલા ચીઝ સાથે.'),
  dish('masala-dosa', 'Schezwan Masala Dosa', 'શેઝવાન મસાલા ઢોસા', 'शेज़वान मसाला डोसा', 50, 'reuse:masala-dosa', 'Crisp masala dosa with a spicy Schezwan twist.', 'तीखे शेज़वान स्वाद वाला कुरकुरा मसाला डोसा।', 'તીખા શેઝવાન સ્વાદ સાથેનો કરકરો મસાલા ઢોસો.', { spice: 3 }),
  dish('masala-dosa', 'Cheese Schezwan Masala Dosa', 'ચીઝ શેઝવાન મસાલા ઢોસા', 'चीज़ शेज़वान मसाला डोसा', 60, 'reuse:cheese-paper-dosa', 'Schezwan masala dosa with melted cheese.', 'पिघले चीज़ वाला शेज़वान मसाला डोसा।', 'પિગળેલા ચીઝ સાથેનો શેઝવાન મસાલા ઢોસો.', { spice: 3 }),
  dish('masala-dosa', 'Veg Masala Dosa', 'વેજ મસાલા ઢોસા', 'वेज मसाला डोसा', 60, 'reuse:masala-dosa', 'Masala dosa with a fresh mixed vegetable filling.', 'ताज़ी मिली-जुली सब्ज़ियों की फिलिंग वाला मसाला डोसा।', 'તાજા મિક્સ શાકભાજીના ભરાવણ સાથેનો મસાલા ઢોસો.'),
  dish('masala-dosa', 'Cheese Veg Masala Dosa', 'ચીઝ વેજ મસાલા ઢોસા', 'चीज़ वेज मसाला डोसा', 100, 'reuse:cheese-paper-dosa', 'Mixed vegetable masala dosa finished with cheese.', 'चीज़ के साथ मिली-जुली सब्ज़ियों वाला मसाला डोसा।', 'ચીઝ સાથે મિક્સ શાકભાજીનો મસાલા ઢોસો.'),

  dish('special-dosa', 'Aloo Palak Dosa', 'આલુ પાલક ઢોસા', 'आलू पालक डोसा', 80, 'reuse:palak-paneer-masala-dosa', 'Crisp dosa with spiced potato and spinach filling.', 'मसालेदार आलू और पालक की फिलिंग वाला डोसा।', 'મસાલેદાર બટેટા અને પાલકના ભરાવણ સાથેનો ઢોસો.'),
  dish('special-dosa', 'Palak Paneer Dosa', 'પાલક પનીર ઢોસા', 'पालक पनीर डोसा', 80, 'reuse:palak-paneer-masala-dosa', 'Crisp dosa filled with creamy spinach and paneer.', 'क्रीमी पालक और पनीर की फिलिंग वाला डोसा।', 'ક્રીમી પાલક અને પનીરના ભરાવણ સાથેનો ઢોસો.', { popular: true }),
  dish('special-dosa', 'Aloo Palak Cheese Dosa', 'આલુ પાલક ચીઝ ઢોસા', 'आलू पालक चीज़ डोसा', 100, 'reuse:palak-paneer-masala-dosa', 'Aloo palak dosa finished with melted cheese.', 'आलू पालक डोसा, ऊपर से पिघले चीज़ के साथ।', 'આલુ પાલક ઢોસો, ઉપરથી પિગળેલા ચીઝ સાથે.'),
  dish('special-dosa', 'Palak Paneer Cheese Dosa', 'પાલક પનીર ચીઝ ઢોસા', 'पालक पनीर चीज़ डोसा', 120, 'reuse:palak-paneer-masala-dosa', 'Palak paneer dosa finished with melted cheese.', 'पालक पनीर डोसा, ऊपर से पिघले चीज़ के साथ।', 'પાલક પનીર ઢોસો, ઉપરથી પિગળેલા ચીઝ સાથે.'),
  dish('special-dosa', 'Jeeni Roll Dosa', 'જીની રોલ ઢોસા', 'जीनी रोल डोसा', 120, 'reuse:masala-dosa', 'Rolled dosa with a savoury filling and fresh chutneys.', 'सेवरी फिलिंग और ताज़ी चटनी वाला रोल्ड डोसा।', 'સેવરી ભરાવણ અને તાજી ચટણી સાથેનો રોલ ઢોસો.'),
  dish('special-dosa', 'Ramdut Special Dosa', 'રામદૂત સ્પેશિયલ ઢોસા', 'रामदूत स्पेशल डोसा', 140, 'reuse:gotalo-dosa', 'Ramdut’s loaded special dosa with a generous mixed filling.', 'रमदूत का भरपूर मिक्स फिलिंग वाला स्पेशल डोसा।', 'રામદૂતનો ભરપૂર મિક્સ ભરાવણવાળો સ્પેશિયલ ઢોસો.', { popular: true }),

  dish('mysore-ghotala', 'Butter Mysore Dosa', 'બટર મૈસુર ઢોસા', 'बटर मैसूर डोसा', 80, 'reuse:mysore-dosa', 'Mysore dosa spread with spicy red chutney and butter.', 'तीखी लाल चटनी और मक्खन वाला मैसूर डोसा।', 'તીખી લાલ ચટણી અને બટર સાથેનો મૈસુર ઢોસો.'),
  dish('mysore-ghotala', 'Cheese Mysore Dosa', 'ચીઝ મૈસુર ઢોસા', 'चीज़ मैसूर डोसा', 130, 'reuse:cheese-mysore-dosa', 'Mysore dosa finished with melted cheese.', 'पिघले चीज़ के साथ मैसूर डोसा।', 'પિગળેલા ચીઝ સાથેનો મૈસુર ઢોસો.', { popular: true }),
  dish('mysore-ghotala', 'Ghotala Dosa', 'ઘોટાળો ઢોસો', 'घोटाला डोसा', 150, 'reuse:gotalo-dosa', 'Loaded ghotala dosa with a rich mixed vegetable and cheese filling.', 'मिक्स सब्ज़ी और चीज़ की भरपूर फिलिंग वाला घोटाला डोसा।', 'મિક્સ શાકભાજી અને ચીઝના ભરપૂર ભરાવણ સાથેનો ઘોટાળો ઢોસો.', { popular: true }),

  dish('sandwich-sides', 'Dosa Sandwich', 'ઢોસા સેન્ડવિચ', 'डोसा सैंडविच', 40, 'dosa-sandwich.webp', 'Toasted dosa sandwich with spiced potato and vegetables.', 'मसालेदार आलू और सब्ज़ियों वाला टोस्टेड डोसा सैंडविच।', 'મસાલેદાર બટેટા અને શાકભાજી સાથેનો ટોસ્ટેડ ઢોસા સેન્ડવિચ.'),
  dish('sandwich-sides', 'Cheese Dosa Sandwich', 'ચીઝ ઢોસા સેન્ડવિચ', 'चीज़ डोसा सैंडविच', 60, 'dosa-sandwich.webp', 'Toasted dosa sandwich with a warm cheesy vegetable filling.', 'गरम चीज़ी सब्ज़ी फिलिंग वाला टोस्टेड डोसा सैंडविच।', 'ગરમ ચીઝી શાકભાજીના ભરાવણ સાથેનો ટોસ્ટેડ ઢોસા સેન્ડવિચ.'),
  dish('sandwich-sides', 'Thepla (1 pc)', 'થેપલો (૧ નંગ)', 'थेपला (1 पीस)', 12, 'thepla.webp', 'Soft Gujarati methi thepla served with yogurt.', 'दही के साथ नरम गुजराती मेथी थेपला।', 'દહીં સાથેનો નરમ ગુજરાતી મેથી થેપલો.'),
  dish('sandwich-sides', 'Sukhi Bhaji', 'સૂકી ભાજી', 'सूखी भाजी', 40, 'sukhi-bhaji.webp', 'Dry spiced potato and peas bhaji with coriander.', 'धनिया के साथ सूखी मसालेदार आलू-मटर भाजी।', 'ધાણિયા સાથે સૂકી મસાલેદાર બટેટા-વટાણાની ભાજી.'),
  dish('sandwich-sides', 'Dahi', 'દહીં', 'दही', 25, 'dahi.webp', 'Chilled plain dahi with a light roasted cumin garnish.', 'हल्के भुने जीरे के साथ ठंडी सादी दही।', 'હળવા શેકેલા જીરા સાથે ઠંડુ સાદું દહીં.'),

  dish('drinks', 'Water Bottle', 'પાણીની બોટલ', 'पानी की बोतल', 10, 'reuse:water-bottle', 'Sealed drinking water bottle.', 'सीलबंद पीने के पानी की बोतल।', 'સીલબંધ પીવાના પાણીની બોટલ.', { options: sizeOption }),
  dish('drinks', 'Cold Drink', 'કોલ્ડ્રિંક', 'कोल्ड ड्रिंक', 20, 'reuse:cold-drink', 'Chilled soft drink.', 'ठंडा सॉफ्ट ड्रिंक।', 'ઠંડુ સોફ્ટ ડ્રિંક.'),
  dish('drinks', 'Masala Chhas', 'મસાલા છાસ', 'मसाला छाछ', 20, 'masala-chhas.webp', 'Refreshing spiced Gujarati buttermilk with cumin and coriander.', 'जीरा और धनिया वाली ताज़ी मसाला छाछ।', 'જીરા અને ધાણિયા સાથેની તાજી મસાલા છાસ.'),
];

const newSharedAssets = {
  'idli-sambar.webp': 'shared/menu/ramdut-idli-sambar.webp',
  'medu-vada.webp': 'shared/menu/ramdut-medu-vada.webp',
  'dosa-sandwich.webp': 'shared/menu/ramdut-dosa-sandwich.webp',
  'thepla.webp': 'shared/menu/ramdut-thepla.webp',
  'sukhi-bhaji.webp': 'shared/menu/ramdut-sukhi-bhaji.webp',
  'dahi.webp': 'shared/menu/ramdut-dahi.webp',
  'masala-chhas.webp': 'shared/menu/ramdut-masala-chhas.webp',
};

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

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { value += '"'; i += 1; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (!quoted && char === ',') { row.push(value); value = ''; continue; }
    if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      if (row.length || value) { row.push(value); rows.push(row); }
      row = []; value = ''; continue;
    }
    value += char;
  }
  if (row.length || value) { row.push(value); rows.push(row); }
  return rows;
}

function xml(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function excelColumn(number) {
  let out = '';
  let n = number;
  while (n > 0) { const remainder = (n - 1) % 26; out = String.fromCharCode(65 + remainder) + out; n = Math.floor((n - 1) / 26); }
  return out;
}

function writeOnboardingXlsx(rows, filePath) {
  const sheetRows = rows.map((row, rowIndex) => `<row r="${rowIndex + 1}">${row.map((value, columnIndex) => `<c r="${excelColumn(columnIndex + 1)}${rowIndex + 1}" t="inlineStr"><is><t>${xml(value)}</t></is></c>`).join('')}</row>`).join('');
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    'xl/workbook.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Customer Onboarding" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/worksheets/sheet1.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`),
  };
  fs.writeFileSync(filePath, Buffer.from(zipSync(files)));
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');
for (const file of Object.keys(newSharedAssets)) if (!fs.existsSync(path.join(ASSET_DIR, file))) throw new Error(`Missing asset: ${file}`);

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const media = db.storage.from('media');
const publicUrl = (storagePath) => `${media.getPublicUrl(storagePath).data.publicUrl}?v=${CACHE_VERSION}`;
let restaurantId = null;
let userId = null;
const createdSharedPaths = [];

try {
  const existing = must(await db.from('restaurants').select('id').eq('slug', RESTAURANT.slug).maybeSingle(), 'check slug');
  if (existing) throw new Error(`Restaurant slug already exists: ${RESTAURANT.slug}`);

  const syntheticEmail = `mobile-${MOBILE}@phone.restaurant.local`;
  const { data: userPage, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error(`check mobile account: ${usersError.message}`);
  if ((userPage?.users ?? []).some((user) => user.email?.toLowerCase() === syntheticEmail)) throw new Error(`Mobile account already exists: ${MOBILE}`);

  const sourceDrinksRestaurant = must(await db.from('restaurants').select('id').eq('slug', 'mr-ghughra-wala').maybeSingle(), 'find reusable drink source');
  if (!sourceDrinksRestaurant) throw new Error('Reusable drink source restaurant was not found.');
  const sourceDrinks = must(await db.from('menu_items').select('name,image_url').eq('restaurant_id', sourceDrinksRestaurant.id).in('name', ['Cold Drink', 'Chhas']), 'find reusable drink images');
  const reusableDrinks = Object.fromEntries(sourceDrinks.map((row) => [row.name, row.image_url]));
  if (!reusableDrinks['Cold Drink']) throw new Error('Reusable cold drink image was not found.');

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

  must(await db.from('tables').insert([{ restaurant_id: restaurantId, table_number: 1 }, { restaurant_id: restaurantId, table_number: 2 }]), 'create tables');
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurantId, p_plan: RESTAURANT.plan }), 'apply free plan');
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: RESTAURANT.address }).eq('restaurant_id', restaurantId), 'save contact');

  const ownerPassword = `Rmd-${crypto.randomBytes(10).toString('base64url')}`;
  const owner = must(await db.auth.admin.createUser({ email: syntheticEmail, password: ownerPassword, email_confirm: true }), 'create owner account');
  userId = owner.user.id;
  must(await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: userId, p_email: null, p_name: RESTAURANT.name, p_role: 'owner', p_invited_by: null, p_mobile: MOBILE }), 'add owner');

  const categoryRows = must(await db.from('categories').insert(categories.map((category, index) => ({
    restaurant_id: restaurantId,
    name: category.name,
    sort_order: index + 1,
    icon: category.icon,
    translations: { hi: { name: category.hi }, gu: { name: category.gu } },
  }))).select('id,name'), 'create categories');
  const categoryId = (key) => categoryRows.find((row) => row.name === categories.find((category) => category.key === key).name).id;

  const imageUrls = {};
  for (const [filename, storagePath] of Object.entries(newSharedAssets)) {
    const existingAsset = must(await media.list('shared/menu', { search: path.basename(storagePath), limit: 100 }), `check shared asset ${filename}`);
    if (!existingAsset.some((row) => row.name === path.basename(storagePath))) {
      const buffer = fs.readFileSync(path.join(ASSET_DIR, filename));
      must(await media.upload(storagePath, buffer, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' }), `upload shared asset ${filename}`);
      createdSharedPaths.push(storagePath);
    }
    imageUrls[filename] = publicUrl(storagePath);
  }

  const reuse = {
    'masala-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/masala-dosa.webp`),
    'cheese-paper-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/cheese-paper-dosa.webp`),
    'palak-paneer-masala-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/palak-paneer-masala-dosa.webp`),
    'mysore-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/mysore-dosa.webp`),
    'cheese-mysore-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/cheese-mysore-dosa.webp`),
    'gotalo-dosa': publicUrl(`${PATEL_DOSA_ID}/menu/gotalo-dosa.webp`),
    'water-bottle': publicUrl(`${DEV_CHEESE_ALOOPURI_ID}/menu/water-bottle.webp`),
    'cold-drink': reusableDrinks['Cold Drink'],
  };

  const itemRows = dishes.map((item, index) => {
    const imageUrl = item.image.startsWith('reuse:') ? reuse[item.image.slice(6)] : imageUrls[item.image];
    if (!imageUrl) throw new Error(`Missing image mapping for ${item.name}: ${item.image}`);
    return {
      restaurant_id: restaurantId,
      category_id: categoryId(item.category),
      name: item.name,
      description: item.description,
      price: item.price,
      dietary: item.dietary,
      is_available: item.isAvailable,
      is_popular: item.popular,
      spice_level: item.spice,
      prep_minutes: item.prep,
      sort_order: index + 1,
      image_url: imageUrl,
      translations: { hi: { name: item.hi, description: item.descriptionHi }, gu: { name: item.gu, description: item.descriptionGu } },
      options: item.options,
      badges: item.popular ? ['must_try'] : [],
    };
  });
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const guestUrl = `https://www.restonu.in/r/${RESTAURANT.slug}?menu=v2`;
  const onboardingPath = path.join(ROOT, 'onboarding', 'customer-onboarding.csv');
  const headers = ['restaurant_id', 'restaurant_name', 'slug', 'owner_login_id', 'owner_password', 'plan', 'contact_phone', 'city', 'address', 'status', 'guest_menu_url'];
  const row = [restaurantId, RESTAURANT.name, RESTAURANT.slug, MOBILE, ownerPassword, RESTAURANT.plan, MOBILE, RESTAURANT.city, RESTAURANT.address, 'active', guestUrl];
  fs.mkdirSync(path.dirname(onboardingPath), { recursive: true });
  if (!fs.existsSync(onboardingPath)) fs.writeFileSync(onboardingPath, `${headers.map(csv).join(',')}\r\n`, 'utf8');
  fs.appendFileSync(onboardingPath, `${row.map(csv).join(',')}\r\n`, 'utf8');
  writeOnboardingXlsx(parseCsv(fs.readFileSync(onboardingPath, 'utf8')), path.join(ROOT, 'onboarding', 'customer-onboarding.xlsx'));

  console.log(JSON.stringify({ restaurantId, name: RESTAURANT.name, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, plan: RESTAURANT.plan, tables: 2, guestUrl, dishes: dishes.length, categories: categories.length, languages: ['en', 'hi', 'gu'], generatedAssets: Object.keys(newSharedAssets), reusedAssetFamilies: ['dosa', 'cold drink', 'water bottle'] }, null, 2));
} catch (error) {
  if (userId) await db.auth.admin.deleteUser(userId);
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (createdSharedPaths.length) await media.remove(createdSharedPaths);
  throw error;
}
