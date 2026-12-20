#!/usr/bin/env node
// One-time onboarding for Gita's Fast Food, Punagam.
// The menu is transcribed from the supplied board, with three-language labels.
// Existing black-dish assets are reused; only missing visual families are
// uploaded once to shared/menu and then referenced by every matching dish.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, strToU8 } from 'fflate';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'gita-assets');
const MOBILE = '8866552221';
const CACHE_VERSION = 'gitas-fast-food-punagam-20261219-r1';
const MAP_URL = 'https://maps.app.goo.gl/aNW713TVACSdqbKq8';
const RESTAURANT = {
  name: "Gita's Fast Food",
  slug: 'gitas-fast-food-punagam',
  plan: 'free',
  address: '4, Shivam Palace, Sitanager Chowk, Near Kotak Bank, Punagam, Varachha, Surat, Gujarat 395010',
  city: 'Surat',
  state: 'Gujarat',
  pincode: '395010',
};

const categories = [
  { key: 'burgers', name: 'Burgers', gu: 'બર્ગર', hi: 'बर्गर', icon: 'fastfood' },
  { key: 'pizza', name: 'Pizza', gu: 'પિઝા', hi: 'पिज़्ज़ा', icon: 'local_pizza' },
  { key: 'fries', name: 'French Fries', gu: 'ફ્રેન્ચ ફ્રાઇઝ', hi: 'फ्रेंच फ्राइज़', icon: 'tapas' },
  { key: 'momos', name: 'Fried Momos', gu: 'ફ્રાઇડ મોમોઝ', hi: 'फ्राइड मोमोज़', icon: 'restaurant' },
  { key: 'starters', name: 'Cheesy Starters', gu: 'ચીઝી સ્ટાર્ટર્સ', hi: 'चीज़ी स्टार्टर', icon: 'bakery_dining' },
  { key: 'beverages', name: 'Beverages', gu: 'પીણાં', hi: 'पेय', icon: 'local_cafe' },
];

const localAssets = {
  burger: 'burger.png',
  pizza: 'pizza.png',
  fries: 'fries.png',
  coldCoffee: 'cold-coffee.png',
  cheeseBalls: 'cheese-balls.png',
  garlicBread: 'garlic-bread.png',
  logo: 'gitas-logo-source.png',
};

const sharedAssetPaths = {
  burger: 'shared/menu/gita-burger.webp',
  pizza: 'shared/menu/gita-veg-pizza.webp',
  fries: 'shared/menu/gita-fries.webp',
  coldCoffee: 'shared/menu/gita-cold-coffee.webp',
  cheeseBalls: 'shared/menu/gita-cheese-balls.webp',
  garlicBread: 'shared/menu/gita-cheese-garlic-bread.webp',
};

const reuse = {
  friedMomos: 'https://kmqdezdtwlzwziajcpyg.supabase.co/storage/v1/object/public/media/30f32443-3b11-4769-ad29-961efa2981d9/menu/fried-momos.webp',
  paneerMomos: 'https://kmqdezdtwlzwziajcpyg.supabase.co/storage/v1/object/public/media/30f32443-3b11-4769-ad29-961efa2981d9/menu/fried-cheese-momos.webp',
};

const option = (prices) => ({
  id: 'cheeseopt',
  name: { en: 'Cheese option', hi: 'चीज़ विकल्प', gu: 'ચીઝ વિકલ્પ' },
  kind: 'single',
  min: 1,
  max: 1,
  choices: [
    { id: 'regular', name: { en: 'Regular', hi: 'रेगुलर', gu: 'રેગ્યુલર' }, delta: 0, available: true, isDefault: true },
    { id: 'cheesespread', name: { en: 'Cheese spread', hi: 'चीज़ स्प्रेड', gu: 'ચીઝ સ્પ્રેડ' }, delta: prices[1] - prices[0], available: true, isDefault: false },
    { id: 'cheeseslice', name: { en: 'Add cheese slice', hi: 'चीज़ स्लाइस', gu: 'ચીઝ સ્લાઇસ' }, delta: prices[2] - prices[0], available: true, isDefault: false },
  ],
});

const dish = (category, name, gu, hi, price, asset, description, descriptionGu, descriptionHi, extra = {}) => ({
  category, name, gu, hi, price, asset, description, descriptionGu, descriptionHi,
  dietary: 'veg', isAvailable: true, prep: extra.prep ?? 12, spice: extra.spice ?? null,
  popular: Boolean(extra.popular), options: extra.options ? [extra.options] : [],
});

const burger = (name, gu, hi, prices, description, descriptionGu, descriptionHi, extra = {}) => dish(
  'burgers', name, gu, hi, prices[0], 'burger', description, descriptionGu, descriptionHi,
  { ...extra, options: option(prices) },
);

const dishes = [
  burger('Tomtom Burger', 'ટોમટોમ બર્ગર', 'टोमटॉम बर्गर', [35, 45, 55], 'Classic veg burger with fresh salad and house sauce.', 'તાજા સલાડ અને હાઉસ સોસ સાથેનો ક્લાસિક વેજ બર્ગર.', 'ताज़े सलाद और हाउस सॉस वाला क्लासिक वेज बर्गर.', { popular: true }),
  burger('Spicy Schezwan Burger', 'સ્પાઇસી શેઝવાન બર્ગર', 'स्पाइसी शेज़वान बर्गर', [40, 50, 60], 'Veg burger with a hot Schezwan sauce and crunchy salad.', 'ગરમ શેઝવાન સોસ અને ક્રન્ચી સલાડ સાથેનો વેજ બર્ગર.', 'तीखे शेज़वान सॉस और क्रंची सलाद वाला वेज बर्गर.', { spice: 3 }),
  burger('Tandoori Burger', 'તંદૂરી બર્ગર', 'तंदूरी बर्गर', [40, 50, 60], 'Smoky tandoori-style veg burger with creamy sauce.', 'ક્રીમી સોસ સાથેનો સ્મોકી તંદૂરી સ્ટાઇલ વેજ બર્ગર.', 'क्रीमी सॉस वाला स्मोकी तंदूरी स्टाइल वेज बर्गर.'),
  burger('Chatpata Burger', 'ચટપટા બર્ગર', 'चटपटा बर्गर', [40, 50, 60], 'Tangy and spicy veg burger with fresh crunchy fillings.', 'તીખા-ખાટા સ્વાદ અને તાજા ક્રન્ચી ભરાવણ સાથેનો વેજ બર્ગર.', 'खट्टे-तीखे स्वाद और ताज़ी क्रंची फिलिंग वाला वेज बर्गर.', { spice: 2 }),
  burger('Mexican Burger', 'મેક્સિકન બર્ગર', 'मैक्सिकन बर्गर', [40, 50, 60], 'Loaded veg burger with Mexican-style seasoning and sauce.', 'મેક્સિકન મસાલા અને સોસ સાથે ભરપૂર વેજ બર્ગર.', 'मैक्सिकन मसाले और सॉस वाला भरपूर वेज बर्गर.'),
  burger('Peri-Peri Burger', 'પેરી-પેરી બર્ગર', 'पेरी-पेरी बर्गर', [45, 55, 60], 'Crispy veg burger tossed with bold peri-peri seasoning.', 'બોલ્ડ પેરી-પેરી મસાલા સાથેનો ક્રિસ્પી વેજ બર્ગર.', 'बोल्ड पेरी-पेरी मसाले वाला क्रिस्पी वेज बर्गर.', { spice: 3 }),
  dish('burgers', 'Double Decker Burger', 'ડબલ ડેકર બર્ગર', 'डबल डेकर बर्गर', 100, 'burger', 'Two-layer loaded veg burger with fresh salad and sauce.', 'તાજા સલાડ અને સોસ સાથે બે લેયરવાળો ભરપૂર વેજ બર્ગર.', 'ताज़े सलाद और सॉस वाला दो लेयर का भरपूर वेज बर्गर.', { popular: true }),
  dish('burgers', 'Cheese Loaded Burger', 'ચીઝ લોડેડ બર્ગર', 'चीज़ लोडेड बर्गर', 90, 'burger', 'Loaded veg burger with a generous cheese topping.', 'ભરપૂર ચીઝ ટોપિંગ સાથેનો લોડેડ વેજ બર્ગર.', 'भरपूर चीज़ टॉपिंग वाला लोडेड वेज बर्गर.', { popular: true }),
  burger('Paneer Burger', 'પનીર બર્ગર', 'पनीर बर्गर', [100, 110, 120], 'Soft paneer patty burger with fresh salad and house sauce.', 'તાજા સલાડ અને હાઉસ સોસ સાથેની સોફ્ટ પનીર પેટી.', 'ताज़े सलाद और हाउस सॉस वाली सॉफ्ट पनीर पैटी.', { popular: true }),

  dish('pizza', 'Margherita Pizza (J)', 'માર્ઘેરિટા પિઝા (જૈન)', 'मार्घेरिटा पिज़्ज़ा (जैन)', 70, 'pizza', 'Classic cheesy tomato pizza with a Jain-friendly preparation.', 'જૈન રીતે તૈયાર કરેલો ક્લાસિક ચીઝી ટમેટા પિઝા.', 'जैन तरीके से तैयार किया गया क्लासिक चीज़ी टोमैटो पिज़्ज़ा.'),
  dish('pizza', 'Veg Delight Pizza', 'વેજ ડિલાઇટ પિઝા', 'वेज डिलाइट पिज़्ज़ा', 70, 'pizza', 'Cheesy veg pizza topped with colourful fresh vegetables.', 'રંગીન તાજા શાકભાજી સાથેનો ચીઝી વેજ પિઝા.', 'रंगीन ताज़ी सब्ज़ियों वाला चीज़ी वेज पिज़्ज़ा.', { popular: true }),
  dish('pizza', 'Corn Capsicum Pizza (J)', 'કોર્ન કેપ્સિકમ પિઝા (જૈન)', 'कॉर्न कैप्सिकम पिज़्ज़ा (जैन)', 100, 'pizza', 'Cheesy corn and capsicum pizza with Jain-friendly preparation.', 'જૈન રીતે તૈયાર કરેલો કોર્ન અને કેપ્સિકમ ચીઝી પિઝા.', 'जैन तरीके से तैयार किया गया कॉर्न और कैप्सिकम चीज़ी पिज़्ज़ा.'),
  dish('pizza', 'Paneer Chilli Pizza (J)', 'પનીર ચીલી પિઝા (જૈન)', 'पनीर चिली पिज़्ज़ा (जैन)', 100, 'pizza', 'Cheesy Jain pizza topped with paneer and mild chilli flavour.', 'પનીર અને હળવા ચીલી સ્વાદ સાથેનો જૈન ચીઝી પિઝા.', 'पनीर और हल्के चिली स्वाद वाला जैन चीज़ी पिज़्ज़ा.'),
  dish('pizza', 'Spicy Schezwan Pizza', 'સ્પાઇસી શેઝવાન પિઝા', 'स्पाइसी शेज़वान पिज़्ज़ा', 100, 'pizza', 'Cheesy veg pizza with a bold Schezwan sauce.', 'બોલ્ડ શેઝવાન સોસ સાથેનો ચીઝી વેજ પિઝા.', 'बोल्ड शेज़वान सॉस वाला चीज़ी वेज पिज़्ज़ा.', { spice: 3 }),
  dish('pizza', 'Mexican Pizza', 'મેક્સિકન પિઝા', 'मैक्सिकन पिज़्ज़ा', 100, 'pizza', 'Loaded veg pizza with Mexican seasoning and cheese.', 'મેક્સિકન મસાલા અને ચીઝ સાથેનો ભરપૂર વેજ પિઝા.', 'मैक्सिकन मसाले और चीज़ वाला भरपूर वेज पिज़्ज़ा.'),
  dish('pizza', "Gita's Special Pizza", 'ગીતાઝ સ્પેશિયલ પિઝા', 'गीता स्पेशल पिज़्ज़ा', 120, 'pizza', 'House special loaded veg pizza with extra toppings.', 'વધારાના ટોપિંગ સાથેનો હાઉસ સ્પેશિયલ ભરપૂર વેજ પિઝા.', 'एक्स्ट्रा टॉपिंग वाला हाउस स्पेशल भरपूर वेज पिज़्ज़ा.', { popular: true }),
  dish('pizza', 'Extra Cheese', 'એક્સ્ટ્રા ચીઝ', 'एक्स्ट्रा चीज़', 30, 'pizza', 'Extra melted cheese add-on for any pizza.', 'કોઈપણ પિઝા માટે વધારાનું પીગળેલું ચીઝ.', 'किसी भी पिज़्ज़ा के लिए एक्स्ट्रा पिघला हुआ चीज़.'),

  dish('fries', 'Salted Fries', 'સોલ્ટેડ ફ્રાઇઝ', 'सॉल्टेड फ्राइज़', 50, 'fries', 'Crispy golden fries lightly seasoned with salt.', 'મીઠા સાથે હળવા મસાલાવાળી ક્રિસ્પી ગોલ્ડન ફ્રાઇઝ.', 'नमक के हल्के स्वाद वाली क्रिस्पी गोल्डन फ्राइज़.'),
  dish('fries', 'Masala Fries', 'મસાલા ફ્રાઇઝ', 'मसाला फ्राइज़', 60, 'fries', 'Crispy fries tossed in a tasty Indian masala.', 'ટેસ્ટી ઇન્ડિયન મસાલા સાથે ટોસ કરેલી ક્રિસ્પી ફ્રાઇઝ.', 'टेस्टी इंडियन मसाले में टॉस की हुई क्रिस्पी फ्राइज़.', { popular: true, spice: 1 }),
  dish('fries', 'Cheese French Fries', 'ચીઝ ફ્રેન્ચ ફ્રાઇઝ', 'चीज़ फ्रेंच फ्राइज़', 80, 'fries', 'Crispy fries finished with a generous cheese topping.', 'ભરપૂર ચીઝ ટોપિંગ સાથેની ક્રિસ્પી ફ્રાઇઝ.', 'भरपूर चीज़ टॉपिंग वाली क्रिस्पी फ्राइज़.', { popular: true }),
  dish('fries', 'Flavour Dip', 'ફ્લેવર ડિપ', 'फ्लेवर डिप', 10, 'fries', 'Tangy, tandoori or Mexican dip for fries and starters.', 'ફ્રાઇઝ અને સ્ટાર્ટર્સ માટે ટેન્ગી, તંદૂરી અથવા મેક્સિકન ડિપ.', 'फ्राइज़ और स्टार्टर के लिए टैंगी, तंदूरी या मैक्सिकन डिप.'),

  dish('momos', 'Veg Momos (5 pieces)', 'વેજ મોમોઝ (૫ નંગ)', 'वेज मोमोज़ (5 पीस)', 80, 'friedMomos', 'Five crispy fried veg momos served with spicy dip.', 'સ્પાઇસી ડિપ સાથે પાંચ ક્રિસ્પી ફ્રાઇડ વેજ મોમોઝ.', 'स्पाइसी डिप के साथ पाँच क्रिस्पी फ्राइड वेज मोमोज़.'),
  dish('momos', 'Paneer Momos (5 pieces)', 'પનીર મોમોઝ (૫ નંગ)', 'पनीर मोमोज़ (5 पीस)', 100, 'paneerMomos', 'Five crispy fried paneer momos served with spicy dip.', 'સ્પાઇસી ડિપ સાથે પાંચ ક્રિસ્પી ફ્રાઇડ પનીર મોમોઝ.', 'स्पाइसी डिप के साथ पाँच क्रिस्पी फ्राइड पनीर मोमोज़.', { popular: true }),

  dish('starters', 'Cheese Ball (5 pieces)', 'ચીઝ બોલ (૫ નંગ)', 'चीज़ बॉल (5 पीस)', 60, 'cheeseBalls', 'Five golden crispy cheese balls with a soft cheesy centre.', 'સોફ્ટ ચીઝી સેન્ટરવાળા પાંચ ગોલ્ડન ક્રિસ્પી ચીઝ બોલ.', 'सॉफ्ट चीज़ी सेंटर वाले पाँच गोल्डन क्रिस्पी चीज़ बॉल.', { popular: true }),
  dish('starters', 'Garlic Bread with Cheese (4 pieces)', 'ચીઝ સાથે ગાર્લિક બ્રેડ (૪ નંગ)', 'चीज़ के साथ गार्लिक ब्रेड (4 पीस)', 70, 'garlicBread', 'Four baked garlic bread pieces topped with melted cheese.', 'પીગળેલા ચીઝ સાથેના ચાર બેકડ ગાર્લિક બ્રેડ પીસ.', 'पिघले हुए चीज़ वाले चार बेक्ड गार्लिक ब्रेड पीस.'),
  dish('starters', 'Supreme Garlic Bread with Cheese (4 pieces)', 'સુપ્રીમ ચીઝ ગાર્લિક બ્રેડ (૪ નંગ)', 'सुप्रीम चीज़ गार्लिक ब्रेड (4 पीस)', 90, 'garlicBread', 'Four loaded garlic bread pieces with extra cheese and herbs.', 'વધારાના ચીઝ અને હર્બ્સ સાથેના ચાર લોડેડ ગાર્લિક બ્રેડ પીસ.', 'एक्स्ट्रा चीज़ और हर्ब्स वाले चार लोडेड गार्लिक ब्रेड पीस.', { popular: true }),

  dish('beverages', 'Cold Coffee (Parcel extra ₹5)', 'કોલ્ડ કોફી (પાર્સલ વધારાના ₹૫)', 'कोल्ड कॉफी (पार्सल अतिरिक्त ₹5)', 30, 'coldCoffee', 'Chilled creamy cold coffee, parcel packing costs ₹5 extra.', 'ઠંડી ક્રીમી કોલ્ડ કોફી; પાર્સલ પેકિંગ માટે ₹૫ વધારાના.', 'ठंडी क्रीमी कोल्ड कॉफी; पार्सल पैकिंग के लिए ₹5 अतिरिक्त.'),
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

function csv(value) { return `"${String(value ?? '').replaceAll('"', '""')}"`; }
function xml(value) { return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;'); }
function excelColumn(number) {
  let out = ''; let n = number;
  while (n > 0) { const remainder = (n - 1) % 26; out = String.fromCharCode(65 + remainder) + out; n = Math.floor((n - 1) / 26); }
  return out;
}
function parseCsv(text) {
  const rows = []; let row = []; let value = ''; let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { value += '"'; i += 1; continue; }
    if (char === '"') { quoted = !quoted; continue; }
    if (!quoted && char === ',') { row.push(value); value = ''; continue; }
    if (!quoted && (char === '\n' || char === '\r')) { if (char === '\r' && text[i + 1] === '\n') i += 1; if (row.length || value) { row.push(value); rows.push(row); } row = []; value = ''; continue; }
    value += char;
  }
  if (row.length || value) { row.push(value); rows.push(row); }
  return rows;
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
for (const filename of Object.values(localAssets)) if (!fs.existsSync(path.join(ASSET_DIR, filename))) throw new Error(`Missing asset: ${filename}`);

const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const media = db.storage.from('media');
const publicUrl = (storagePath) => `${media.getPublicUrl(storagePath).data.publicUrl}?v=${CACHE_VERSION}`;
let restaurantId = null;
let userId = null;
const createdSharedPaths = [];
const uploadedPaths = [];

try {
  const existing = must(await db.from('restaurants').select('id').eq('slug', RESTAURANT.slug).maybeSingle(), 'check slug');
  if (existing) throw new Error(`Restaurant slug already exists: ${RESTAURANT.slug}`);
  const syntheticEmail = `mobile-${MOBILE}@phone.restaurant.local`;
  const { data: userPage, error: usersError } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersError) throw new Error(`check mobile account: ${usersError.message}`);
  if ((userPage?.users ?? []).some((user) => user.email?.toLowerCase() === syntheticEmail)) throw new Error(`Mobile account already exists: ${MOBILE}`);

  const restaurant = must(await db.from('restaurants').insert({
    name: RESTAURANT.name, slug: RESTAURANT.slug, plan: RESTAURANT.plan, city: RESTAURANT.city,
    state: RESTAURANT.state, pincode: RESTAURANT.pincode, address_line: RESTAURANT.address,
    legal_name: RESTAURANT.name, enabled_locales: ['en', 'hi', 'gu'], default_locale: 'gu',
  }).select('id').single(), 'create restaurant');
  restaurantId = restaurant.id;
  must(await db.from('tables').insert([{ restaurant_id: restaurantId, table_number: 1 }, { restaurant_id: restaurantId, table_number: 2 }]), 'create tables');
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurantId, p_plan: RESTAURANT.plan }), 'apply free plan');
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: `${RESTAURANT.address}\nGoogle Maps: ${MAP_URL}` }).eq('restaurant_id', restaurantId), 'save contact');

  const ownerPassword = `Gta-${crypto.randomBytes(10).toString('base64url')}`;
  const owner = must(await db.auth.admin.createUser({ email: syntheticEmail, password: ownerPassword, email_confirm: true }), 'create owner account');
  userId = owner.user.id;
  must(await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: userId, p_email: null, p_name: RESTAURANT.name, p_role: 'owner', p_invited_by: null, p_mobile: MOBILE }), 'add owner');

  const categoryRows = must(await db.from('categories').insert(categories.map((category, index) => ({
    restaurant_id: restaurantId, name: category.name, sort_order: index + 1, icon: category.icon,
    translations: { hi: { name: category.hi }, gu: { name: category.gu } },
  }))).select('id,name'), 'create categories');
  const categoryId = (key) => categoryRows.find((row) => row.name === categories.find((category) => category.key === key).name).id;

  const imageUrls = {};
  for (const [key, storagePath] of Object.entries(sharedAssetPaths)) {
    const filename = localAssets[key];
    const name = path.basename(storagePath);
    const listed = must(await media.list('shared/menu', { search: name, limit: 100 }), `check shared asset ${name}`);
    if (!listed.some((row) => row.name === name)) {
      const buffer = await sharp(path.join(ASSET_DIR, filename)).ensureAlpha().resize(960, 960, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86, alphaQuality: 100 }).toBuffer();
      must(await media.upload(storagePath, buffer, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' }), `upload shared asset ${name}`);
      createdSharedPaths.push(storagePath);
    }
    imageUrls[key] = publicUrl(storagePath);
  }

  const imageFor = (asset) => {
    if (asset === 'friedMomos') return `${reuse.friedMomos}?v=${CACHE_VERSION}`;
    if (asset === 'paneerMomos') return `${reuse.paneerMomos}?v=${CACHE_VERSION}`;
    return imageUrls[asset];
  };
  const itemRows = dishes.map((item, index) => ({
    restaurant_id: restaurantId, category_id: categoryId(item.category), name: item.name, description: item.description,
    price: item.price, dietary: item.dietary, is_available: item.isAvailable, is_popular: item.popular,
    spice_level: item.spice, prep_minutes: item.prep, sort_order: index + 1, image_url: imageFor(item.asset),
    translations: { hi: { name: item.hi, description: item.descriptionHi }, gu: { name: item.gu, description: item.descriptionGu } },
    options: item.options, badges: item.popular ? ['must_try'] : [],
  }));
  must(await db.from('menu_items').insert(itemRows), 'create menu items');

  const logoBuffer = await sharp(path.join(ASSET_DIR, localAssets.logo)).trim({ background: { r: 255, g: 255, b: 255, alpha: 1 } }).ensureAlpha().resize(1200, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
  const logoPath = `${restaurantId}/brand/logo.webp`;
  must(await media.upload(logoPath, logoBuffer, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' }), 'upload logo');
  uploadedPaths.push(logoPath);
  const logoUrl = publicUrl(logoPath);
  must(await db.from('restaurants').update({ logo_url: logoUrl }).eq('id', restaurantId), 'save logo');

  const guestUrl = `https://www.restonu.in/r/${RESTAURANT.slug}?menu=v2`;
  const onboardingPath = path.join(ROOT, 'onboarding', 'customer-onboarding.csv');
  const headers = ['restaurant_id', 'restaurant_name', 'slug', 'owner_login_id', 'owner_password', 'plan', 'contact_phone', 'city', 'address', 'status', 'guest_menu_url'];
  const row = [restaurantId, RESTAURANT.name, RESTAURANT.slug, MOBILE, ownerPassword, RESTAURANT.plan, MOBILE, RESTAURANT.city, RESTAURANT.address, 'active', guestUrl];
  fs.mkdirSync(path.dirname(onboardingPath), { recursive: true });
  const currentCsv = fs.existsSync(onboardingPath) ? fs.readFileSync(onboardingPath, 'utf8').trimEnd() : headers.map(csv).join(',');
  fs.writeFileSync(onboardingPath, `${currentCsv}\r\n${row.map(csv).join(',')}\r\n`, 'utf8');
  writeOnboardingXlsx(parseCsv(fs.readFileSync(onboardingPath, 'utf8')), path.join(ROOT, 'onboarding', 'customer-onboarding.xlsx'));

  console.log(JSON.stringify({ restaurantId, name: RESTAURANT.name, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, plan: RESTAURANT.plan, tables: 2, address: RESTAURANT.address, mapUrl: MAP_URL, guestUrl, dishes: dishes.length, categories: categories.length, languages: ['en', 'hi', 'gu'], reusedAssetFamilies: ['fried momos', 'paneer momos'], sharedGeneratedAssetFamilies: Object.keys(sharedAssetPaths), logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await media.remove(uploadedPaths);
  if (createdSharedPaths.length) await media.remove(createdSharedPaths);
  throw error;
}
