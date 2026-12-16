#!/usr/bin/env node
// One-time onboarding for Dev Cheese Aloopuri.
// Each distinct dish visual is uploaded once; size/portion choices reuse that image.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, strToU8 } from 'fflate';
import { createClient } from '@supabase/supabase-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSET_DIR = path.join(ROOT, 'tmp', 'dev-cheese-aloopuri-assets');
const MOBILE = '7698403484';
const CACHE_VERSION = 'dev-cheese-aloopuri-20261215-r2';
const RESTAURANT = {
  name: 'Dev Cheese Aloopuri',
  slug: 'dev-cheese-aloopuri',
  plan: 'free',
  address: 'BRTS station, Vesu Canal Rd, near Setubandh Hills, Hight, Yoginagar Society, Puna, Surat, Gujarat 395011',
  city: 'Surat', state: 'Gujarat', pincode: '395011',
};

const localAssets = {
  logo: 'logo-generated.png',
  plainAloopuri: 'plain-aloopuri.png', cheeseAloopuri: 'cheese-aloopuri.png', papdiAloopuri: 'papdi-aloopuri.png',
  sevPapdiMayoAloopuri: 'sev-papdi-mayo-aloopuri.png', sevPapdiCheeseAloopuri: 'sev-papdi-cheese-aloopuri.png',
  specialChocolateAloopuri: 'special-chocolate-aloopuri.png', creamyAloopuri: 'creamy-aloopuri.png',
  cheeseCreamyAloopuri: 'cheese-creamy-aloopuri.png', whiteChutneyAloopuri: 'white-chutney-aloopuri.png',
  cheeseWhiteChutneyAloopuri: 'cheese-white-chutney-aloopuri.png', cheeseCreamyPapdi: 'cheese-creamy-papdi.png',
  steamMomos: 'steam-momos.png', cheeseMomos: 'cheese-momos.png', friedMomos: 'fried-momos.png',
  friedCheeseMomos: 'fried-cheese-momos.png', periPeriMomos: 'peri-peri-momos.png', kurkuriMomos: 'kurkuri-momos.png',
  cheeseKurkuriMomos: 'cheese-kurkuri-momos.png', plainBombayBhel: 'plain-bombay-bhel.png', cheeseBombayBhel: 'cheese-bombay-bhel.png',
  khavsa: 'khavsa.png', sevjanKhavsa: 'sevjan-khavsa.png', cheeseKhavsa: 'cheese-khavsa.png', khavsaPapdi: 'khavsa-papdi.png',
  specialGrillKhavsa: 'special-grill-khavsa.png', mayonnaiseSevjanPuff: 'mayonnaise-sevjan-puff.png', cheeseSevjanPuff: 'cheese-sevjan-puff.png',
  masalaPuff: 'masala-puff.png', butterPuff: 'butter-puff.png', plainPuff: 'plain-puff.png', chinesePuff: 'chinese-puff.png',
  waterBottle: 'water-bottle.png',
};

const categories = [
  { key: 'aloopuri', name: 'Aloopuri', gu: 'આલુપુરી', hi: 'आलूपुरी', icon: 'lunch_dining' },
  { key: 'momos', name: 'Momos', gu: 'મોમોઝ', hi: 'मोमोज़', icon: 'ramen_dining' },
  { key: 'bombay-bhel', name: 'Bombay Bhel', gu: 'બોમ્બે ભેળ', hi: 'बॉम्बे भेल', icon: 'tapas' },
  { key: 'khavsa', name: 'Khavsa', gu: 'ખાવસા', hi: 'खावसा', icon: 'soup_kitchen' },
  { key: 'puff', name: 'Puff', gu: 'પફ', hi: 'पफ', icon: 'bakery_dining' },
  { key: 'drinks', name: 'Drinks', gu: 'પીણાં', hi: 'पेय', icon: 'local_drink' },
];

const optionGroup = (id, names, choices) => ({
  id, name: names, kind: 'single', min: 1, max: 1,
  choices: choices.map(([choiceId, choiceName, price], index) => ({ id: choiceId, name: choiceName, delta: price - choices[0][2], available: true, isDefault: index === 0 })),
});
const size = (small, large) => optionGroup('size', { en: 'Size', hi: 'साइज़', gu: 'કદ' }, [
  ['small', { en: 'Small', hi: 'छोटी', gu: 'નાની' }, small],
  ['large', { en: 'Large', hi: 'बड़ी', gu: 'મોટી' }, large],
]);
const portion = (half, full) => optionGroup('portion', { en: 'Portion', hi: 'पोर्टशन', gu: 'પોર્શન' }, [
  ['half', { en: 'Half', hi: 'हाफ', gu: 'હાફ' }, half],
  ['full', { en: 'Full', hi: 'फुल', gu: 'ફુલ' }, full],
]);
const dish = (category, name, gu, hi, description, descriptionGu, descriptionHi, price, asset, extra = {}) => ({
  category, name, gu, hi, description, descriptionGu, descriptionHi, price, asset, dietary: 'veg', isAvailable: true,
  prep: extra.prep ?? 8, spice: extra.spice ?? null, popular: Boolean(extra.popular), options: extra.options ? [extra.options] : [],
});

const dishes = [
  dish('aloopuri', 'Plain Aloopuri', 'સાદી આલુપુરી', 'सादी आलूपुरी', 'Soft potato chaat with crisp puri, sev, chutneys and coriander.', 'નરમ બટેટા ચાટ સાથે કરકરી પુરી, સેવ, ચટણી અને કોથમીર.', 'नरम आलू चाट के साथ कुरकुरी पुरी, सेव, चटनी और धनिया।', 30, 'plainAloopuri', { options: size(30, 40), popular: true }),
  dish('aloopuri', 'Cheese Aloopuri', 'ચીઝ આલુપુરી', 'चीज़ आलूपुरी', 'Aloopuri finished with melted cheese, sev and fresh chutneys.', 'મેલ્ટેડ ચીઝ, સેવ અને તાજી ચટણી સાથેની આલુપુરી.', 'पिघले चीज़, सेव और ताज़ी चटनी वाली आलूपुरी।', 60, 'cheeseAloopuri', { options: size(60, 70), popular: true }),
  dish('aloopuri', 'Papdi Aloopuri', 'પાપડી આલુપુરી', 'पापड़ी आलूपुरी', 'Potato chaat with crisp papdi, sev and tangy chutneys.', 'કરકરી પાપડી, સેવ અને ખાટી-મીઠી ચટણી સાથેની બટેટા ચાટ.', 'कुरकुरी पापड़ी, सेव और खट्टी-मीठी चटनी वाली आलू चाट।', 35, 'papdiAloopuri', { options: size(35, 45) }),
  dish('aloopuri', 'Sev Papdi Mayo Aloopuri', 'સેવ પાપડી મેયો આલુપુરી', 'सेव पापड़ी मेयो आलूपुरी', 'Crisp papdi and sev with creamy mayonnaise over potato chaat.', 'બટેટા ચાટ પર કરકરી પાપડી, સેવ અને ક્રીમી મેયો.', 'आलू चाट पर कुरकुरी पापड़ी, सेव और क्रीमी मेयो।', 40, 'sevPapdiMayoAloopuri', { options: size(40, 50) }),
  dish('aloopuri', 'Sev Papdi Cheese Aloopuri', 'સેવ પાપડી ચીઝ આલુપુરી', 'सेव पापड़ी चीज़ आलूपुरी', 'Crisp papdi, sev and melted cheese over spiced potato chaat.', 'મસાલેદાર બટેટા ચાટ પર પાપડી, સેવ અને મેલ્ટેડ ચીઝ.', 'मसालेदार आलू चाट पर पापड़ी, सेव और पिघला चीज़।', 70, 'sevPapdiCheeseAloopuri', { options: size(70, 80), popular: true }),
  dish('aloopuri', 'Special Chocolate Aloopuri', 'સ્પેશિયલ ચોકલેટ આલુપુરી', 'स्पेशल चॉकलेट आलूपुरी', 'A playful chocolate-sauce fusion version of the street-style aloo puri.', 'સ્ટ્રીટ-સ્ટાઇલ આલુપુરીનું ચોકલેટ સોસવાળું ફ્યુઝન વર્ઝન.', 'स्ट्रीट-स्टाइल आलूपुरी का चॉकलेट सॉस वाला फ्यूज़न वर्ज़न।', 90, 'specialChocolateAloopuri', { options: size(90, 100) }),
  dish('aloopuri', 'Creamy Aloopuri', 'ક્રીમી આલુપુરી', 'क्रीमी आलूपुरी', 'Aloopuri with a smooth creamy sauce, sev and coriander.', 'સ્મૂથ ક્રીમી સોસ, સેવ અને કોથમીર સાથેની આલુપુરી.', 'स्मूद क्रीमी सॉस, सेव और धनिया वाली आलूपुरी।', 40, 'creamyAloopuri', { options: size(40, 50) }),
  dish('aloopuri', 'Cheese Creamy Aloopuri', 'ચીઝ ક્રીમી આલુપુરી', 'चीज़ क्रीमी आलूपुरी', 'Creamy aloo puri topped with melted cheese and sev.', 'ક્રીમી આલુપુરી પર મેલ્ટેડ ચીઝ અને સેવ.', 'क्रीमी आलूपुरी पर पिघला चीज़ और सेव।', 70, 'cheeseCreamyAloopuri', { options: size(70, 80), popular: true }),
  dish('aloopuri', 'White Chutney Aloopuri', 'વ્હાઇટ ચટણી આલુપુરી', 'व्हाइट चटनी आलूपुरी', 'Aloopuri finished with cool white chutney, sev and coriander.', 'ઠંડી વ્હાઇટ ચટણી, સેવ અને કોથમીર સાથેની આલુપુરી.', 'ठंडी व्हाइट चटनी, सेव और धनिया वाली आलूपुरी।', 40, 'whiteChutneyAloopuri', { options: size(40, 50) }),
  dish('aloopuri', 'Cheese White Chutney Aloopuri', 'ચીઝ વ્હાઇટ ચટણી આલુપુરી', 'चीज़ व्हाइट चटनी आलूपुरी', 'White chutney aloo puri with melted cheese and sev.', 'વ્હાઇટ ચટણી આલુપુરી પર મેલ્ટેડ ચીઝ અને સેવ.', 'व्हाइट चटनी आलूपुरी पर पिघला चीज़ और सेव।', 70, 'cheeseWhiteChutneyAloopuri', { options: size(70, 80) }),
  dish('aloopuri', 'Cheese Creamy Papdi', 'ચીઝ ક્રીમી પાપડી', 'चीज़ क्रीमी पापड़ी', 'Crisp papdi with creamy sauce, cheese, sev and chutneys.', 'ક્રીમી સોસ, ચીઝ, સેવ અને ચટણીવાળી કરકરી પાપડી.', 'क्रीमी सॉस, चीज़, सेव और चटनी वाली कुरकुरी पापड़ी।', 60, 'cheeseCreamyPapdi', { options: size(60, 80) }),

  dish('momos', 'Steam Momos', 'સ્ટીમ મોમોઝ', 'स्टीम मोमोज़', 'Steamed vegetable momos with red chili dipping sauce.', 'લાલ ચટણી સાથેના નરમ સ્ટીમ વેજિટેબલ મોમોઝ.', 'लाल चटनी के साथ नरम स्टीम वेजिटेबल मोमोज़।', 40, 'steamMomos', { options: portion(40, 80), popular: true }),
  dish('momos', 'Cheese Momos', 'ચીઝ મોમોઝ', 'चीज़ मोमोज़', 'Steamed momos filled with vegetables and melted cheese.', 'શાકભાજી અને મેલ્ટેડ ચીઝ ભરેલા સ્ટીમ મોમોઝ.', 'सब्ज़ियों और पिघले चीज़ से भरे स्टीम मोमोज़।', 80, 'cheeseMomos', { options: portion(80, 100), popular: true }),
  dish('momos', 'Fried Momos', 'ફ્રાઇડ મોમોઝ', 'फ्राइड मोमोज़', 'Crisp golden fried momos with spicy dipping sauce.', 'મસાલેદાર ચટણી સાથેના કરકરા ગોલ્ડન ફ્રાઇડ મોમોઝ.', 'मसालेदार चटनी के साथ कुरकुरे गोल्डन फ्राइड मोमोज़।', 60, 'friedMomos', { options: portion(60, 80) }),
  dish('momos', 'Fried Cheese Momos', 'ફ્રાઇડ ચીઝ મોમોઝ', 'फ्राइड चीज़ मोमोज़', 'Crisp fried momos with a melted cheese filling.', 'મેલ્ટેડ ચીઝ ભરેલા કરકરા ફ્રાઇડ મોમોઝ.', 'पिघले चीज़ से भरे कुरकुरे फ्राइड मोमोज़।', 100, 'friedCheeseMomos', { options: portion(100, 120), popular: true }),
  dish('momos', 'Peri Peri Momos', 'પેરી પેરી મોમોઝ', 'पेरी पेरी मोमोज़', 'Crisp momos tossed in peri-peri spice and herbs.', 'પેરી પેરી મસાલા અને હર્બ્સમાં ટોસ કરેલા કરકરા મોમોઝ.', 'पेरी पेरी मसाले और हर्ब्स में टॉस किए कुरकुरे मोमोज़।', 100, 'periPeriMomos', { options: portion(100, 110), spice: 2 }),
  dish('momos', 'Kurkuri Momos', 'કુરકુરી મોમોઝ', 'कुरकुरी मोमोज़', 'Deeply crisp crumb-coated momos with red chutney.', 'લાલ ચટણી સાથેના ક્રિસ્પી ક્રમ્બ-કોટેડ મોમોઝ.', 'लाल चटनी के साथ क्रिस्पी क्रम्ब-कोटेड मोमोज़।', 90, 'kurkuriMomos', { options: portion(90, 120), popular: true }),
  dish('momos', 'Cheese Kurkuri Momos', 'ચીઝ કુરકુરી મોમોઝ', 'चीज़ कुरकुरी मोमोज़', 'Crunchy crumb-coated momos with a melted cheese filling.', 'મેલ્ટેડ ચીઝ ભરેલા કરકરા કુરકુરી મોમોઝ.', 'पिघले चीज़ से भरे कुरकुरे कुरकुरी मोमोज़।', 120, 'cheeseKurkuriMomos', { options: portion(120, 140) }),

  dish('bombay-bhel', 'Plain Bombay Bhel', 'સાદી બોમ્બે ભેળ', 'सादी बॉम्बे भेल', 'Fresh crunchy bhel with puffed rice, sev, onion, tomato and chutneys.', 'મમરા, સેવ, ડુંગળી, ટામેટા અને ચટણીવાળી તાજી કરકરી ભેળ.', 'मुरमुरा, सेव, प्याज़, टमाटर और चटनी वाली ताज़ी कुरकुरी भेल।', 30, 'plainBombayBhel', { options: size(30, 50), popular: true }),
  dish('bombay-bhel', 'Cheese Bombay Bhel', 'ચીઝ બોમ્બે ભેળ', 'चीज़ बॉम्बे भेल', 'Bombay bhel topped with melted cheese and sev.', 'મેલ્ટેડ ચીઝ અને સેવવાળી બોમ્બે ભેળ.', 'पिघले चीज़ और सेव वाली बॉम्बे भेल।', 60, 'cheeseBombayBhel', { options: size(60, 80), popular: true }),

  dish('khavsa', 'Khavsa', 'ખાવસા', 'खावसा', 'Creamy coconut curry with noodles, sev, peanuts and fried garlic.', 'નૂડલ્સ, સેવ, સીંગદાણા અને તળેલા લસણવાળી ક્રીમી કોકોનટ કરી.', 'नूडल्स, सेव, मूंगफली और तले लहसुन वाली क्रीमी कोकोनट करी।', 40, 'khavsa', { popular: true, spice: 1 }),
  dish('khavsa', 'Sevjan Khavsa', 'સેવજાન ખાવસા', 'सेवजन खावसा', 'Khavsa finished with extra sev, peanuts, fried garlic and coriander.', 'વધુ સેવ, સીંગદાણા, તળેલું લસણ અને કોથમીરવાળું ખાવસા.', 'अतिरिक्त सेव, मूंगफली, तला लहसुन और धनिया वाला खावसा।', 50, 'sevjanKhavsa', { popular: true, spice: 1 }),
  dish('khavsa', 'Cheese Khavsa', 'ચીઝ ખાવસા', 'चीज़ खावसा', 'Creamy coconut khavsa finished with melted cheese.', 'મેલ્ટેડ ચીઝ સાથેનું ક્રીમી કોકોનટ ખાવસા.', 'पिघले चीज़ वाला क्रीमी कोकोनट खावसा।', 50, 'cheeseKhavsa', { spice: 1 }),
  dish('khavsa', 'Khavsa Papdi', 'ખાવસા પાપડી', 'खावसा पापड़ी', 'Creamy khavsa topped with crisp papdi, sev and peanuts.', 'કરકરી પાપડી, સેવ અને સીંગદાણા સાથેનું ક્રીમી ખાવસા.', 'कुरकुरी पापड़ी, सेव और मूंगफली वाला क्रीमी खावसा।', 45, 'khavsaPapdi', { spice: 1 }),
  dish('khavsa', 'Special Grill Khavsa', 'સ્પેશિયલ ગ્રીલ ખાવસા', 'स्पेशल ग्रिल खावसा', 'Khavsa with smoky grilled vegetables and crunchy toppings.', 'સ્મોકી ગ્રીલ શાકભાજી અને કરકરી ટોપિંગ્સવાળું ખાવસા.', 'स्मोकी ग्रिल सब्ज़ियों और कुरकुरी टॉपिंग वाला खावसा।', 60, 'specialGrillKhavsa', { popular: true, spice: 1 }),

  dish('puff', 'Mayonnaise Sevjan Puff', 'મેયોનીઝ સેવજાન પફ', 'मेयोनीज़ सेवजन पफ', 'Golden flaky puff with savory filling, mayonnaise and sevjan.', 'સેવજાન અને મેયોનીઝ સાથેનો ગોલ્ડન ફ્લેકી પફ.', 'सेवजन और मेयोनीज़ वाला गोल्डन फ्लेकी पफ।', 50, 'mayonnaiseSevjanPuff', { popular: true }),
  dish('puff', 'Cheese Sevjan Puff', 'ચીઝ સેવજાન પફ', 'चीज़ सेवजन पफ', 'Flaky puff with savory filling, melted cheese and sevjan.', 'મેલ્ટેડ ચીઝ અને સેવજાન સાથેનો ફ્લેકી પફ.', 'पिघले चीज़ और सेवजन वाला फ्लेकी पफ।', 50, 'cheeseSevjanPuff', { popular: true }),
  dish('puff', 'Masala Puff', 'મસાલા પફ', 'मसाला पफ', 'Crisp flaky puff filled with spiced vegetables.', 'મસાલેદાર શાકભાજીના ભરાવણવાળો કરકરો પફ.', 'मसालेदार सब्ज़ियों की फिलिंग वाला कुरकुरा पफ।', 30, 'masalaPuff'),
  dish('puff', 'Butter Puff', 'બટર પફ', 'बटर पफ', 'Golden flaky puff finished with a buttery glaze.', 'બટરની ચમક સાથેનો ગોલ્ડન ફ્લેકી પફ.', 'बटर की चमक वाला गोल्डन फ्लेकी पफ।', 25, 'butterPuff'),
  dish('puff', 'Plain Puff', 'સાદા પફ', 'सादा पफ', 'Simple crisp bakery-style vegetable puff.', 'સાદો કરકરો બેકરી-સ્ટાઇલ વેજિટેબલ પફ.', 'सादा कुरकुरा बेकरी-स्टाइल वेजिटेबल पफ।', 20, 'plainPuff'),
  dish('puff', 'Chinese Puff', 'ચાઇનીઝ પફ', 'चाइनीज़ पफ', 'Flaky puff filled with Indo-Chinese vegetables and sauce.', 'ઇન્ડો-ચાઇનીઝ શાકભાજી અને સોસવાળો ફ્લેકી પફ.', 'इंडो-चाइनीज़ सब्ज़ियों और सॉस वाला फ्लेकी पफ।', 30, 'chinesePuff'),

  dish('drinks', 'Cold Drink', 'કોલ્ડ્રિંક', 'कोल्ड ड्रिंक', 'A chilled soft drink.', 'ઠંડું સોફ્ટ ડ્રિંક.', 'ठंडा सॉफ्ट ड्रिंक।', 20, 'shared:Cold Drink'),
  dish('drinks', 'Chhas', 'છાસ', 'छाछ', 'Chilled Gujarati buttermilk.', 'ઠંડી ગુજરાતી છાસ.', 'ठंडी गुजराती छाछ।', 20, 'shared:Chhas'),
  dish('drinks', 'Water Bottle', 'પાણીની બોટલ', 'पानी की बोतल', 'Chilled sealed mineral water bottle.', 'ઠંડી સીલબંધ મિનરલ વોટરની બોટલ.', 'ठंडी सीलबंद मिनरल वॉटर की बोतल।', 10, 'waterBottle', { options: size(10, 20) }),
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
function password() { return `Dev-${crypto.randomBytes(9).toString('base64url')}`; }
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
  must(await db.from('platform_accounts').update({ contact_name: RESTAURANT.name, contact_phone: MOBILE, city: RESTAURANT.city, notes: `${RESTAURANT.address}\nPure veg street-food stall; menu prepared in Amul butter where applicable.` }).eq('restaurant_id', restaurantId), 'save contact');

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
  console.log(JSON.stringify({ restaurantId, name: RESTAURANT.name, slug: RESTAURANT.slug, loginId: MOBILE, password: ownerPassword, plan: RESTAURANT.plan, guestUrl, dishes: dishes.length, categories: categories.length, optionRows: dishes.filter((item) => item.options.length).length, languages: ['en', 'hi', 'gu'], uploadedDistinctDishAssets: distinctFiles.length, reusedDrinkAssets: ['Cold Drink', 'Chhas'], logoUrl }, null, 2));
} catch (error) {
  if (restaurantId) await db.from('restaurants').delete().eq('id', restaurantId);
  if (userId) await db.auth.admin.deleteUser(userId);
  if (uploadedPaths.length) await db.storage.from('media').remove(uploadedPaths);
  throw error;
}
