#!/usr/bin/env node
// One-time onboarding for Mr. JK Chole Kulcha.
// Distinct generated dish cutouts are uploaded once and reused by menu rows.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, strToU8 } from 'fflate';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'mr-jk-chole-assets');
const MOBILE = '9920729470';
const CACHE_VERSION = 'mrjk-20261215-r1';
const RESTAURANT = {
  name: 'Mr. JK Chole Kulcha',
  slug: 'mr-jk-chole-kulcha',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395011',
};

const localAssets = {
  logo: 'logo-generated.png',
  plain: 'plain-chole-kulcha.png',
  butter: 'butter-chole-kulcha.png',
  masala: 'masala-chole-kulcha.png',
  cheese: 'cheese-chole-kulcha.png',
  cheeseMasala: 'cheese-masala-chole-kulcha.png',
  paneer: 'paneer-chole-kulcha.png',
  extraChole: 'extra-chole.png',
  extraButter: 'extra-butter-kulcha.png',
  extraCheese: 'extra-cheese-kulcha.png',
  extraMasala: 'extra-masala-kulcha.png',
  extraCheeseMasala: 'extra-cheese-masala-kulcha.png',
};

const categories = [
  { key: 'chole-kulcha', name: 'Chole Kulcha', gu: 'છોલે કુલચા', hi: 'छोले कुलचा', icon: 'lunch_dining' },
  { key: 'drinks', name: 'Drinks', gu: 'પીણાં', hi: 'पेय', icon: 'local_drink' },
];

const dishes = [
  { category: 'chole-kulcha', name: 'Plain Chole Kulcha (Single)', gu: 'પ્લેન છોલે કુલચા (સિંગલ)', hi: 'प्लेन छोले कुलचा (सिंगल)', price: 100, asset: 'plain', description: 'Classic spicy chole with a single kulcha.', hiDescription: 'सिंगल कुलचा के साथ मसालेदार छोले।', guDescription: 'સિંગલ કુલચા સાથે મસાલેદાર છોલે.', popular: true },
  { category: 'chole-kulcha', name: 'Butter Chole Kulcha (Amul Butter)', gu: 'બટર છોલે કુલચા (અમુલ બટર)', hi: 'बटर छोले कुलचा (अमूल बटर)', price: 120, asset: 'butter', description: 'Chole kulcha made with Amul butter.', hiDescription: 'अमूल बटर में बना छोले कुलचा।', guDescription: 'અમુલ બટરમાં બનાવેલ છોલે કુલચા.', popular: true },
  { category: 'chole-kulcha', name: 'Jain Butter Chole Kulcha', gu: 'જૈન બટર છોલે કુલચા', hi: 'जैन बटर छोले कुलचा', price: 120, asset: 'butter', description: 'Jain-style butter chole kulcha.', hiDescription: 'जैन स्टाइल बटर छोले कुलचा।', guDescription: 'જૈન સ્ટાઇલ બટર છોલે કુલચા.' },
  { category: 'chole-kulcha', name: 'Masala Chole Kulcha', gu: 'મસાલા છોલે કુલચા', hi: 'मसाला छोले कुलचा', price: 150, asset: 'masala', description: 'Chole kulcha with a bold spicy masala finish.', hiDescription: 'तेज़ मसाले के स्वाद वाला छोले कुलचा।', guDescription: 'ભરપૂર મસાલેદાર સ્વાદવાળું છોલે કુલચા.', popular: true, spice: 2 },
  { category: 'chole-kulcha', name: 'Cheese Chole Kulcha', gu: 'ચીઝ છોલે કુલચા', hi: 'चीज़ छोले कुलचा', price: 150, asset: 'cheese', description: 'Chole kulcha topped with melted cheese.', hiDescription: 'पिघले हुए चीज़ से सजाया हुआ छोले कुलचा।', guDescription: 'મેલ્ટેડ ચીઝથી તૈયાર કરેલું છોલે કુલચા.', popular: true },
  { category: 'chole-kulcha', name: 'Cheese Masala Chole Kulcha', gu: 'ચીઝ મસાલા છોલે કુલચા', hi: 'चीज़ मसाला छोले कुलचा', price: 160, asset: 'cheeseMasala', description: 'Cheesy chole kulcha with extra masala.', hiDescription: 'चीज़ और अतिरिक्त मसाले वाला छोले कुलचा।', guDescription: 'ચીઝ અને વધારાના મસાલા સાથેનું છોલે કુલચા.', popular: true, spice: 2 },
  { category: 'chole-kulcha', name: 'Paneer Pieces Chole Kulcha', gu: 'પનીર ટુકડા છોલે કુલચા', hi: 'पनीर पीसेज़ छोले कुलचा', price: 160, asset: 'paneer', description: 'Chole kulcha served with paneer pieces.', hiDescription: 'पनीर के टुकड़ों के साथ परोसा गया छोले कुलचा।', guDescription: 'પનીરના ટુકડાઓ સાથે પીરસાતું છોલે કુલચા.', popular: true },
  { category: 'chole-kulcha', name: 'Extra Chole Dish', gu: 'એક્સ્ટ્રા છોલે ડિશ', hi: 'एक्स्ट्रा छोले डिश', price: 50, asset: 'extraChole', description: 'One serving of spicy chole.', hiDescription: 'मसालेदार छोले की एक सर्विंग।', guDescription: 'મસાલેદાર છોલેની એક સર્વિંગ.', spice: 2 },
  { category: 'chole-kulcha', name: 'Extra Butter Kulcha', gu: 'એક્સ્ટ્રા બટર કુલચા', hi: 'एक्स्ट्रा बटर कुलचा', price: 30, asset: 'extraButter', description: 'Extra kulcha finished with Amul butter.', hiDescription: 'अमूल बटर से तैयार एक्स्ट्रा कुलचा।', guDescription: 'અમુલ બટરથી તૈયાર કરેલું વધારાનું કુલચા.' },
  { category: 'chole-kulcha', name: 'Extra Cheese Kulcha', gu: 'એક્સ્ટ્રા ચીઝ કુલચા', hi: 'एक्स्ट्रा चीज़ कुलचा', price: 50, asset: 'extraCheese', description: 'Extra kulcha topped with cheese.', hiDescription: 'चीज़ से सजाया हुआ एक्स्ट्रा कुलचा।', guDescription: 'ચીઝથી તૈયાર કરેલું વધારાનું કુલચા.' },
  { category: 'chole-kulcha', name: 'Extra Masala Kulcha', gu: 'એક્સ્ટ્રા મસાલા કુલચા', hi: 'एक्स्ट्रा मसाला कुलचा', price: 50, asset: 'extraMasala', description: 'Extra kulcha with spicy masala.', hiDescription: 'मसालेदार स्वाद वाला एक्स्ट्रा कुलचा।', guDescription: 'મસાલેદાર સ્વાદવાળું વધારાનું કુલચા.', spice: 2 },
  { category: 'chole-kulcha', name: 'Extra Cheese Masala Kulcha', gu: 'એક્સ્ટ્રા ચીઝ મસાલા કુલચા', hi: 'एक्स्ट्रा चीज़ मसाला कुलचा', price: 60, asset: 'extraCheeseMasala', description: 'Extra kulcha with melted cheese and masala.', hiDescription: 'पिघले चीज़ और मसाले वाला एक्स्ट्रा कुलचा।', guDescription: 'મેલ્ટેડ ચીઝ અને મસાલા સાથેનું વધારાનું કુલચા.', popular: true, spice: 2 },
  { category: 'drinks', name: 'Cold Drink', gu: 'કોલ્ડ્રીંક', hi: 'कोल्ड ड्रिंक', price: 20, asset: 'shared:Cold Drink', description: 'A chilled soft drink.', hiDescription: 'ठंडा सॉफ्ट ड्रिंक।', guDescription: 'ઠંડું સોફ્ટ ડ્રિંક.' },
  { category: 'drinks', name: 'Chhas', gu: 'છાસ', hi: 'छाछ', price: 20, asset: 'shared:Chhas', description: 'Chilled salted Gujarati buttermilk.', hiDescription: 'ठंडी नमकीन गुजराती छाछ।', guDescription: 'ઠંડી મીઠી-મસાલેદાર ગુજરાતી છાસ.' },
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

function password() {
  return `MrJK-${crypto.randomBytes(9).toString('base64url')}`;
}

function csv(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

function parseCsv(text) {
  const rows = []; let row = []; let value = ''; let quoted = false;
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
  let out = ''; let n = number;
  while (n > 0) { const remainder = (n - 1) % 26; out = String.fromCharCode(65 + remainder) + out; n = Math.floor((n - 1) / 26); }
  return out;
}

function writeOnboardingXlsx(rows, filePath) {
  const sheetRows = rows.map((row, rowIndex) => `<row r="${rowIndex + 1}">${row.map((value, columnIndex) => `<c r="${excelColumn(columnIndex + 1)}${rowIndex + 1}" t="inlineStr"><is><t>${xml(value)}</t></is></c>`).join('')}</row>`).join('');
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>'),
    'xl/workbook.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Customer Onboarding" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/worksheets/sheet1.xml': strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`),
    'docProps/core.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"><dc:creator xmlns:dc="http://purl.org/dc/elements/1.1/">Restonu</dc:creator></cp:coreProperties>'),
    'docProps/app.xml': strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Restonu onboarding</Application></Properties>'),
  };
  fs.writeFileSync(filePath, Buffer.from(zipSync(files)));
}

const env = loadEnv();
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('Missing Supabase service configuration.');
for (const file of Object.values(localAssets)) {
  if (!fs.existsSync(path.join(ASSET_DIR, file))) throw new Error(`Missing asset: ${file}`);
}

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let restaurantId = null;
let userId = null;
const uploadedPaths = [];

try {
  const existing = must(await db.from('restaurants').select('id').eq('slug', RESTAURANT.slug).maybeSingle(), 'check slug');
  if (existing) throw new Error(`Restaurant slug already exists: ${RESTAURANT.slug}`);

  const syntheticEmail = `mobile-${MOBILE}@phone.restaurant.local`;
  const { data: userPage, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error(`check mobile account: ${usersError.message}`);
  if ((userPage?.users ?? []).some((user) => user.email?.toLowerCase() === syntheticEmail)) throw new Error(`Mobile account already exists: ${MOBILE}`);

  const ghughra = must(await db.from('restaurants').select('id').eq('slug', 'mr-ghughra-wala').maybeSingle(), 'find reusable drink source');
  if (!ghughra) throw new Error('Reusable drink source restaurant was not found.');
  const reusableDrinks = must(await db.from('menu_items').select('name,image_url').eq('restaurant_id', ghughra.id).in('name', ['Cold Drink', 'Chhas']), 'find reusable drink images');
  const sharedUrls = Object.fromEntries(reusableDrinks.map((drink) => [drink.name, drink.image_url]));
  for (const drink of ['Cold Drink', 'Chhas']) if (!sharedUrls[drink]) throw new Error(`Reusable image missing: ${drink}`);

  const restaurant = must(await db.from('restaurants').insert({
    name: RESTAURANT.name, slug: RESTAURANT.slug, plan: RESTAURANT.plan,
    city: RESTAURANT.city, state: RESTAURANT.state, pincode: RESTAURANT.pincode,
    address_line: RESTAURANT.address, legal_name: RESTAURANT.name,
    enabled_locales: ['en', 'hi', 'gu'], default_locale: 'gu',
  }).select('id').single(), 'create restaurant');
  restaurantId = restaurant.id;

  must(await db.from('tables').insert(Array.from({ length: 6 }, (_, index) => ({ restaurant_id: restaurantId, table_number: index + 1 }))), 'create tables');
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurantId, p_plan: RESTAURANT.plan }), 'apply free plan');
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: `${RESTAURANT.address}\nFooter note: Every item is prepared in Amul butter.` }).eq('restaurant_id', restaurantId), 'save contact');

  const ownerPassword = password();
  const owner = must(await db.auth.admin.createUser({ email: syntheticEmail, password: ownerPassword, email_confirm: true }), 'create owner account');
  userId = owner.user.id;
  must(await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: userId, p_email: null, p_name: RESTAURANT.name, p_role: 'owner', p_invited_by: null, p_mobile: MOBILE }), 'add owner');

  const categoryRows = must(await db.from('categories').insert(categories.map((category, index) => ({
    restaurant_id: restaurantId, name: category.name, sort_order: index + 1, icon: category.icon,
    translations: { hi: { name: category.hi }, gu: { name: category.gu } },
  }))).select('id,name'), 'create categories');
  const categoryId = (key) => categoryRows.find((row) => row.name === categories.find((category) => category.key === key).name).id;

  const imageUrls = {};
  const distinctFiles = [...new Set(Object.entries(localAssets).filter(([key]) => key !== 'logo').map(([, file]) => file))];
  for (const filename of distinctFiles) {
    const input = path.join(ASSET_DIR, filename);
    const buffer = await sharp(input).ensureAlpha().resize(960, 960, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 100 }).toBuffer();
    const storagePath = `${restaurantId}/menu/${filename.replace(/\.png$/i, '.webp')}`;
    must(await db.storage.from('media').upload(storagePath, buffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), `upload ${filename}`);
    uploadedPaths.push(storagePath);
    imageUrls[filename] = `${db.storage.from('media').getPublicUrl(storagePath).data.publicUrl}?v=${CACHE_VERSION}`;
  }

  const itemRows = dishes.map((dish, index) => ({
    restaurant_id: restaurantId, category_id: categoryId(dish.category), name: dish.name,
    description: dish.description, price: dish.price, dietary: 'veg', is_available: true,
    is_popular: Boolean(dish.popular), spice_level: dish.spice ?? null, prep_minutes: dish.prep ?? 10,
    sort_order: index + 1, image_url: dish.asset.startsWith('shared:') ? sharedUrls[dish.asset.slice(7)] : imageUrls[localAssets[dish.asset]],
    translations: { hi: { name: dish.hi, description: dish.hiDescription }, gu: { name: dish.gu, description: dish.guDescription } },
    options: [], badges: dish.popular ? ['must_try'] : [],
  }));
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const logoBuffer = await sharp(path.join(ASSET_DIR, localAssets.logo)).ensureAlpha().resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  const logoPath = `${restaurantId}/brand/logo.webp`;
  must(await db.storage.from('media').upload(logoPath, logoBuffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), 'upload logo');
  uploadedPaths.push(logoPath);
  const logoUrl = `${db.storage.from('media').getPublicUrl(logoPath).data.publicUrl}?v=${CACHE_VERSION}`;
  must(await db.from('restaurants').update({ logo_url: logoUrl }).eq('id', restaurantId), 'save logo');

  const guestUrl = `https://www.restonu.in/r/${RESTAURANT.slug}?menu=v2`;
  const onboardingPath = path.join(ROOT, 'onboarding', 'customer-onboarding.csv');
  const headers = ['restaurant_id', 'restaurant_name', 'slug', 'owner_login_id', 'owner_password', 'plan', 'contact_phone', 'city', 'address', 'status', 'guest_menu_url'];
  const row = [restaurantId, RESTAURANT.name, RESTAURANT.slug, MOBILE, ownerPassword, RESTAURANT.plan, MOBILE, RESTAURANT.city, RESTAURANT.address, 'active', guestUrl];
  fs.mkdirSync(path.dirname(onboardingPath), { recursive: true });
  const currentCsv = fs.existsSync(onboardingPath) ? fs.readFileSync(onboardingPath, 'utf8').trimEnd() : headers.map(csv).join(',');
  fs.writeFileSync(onboardingPath, `${currentCsv}\r\n${row.map(csv).join(',')}\r\n`, 'utf8');
  const xlsxRows = parseCsv(fs.readFileSync(onboardingPath, 'utf8'));
  writeOnboardingXlsx(xlsxRows, path.join(ROOT, 'onboarding', 'customer-onboarding.xlsx'));

  console.log(JSON.stringify({ restaurantId, name: RESTAURANT.name, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, plan: RESTAURANT.plan, guestUrl, dishes: dishes.length, categories: categories.length, languages: ['en', 'hi', 'gu'], uploadedDistinctDishAssets: distinctFiles.length, reusedDrinkAssets: ['Cold Drink', 'Chhas'], logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await db.storage.from('media').remove(uploadedPaths);
  throw error;
}
