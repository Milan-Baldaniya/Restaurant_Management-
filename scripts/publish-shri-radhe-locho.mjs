#!/usr/bin/env node
// One-time onboarding for Shri Radhe Locho & Live Khaman.
// Generated dish images are uploaded once per distinct visual and reused by size rows.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, strToU8 } from 'fflate';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'shri-radhe-assets');
const MOBILE = '9978305854';
const CACHE_VERSION = 'shri-radhe-20261215-r1';
const RESTAURANT = {
  name: 'Shri Radhe Locho & Live Khaman',
  slug: 'shri-radhe-locho-live-khaman',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395011',
};

const localAssets = {
  logo: 'logo-generated.png',
  lochoPlain: 'locho-plain.png', lochoButter: 'locho-butter.png', lochoCheese: 'locho-cheese.png',
  khamanPlain: 'khaman-plain.png', khamanLive: 'khaman-live-masala.png', khamanCheeseLive: 'khaman-cheese-live-masala.png', khamanVagharela: 'khaman-vagharela.png',
  puffPlain: 'puff-plain.png', puffCheese: 'puff-cheese.png', samosa: 'samosa.png', dahiSamosa: 'dahi-samosa-chaat.png',
  rasawalaSamosa: 'rasawala-samosa.png', rasawalaKhaman: 'rasawala-khaman.png', bhel: 'bhel-chaat.png', waferChutney: 'wafer-chutney.png',
  cheesePapdi: 'cheese-papdi.png', collegeyanBhel: 'collegeyan-bhel.png', plainLassi: 'plain-lassi.png', kajuLassi: 'kaju-lassi.png',
};

const categories = [
  { key: 'locho', name: 'Locho', gu: 'લોચો', hi: 'लोचो', icon: 'lunch_dining' },
  { key: 'khaman', name: 'Khaman', gu: 'ખમણ', hi: 'खमण', icon: 'bakery_dining' },
  { key: 'puff-samosa', name: 'Puff & Samosa', gu: 'પફ અને સમોસા', hi: 'पफ और समोसा', icon: 'takeout_dining' },
  { key: 'rasawala-chaat', name: 'Rasawala & Chaat', gu: 'રસાવાળા અને ચાટ', hi: 'रसा वाला और चाट', icon: 'ramen_dining' },
  { key: 'lassi', name: 'Lassi', gu: 'લસ્સી', hi: 'लस्सी', icon: 'local_cafe' },
  { key: 'drinks', name: 'Drinks', gu: 'પીણાં', hi: 'पेय', icon: 'local_drink' },
];

const sizeGroup = (prices) => ({
  id: 'size', name: { en: 'Size', hi: 'साइज़', gu: 'કદ' }, kind: 'single', min: 1, max: 1,
  choices: [
    ['125g', '125 g', '125 ग्राम', '125 ગ્રામ', prices[0]],
    ['250g', '250 g', '250 ग्राम', '250 ગ્રામ', prices[1]],
    ['500g', '500 g', '500 ग्राम', '500 ગ્રામ', prices[2]],
    ['onekg', '1 kg', '1 किलो', '1 કિલો', prices[3]],
  ].map(([id, en, hi, gu, price], index) => ({ id, name: { en, hi, gu }, delta: price - prices[0], available: true, isDefault: index === 0 })),
});

const dish = (category, name, gu, hi, description, descriptionGu, descriptionHi, price, asset, extra = {}) => ({
  category, name, gu, hi, description, descriptionGu, descriptionHi, price, asset,
  dietary: 'veg', isAvailable: true, prep: extra.prep ?? 8, spice: extra.spice ?? null,
  popular: Boolean(extra.popular), options: extra.sizes ? [sizeGroup(extra.sizes)] : [],
});

const dishes = [
  dish('locho', 'Cheese Butter Locho', 'ચીઝ બટર લોચો', 'चीज़ बटर लोचो', 'Soft steamed locho with Amul butter and melted cheese.', 'અમુલ બટર અને મેલ્ટેડ ચીઝ સાથેનો નરમ સ્ટીમ્ડ લોચો.', 'अमूल बटर और पिघले चीज़ वाला नरम स्टीम्ड लोचो।', 70, 'lochoCheese', { sizes: [70, 130, 250, 500], popular: true }),
  dish('locho', 'Cheese Nylon Locho', 'ચીઝ નાયલોન લોચો', 'चीज़ नायलॉन लोचो', 'Airy nylon locho finished with butter and cheese.', 'બટર અને ચીઝ સાથેનો હળવો નાયલોન લોચો.', 'बटर और चीज़ से तैयार हल्का नायलॉन लोचो।', 50, 'lochoCheese', { sizes: [50, 115, 230, 450] }),
  dish('locho', 'Butter Locho', 'બટર લોચો', 'बटर लोचो', 'Soft spoon-cut locho with a glossy Amul butter finish.', 'અમુલ બટરની ચમક સાથેનો નરમ લોચો.', 'अमूल बटर की चमक वाला नरम लोचो।', 50, 'lochoButter', { sizes: [50, 100, 200, 400], popular: true }),
  dish('locho', 'Nylon Locho', 'નાયલોન લોચો', 'नायलॉन लोचो', 'Light, airy Gujarati nylon locho with sesame and coriander.', 'તલ અને કોથમીર સાથેનો હળવો નાયલોન લોચો.', 'तिल और धनिया वाला हल्का नायलॉन लोचो।', 40, 'lochoPlain', { sizes: [40, 80, 150, 300] }),
  dish('locho', 'Plain Locho', 'સાદો લોચો', 'सादा लोचो', 'Classic soft steamed locho with a light tempering.', 'હળવા વઘાર સાથેનો ક્લાસિક નરમ લોચો.', 'हल्के तड़के वाला क्लासिक नरम लोचो।', 30, 'lochoPlain', { sizes: [30, 60, 120, 240], popular: true }),

  dish('khaman', 'Cheese Live Oil Masala Khaman', 'ચીઝ લાઈવ તેલ મસાલા ખમણ', 'चीज़ लाइव ऑयल मसाला खमण', 'Fluffy khaman with live oil masala, cheese and coriander.', 'લાઈવ તેલ મસાલા, ચીઝ અને કોથમીરવાળું ફૂલેલું ખમણ.', 'लाइव ऑयल मसाला, चीज़ और धनिया वाला फूला हुआ खमण।', 50, 'khamanCheeseLive', { sizes: [50, 80, 180, 350], popular: true, spice: 2 }),
  dish('khaman', 'Live Oil Masala Khaman', 'લાઈવ તેલ મસાલા ખમણ', 'लाइव ऑयल मसाला खमण', 'Fluffy khaman coated in a warm red-orange oil masala.', 'ગરમ લાલ-નારંગી તેલ મસાલા સાથેનું ફૂલેલું ખમણ.', 'गरम लाल-नारंगी ऑयल मसाले वाला फूला हुआ खमण।', 40, 'khamanLive', { sizes: [40, 60, 120, 240], popular: true, spice: 2 }),
  dish('khaman', 'Vagharela Khaman', 'વઘારેલા ખમણ', 'वघारेला खमण', 'Soft khaman pieces tossed with mustard, sesame and curry leaves.', 'રાઈ, તલ અને કઢીપત્તાના વઘારમાં તૈયાર કરેલા ખમણના ટુકડા.', 'राई, तिल और करी पत्ते के तड़के में बने खमण के टुकड़े।', 30, 'khamanVagharela', { sizes: [30, 50, 100, 200] }),
  dish('khaman', 'Plain Khaman', 'કોરા ખમણ', 'कोरा खमण', 'Fresh fluffy steamed khaman with a light tempering.', 'હળવા વઘાર સાથેનું તાજું ફૂલેલું ખમણ.', 'हल्के तड़के वाला ताज़ा फूला हुआ खमण।', 20, 'khamanPlain', { sizes: [20, 30, 60, 120] }),

  dish('puff-samosa', 'Plain Grill Puff', 'સાદો ગ્રીલ પફ', 'सादा ग्रिल पफ', 'Crisp flaky grilled puff with a savory vegetable filling.', 'મસાલેદાર શાકના ભરાવણ સાથેનો કરકરો ગ્રીલ પફ.', 'मसालेदार सब्ज़ी की फिलिंग वाला कुरकुरा ग्रिल पफ।', 20, 'puffPlain'),
  dish('puff-samosa', 'Butter Grill Puff', 'બટર ગ્રીલ પફ', 'बटर ग्रिल पफ', 'Flaky grilled puff finished with Amul butter.', 'અમુલ બટરથી તૈયાર કરેલો કરકરો ગ્રીલ પફ.', 'अमूल बटर से तैयार कुरकुरा ग्रिल पफ।', 25, 'puffPlain'),
  dish('puff-samosa', 'Salad Grill Puff', 'સલાડ ગ્રીલ પફ', 'सलाद ग्रिल पफ', 'Grilled puff with a fresh salad-style filling.', 'તાજા સલાડના ભરાવણ સાથેનો ગ્રીલ પફ.', 'ताज़ी सलाद फिलिंग वाला ग्रिल पफ।', 30, 'puffPlain'),
  dish('puff-samosa', 'Cheese Grill Puff', 'ચીઝ ગ્રીલ પફ', 'चीज़ ग्रिल पफ', 'Crisp grilled puff with a melted cheese filling.', 'મેલ્ટેડ ચીઝના ભરાવણ સાથેનો કરકરો પફ.', 'पिघले चीज़ की फिलिंग वाला कुरकुरा पफ।', 40, 'puffCheese', { popular: true }),
  dish('puff-samosa', 'Samosa (2 Pieces)', 'સમોસા (૨ નંગ)', 'समोसा (2 पीस)', 'Two crisp golden samosas with a savory potato-pea filling.', 'બટેટા અને વટાણાના ભરાવણવાળા બે કરકરા સમોસા.', 'आलू और मटर की फिलिंग वाले दो कुरकुरे समोसे।', 30, 'samosa', { popular: true }),
  dish('puff-samosa', 'Samosa Pieces', 'સમોસા ટુકડા', 'समोसा टुकड़ा', 'Crisp samosa pieces served as a snack portion.', 'નાસ્તા માટેના કરકરા સમોસાના ટુકડા.', 'नाश्ते के लिए कुरकुरे समोसे के टुकड़े।', 40, 'samosa'),
  dish('puff-samosa', 'Dahi Samosa Chaat', 'દહીં સમોસા ચાટ', 'दही समोसा चाट', 'Samosa pieces with yogurt, chutneys, sev and coriander.', 'દહીં, ચટણી, સેવ અને કોથમીરવાળા સમોસાના ટુકડા.', 'दही, चटनी, सेव और धनिया वाले समोसे के टुकड़े।', 40, 'dahiSamosa', { popular: true, spice: 1 }),
  dish('puff-samosa', 'Rasawala Samosa', 'રસાવાળા સમોસા', 'रसा वाला समोसा', 'Golden samosas soaked in a spicy red-orange gravy.', 'મસાલેદાર લાલ-નારંગી રસામાં પીરસાતા સમોસા.', 'मसालेदार लाल-नारंगी रस में परोसे गए समोसे।', 40, 'rasawalaSamosa', { spice: 2 }),

  dish('rasawala-chaat', 'Rasawala Khaman (1 Plate)', 'રસાવાળા ખમણ (૧ પ્લેટ)', 'रसा वाला खमण (1 प्लेट)', 'Soft khaman cubes served in spicy rasawala gravy.', 'મસાલેદાર રસાવાળા ગ્રેવીમાં પીરસાતું નરમ ખમણ.', 'मसालेदार रसावाला ग्रेवी में परोसा गया नरम खमण।', 40, 'rasawalaKhaman', { popular: true, spice: 2 }),
  dish('rasawala-chaat', 'Rasawala Gravy (1 kg)', 'રસો (૧ કિલો)', 'रसा (1 किलो)', 'House rasawala gravy for takeaway or sharing.', 'ટેકઅવે અથવા શેર કરવા માટેની હાઉસ રસાવાળી ગ્રેવી.', 'टेकअवे या शेयर करने के लिए हाउस रसावाला ग्रेवी।', 100, 'rasawalaKhaman', { spice: 2 }),
  dish('rasawala-chaat', 'Dahi Chevdo Bhel (Farali)', 'દહીં ચેવડો ભેળ (ફરાળી)', 'दही चेवड़ो भेल (फराली)', 'Crunchy chevdo bhel finished with chilled yogurt.', 'ઠંડા દહીં સાથેની કરકરી ફરાળી ચેવડો ભેળ.', 'ठंडे दही वाली कुरकुरी फराली चेवड़ो भेल।', 50, 'bhel'),
  dish('rasawala-chaat', 'Wafer Chutney', 'વેફર ચટણી', 'वेफर चटनी', 'Crisp wafers coated with fresh green chutney.', 'તાજી લીલી ચટણી સાથેના કરકરા વેફર.', 'ताज़ी हरी चटनी वाले कुरकुरे वेफर।', 40, 'waferChutney'),
  dish('rasawala-chaat', 'Cheese Wafer Chutney', 'ચીઝ વેફર ચટણી', 'चीज़ वेफर चटनी', 'Crisp wafers with chutney, cheese and sev.', 'ચટણી, ચીઝ અને સેવવાળા કરકરા વેફર.', 'चटनी, चीज़ और सेव वाले कुरकुरे वेफर।', 50, 'cheesePapdi'),
  dish('rasawala-chaat', 'Cheese Papdi', 'ચીઝ પાપડી', 'चीज़ पापड़ी', 'Crisp papdi topped with cheese, chutney and sev.', 'ચીઝ, ચટણી અને સેવવાળી કરકરી પાપડી.', 'चीज़, चटनी और सेव वाली कुरकुरी पापड़ी।', 50, 'cheesePapdi'),
  dish('rasawala-chaat', 'Collegeyan Bhel', 'કોલેજીયન ભેળ', 'कॉलेजियन भेल', 'Crunchy bhel with puffed rice, sev, peanuts, onion and tomato.', 'મમરા, સેવ, સીંગદાણા, ડુંગળી અને ટામેટાવાળી કરકરી ભેળ.', 'मुरमुरा, सेव, मूंगफली, प्याज़ और टमाटर वाली कुरकुरी भेल।', 50, 'collegeyanBhel', { popular: true, spice: 1 }),

  dish('lassi', 'Plain Lassi', 'સાદી લસ્સી', 'सादी लस्सी', 'Thick chilled salted lassi served in a glass.', 'ગ્લાસમાં પીરસાતી જાડી ઠંડી મીઠી લસ્સી.', 'गिलास में परोसी गई गाढ़ी ठंडी नमकीन लस्सी।', 30, 'plainLassi'),
  dish('lassi', 'Kaju Lassi', 'કાજુ લસ્સી', 'काजू लस्सी', 'Thick chilled lassi topped with cashews.', 'કાજુથી સજાવેલી જાડી ઠંડી લસ્સી.', 'काजू से सजी गाढ़ी ठंडी लस्सी।', 40, 'kajuLassi', { popular: true }),
  dish('drinks', 'Chhas Bottle', 'છાસ બોટલ', 'छाछ बोतल', 'Chilled Gujarati buttermilk in a bottle.', 'બોટલમાં ઠંડી ગુજરાતી છાસ.', 'बोतल में ठंडी गुजराती छाछ।', 20, 'shared:Chhas'),
  dish('drinks', 'Cold Drink', 'કોલ્ડ્રીંક', 'कोल्ड ड्रिंक', 'A chilled soft drink.', 'ઠંડું સોફ્ટ ડ્રિંક.', 'ठंडा सॉफ्ट ड्रिंक।', 20, 'shared:Cold Drink'),
];

function loadEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const filePath = path.join(ROOT, file); if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) { const match = line.match(/^([A-Za-z_]\w*)=(.*)$/); if (match) out[match[1]] = match[2].replace(/^['"]|['"]$/g, ''); }
  }
  return out;
}

function must(result, label) { if (result.error) throw new Error(`${label}: ${result.error.message}`); return result.data; }
function password() { return `Radhe-${crypto.randomBytes(9).toString('base64url')}`; }
function csv(value) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }
function parseCsv(text) {
  const rows = []; let row = []; let value = ''; let quoted = false;
  for (let i = 0; i < text.length; i += 1) { const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { value += '"'; i += 1; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (!quoted && char === ',') { row.push(value); value = ''; continue; }
    if (!quoted && (char === '\n' || char === '\r')) { if (char === '\r' && text[i + 1] === '\n') i += 1; if (row.length || value) { row.push(value); rows.push(row); } row = []; value = ''; continue; }
    value += char;
  }
  if (row.length || value) { row.push(value); rows.push(row); }
  return rows;
}
function xml(value) { return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;'); }
function excelColumn(number) { let out = ''; let n = number; while (n > 0) { const remainder = (n - 1) % 26; out = String.fromCharCode(65 + remainder) + out; n = Math.floor((n - 1) / 26); } return out; }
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
for (const filename of Object.values(localAssets)) if (!fs.existsSync(path.join(ASSET_DIR, filename))) throw new Error(`Missing asset: ${filename}`);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let restaurantId = null; let userId = null; const uploadedPaths = [];

try {
  const existing = must(await db.from('restaurants').select('id').eq('slug', RESTAURANT.slug).maybeSingle(), 'check slug');
  if (existing) throw new Error(`Restaurant slug already exists: ${RESTAURANT.slug}`);
  const syntheticEmail = `mobile-${MOBILE}@phone.restaurant.local`;
  const { data: userPage, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error(`check mobile account: ${usersError.message}`);
  if ((userPage?.users ?? []).some((user) => user.email?.toLowerCase() === syntheticEmail)) throw new Error(`Mobile account already exists: ${MOBILE}`);

  const source = must(await db.from('restaurants').select('id').eq('slug', 'mr-ghughra-wala').maybeSingle(), 'find reusable drink source');
  if (!source) throw new Error('Reusable drink source restaurant was not found.');
  const sourceDrinks = must(await db.from('menu_items').select('name,image_url').eq('restaurant_id', source.id).in('name', ['Cold Drink', 'Chhas']), 'find reusable drink images');
  const sharedUrls = Object.fromEntries(sourceDrinks.map((item) => [item.name, item.image_url]));
  for (const name of ['Cold Drink', 'Chhas']) if (!sharedUrls[name]) throw new Error(`Reusable image missing: ${name}`);

  const restaurant = must(await db.from('restaurants').insert({ name: RESTAURANT.name, slug: RESTAURANT.slug, plan: RESTAURANT.plan, city: RESTAURANT.city, state: RESTAURANT.state, pincode: RESTAURANT.pincode, address_line: RESTAURANT.address, legal_name: RESTAURANT.name, enabled_locales: ['en', 'hi', 'gu'], default_locale: 'gu' }).select('id').single(), 'create restaurant');
  restaurantId = restaurant.id;
  must(await db.from('tables').insert(Array.from({ length: 6 }, (_, index) => ({ restaurant_id: restaurantId, table_number: index + 1 }))), 'create tables');
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurantId, p_plan: RESTAURANT.plan }), 'apply free plan');
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: `${RESTAURANT.address}\nશુદ્ધ સીંગતેલ અને અમુલ બટરમાં તૈયાર કરવામાં આવે છે.` }).eq('restaurant_id', restaurantId), 'save contact');

  const ownerPassword = password();
  const owner = must(await db.auth.admin.createUser({ email: syntheticEmail, password: ownerPassword, email_confirm: true }), 'create owner account');
  userId = owner.user.id;
  must(await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: userId, p_email: null, p_name: RESTAURANT.name, p_role: 'owner', p_invited_by: null, p_mobile: MOBILE }), 'add owner');

  const categoryRows = must(await db.from('categories').insert(categories.map((category, index) => ({ restaurant_id: restaurantId, name: category.name, sort_order: index + 1, icon: category.icon, translations: { hi: { name: category.hi }, gu: { name: category.gu } } }))).select('id,name'), 'create categories');
  const categoryId = (key) => categoryRows.find((row) => row.name === categories.find((category) => category.key === key).name).id;
  const imageUrls = {};
  const distinctFiles = [...new Set(Object.entries(localAssets).filter(([key]) => key !== 'logo').map(([, file]) => file))];
  for (const filename of distinctFiles) {
    const buffer = await sharp(path.join(ASSET_DIR, filename)).ensureAlpha().resize(960, 960, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 100 }).toBuffer();
    const storagePath = `${restaurantId}/menu/${filename.replace(/\.png$/i, '.webp')}`;
    must(await db.storage.from('media').upload(storagePath, buffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), `upload ${filename}`);
    uploadedPaths.push(storagePath);
    imageUrls[filename] = `${db.storage.from('media').getPublicUrl(storagePath).data.publicUrl}?v=${CACHE_VERSION}`;
  }
  const itemRows = dishes.map((item, index) => ({
    restaurant_id: restaurantId, category_id: categoryId(item.category), name: item.name, description: item.description,
    price: item.price, dietary: item.dietary, is_available: item.isAvailable, is_popular: item.popular, spice_level: item.spice,
    prep_minutes: item.prep, sort_order: index + 1, image_url: item.asset.startsWith('shared:') ? sharedUrls[item.asset.slice(7)] : imageUrls[localAssets[item.asset]],
    translations: { hi: { name: item.hi, description: item.descriptionHi }, gu: { name: item.gu, description: item.descriptionGu } },
    options: item.options, badges: item.popular ? ['must_try'] : [],
  }));
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const logoBuffer = await sharp(path.join(ASSET_DIR, localAssets.logo)).ensureAlpha().resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  const logoPath = `${restaurantId}/brand/logo.webp`;
  must(await db.storage.from('media').upload(logoPath, logoBuffer, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' }), 'upload logo'); uploadedPaths.push(logoPath);
  const logoUrl = `${db.storage.from('media').getPublicUrl(logoPath).data.publicUrl}?v=${CACHE_VERSION}`;
  must(await db.from('restaurants').update({ logo_url: logoUrl }).eq('id', restaurantId), 'save logo');

  const guestUrl = `https://www.restonu.in/r/${RESTAURANT.slug}?menu=v2`;
  const onboardingPath = path.join(ROOT, 'onboarding', 'customer-onboarding.csv');
  const headers = ['restaurant_id', 'restaurant_name', 'slug', 'owner_login_id', 'owner_password', 'plan', 'contact_phone', 'city', 'address', 'status', 'guest_menu_url'];
  const row = [restaurantId, RESTAURANT.name, RESTAURANT.slug, MOBILE, ownerPassword, RESTAURANT.plan, MOBILE, RESTAURANT.city, RESTAURANT.address, 'active', guestUrl];
  fs.mkdirSync(path.dirname(onboardingPath), { recursive: true });
  const currentCsv = fs.existsSync(onboardingPath) ? fs.readFileSync(onboardingPath, 'utf8').trimEnd() : headers.map(csv).join(',');
  fs.writeFileSync(onboardingPath, `${currentCsv}\r\n${row.map(csv).join(',')}\r\n`, 'utf8');
  writeOnboardingXlsx(parseCsv(fs.readFileSync(onboardingPath, 'utf8')), path.join(ROOT, 'onboarding', 'customer-onboarding.xlsx'));
  console.log(JSON.stringify({ restaurantId, name: RESTAURANT.name, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, plan: RESTAURANT.plan, guestUrl, dishes: dishes.length, categories: categories.length, sizesPreserved: dishes.filter((item) => item.options.length).length, languages: ['en', 'hi', 'gu'], uploadedDistinctDishAssets: distinctFiles.length, reusedDrinkAssets: ['Cold Drink', 'Chhas'], logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await db.storage.from('media').remove(uploadedPaths);
  throw error;
}
