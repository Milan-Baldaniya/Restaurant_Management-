// The icon on a category's tab in the guest menu (docs/menu/guest-v2-spec.md; src/lib/menu/category-icons.ts) and how the owner's choice travels: `iconFromName` over many real
// menu names in English, Hindi and Gujarati script, `categoryIconOf`, the demo's category save and its guest menu, the live guest mapping, and the messages of the Icon field.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';
import { messageOf, keysOf, placeholdersOf } from './helpers/admin-messages.mjs';
import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON, categoryIconOf, iconFromName, isCategoryIcon } from '../../src/lib/menu/category-icons.ts';
import { toGuestMenu } from '../../src/lib/services/supabase/guest-mappers.ts';

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {
    return true;
  },
  setInterval: (...args) => globalThis.setInterval(...args),
  clearInterval: (...args) => globalThis.clearInterval(...args),
};

registerAtAlias();
const { readDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_MENU, DEMO_RESTAURANT } = await import('../../src/lib/services/mock/demo-data.ts');
const { adminCatalog } = await import('../../src/lib/services/mock/admin-catalog.ts');
const { guestMenu } = await import('../../src/lib/services/mock/guest-menu.ts');

beforeEach(() => store.clear());

const iconOf = (en, hi, gu) => iconFromName({ ...(en === undefined ? {} : { en }), ...(hi === undefined ? {} : { hi }), ...(gu === undefined ? {} : { gu }) });

/** Every row: [the name as typed, the icon it should give]. A wrong row says which name it was. */
function expectIcons(rows, language) {
  for (const [name, expected] of rows) assert.equal(iconFromName({ [language]: name }), expected, `${language}: ${JSON.stringify(name)}`);
}

// ── The list the owner picks from ───────────────────────────────────────────────────────────────────────────────────────────
test('the picker has 24 distinct glyph names, `isCategoryIcon` knows exactly them, and the default is one of them', () => {
  assert.equal(CATEGORY_ICONS.length, 24);
  assert.equal(new Set(CATEGORY_ICONS).size, 24);
  for (const name of CATEGORY_ICONS) assert.match(name, /^[a-z][a-z0-9_]{1,39}$/, 'the database check categories_icon_shape would let it through');
  for (const name of CATEGORY_ICONS) assert.equal(isCategoryIcon(name), true, name);
  for (const bad of ['', 'Restaurant', 'pizza', 'local_pizza ', null, undefined, 3, {}, ['restaurant']]) assert.equal(isCategoryIcon(bad), false, String(bad));
  assert.ok(isCategoryIcon(DEFAULT_CATEGORY_ICON));
  assert.equal(DEFAULT_CATEGORY_ICON, 'restaurant');
});

// ── English ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('English names: the common sections of an Indian menu get the icon they should', () => {
  expectIcons(
    [
      ['Starters', 'tapas'], ['Appetizers', 'tapas'], ['Snacks', 'tapas'], ['Chaat', 'tapas'], ['Farsan', 'tapas'], ['Pakoda & bhajiya', 'tapas'], ['Veg starters', 'tapas'], ['Paneer starters', 'tapas'],
      ['Main course', 'dinner_dining'], ['Mains', 'dinner_dining'], ['Sabzi', 'dinner_dining'], ['Dal', 'dinner_dining'], ['Paneer', 'dinner_dining'], ['Curries', 'dinner_dining'], ['North Indian', 'dinner_dining'],
      ['Punjabi', 'dinner_dining'], ['Pasta', 'dinner_dining'], ['Veg', 'dinner_dining'],
      ['Breads', 'bakery_dining'], ['Roti', 'bakery_dining'], ['Rotis & naans', 'bakery_dining'], ['Tandoori roti', 'bakery_dining'], ['Paratha', 'bakery_dining'], ['Kulcha', 'bakery_dining'], ['Bakery', 'bakery_dining'],
      ['Rice', 'rice_bowl'], ['Rice & biryani', 'rice_bowl'], ['Biryani', 'rice_bowl'], ['Pulao', 'rice_bowl'], ['Khichdi', 'rice_bowl'], ['Chicken biryani', 'rice_bowl'], ['Steamed rice', 'rice_bowl'],
      ['South Indian', 'rice_bowl'], ['Dosa', 'rice_bowl'], ['Idli & vada', 'rice_bowl'], ['Uttapam', 'rice_bowl'],
      ['Chinese', 'ramen_dining'], ['Noodles', 'ramen_dining'], ['Hakka noodles', 'ramen_dining'], ['Manchurian', 'ramen_dining'], ['Momos', 'ramen_dining'], ['Chinese starters', 'ramen_dining'], ['Thai', 'ramen_dining'],
      ['Soup', 'soup_kitchen'], ['Soups', 'soup_kitchen'], ['Soups & salads', 'soup_kitchen'], ['Chicken soup', 'soup_kitchen'],
      ['Pizza', 'local_pizza'], ['Pizzas', 'local_pizza'], ['Pizza & pasta', 'local_pizza'],
      ['Burgers', 'lunch_dining'], ['Veg burgers', 'lunch_dining'], ['Sandwiches', 'lunch_dining'], ['Grilled sandwich', 'lunch_dining'], ['Burgers & sandwiches', 'lunch_dining'],
      ['Fast food', 'fastfood'], ['Fries', 'fastfood'], ['Rolls & wraps', 'fastfood'], ['Pav bhaji', 'fastfood'], ['Street food', 'fastfood'], ['Frankie', 'fastfood'],
      ['Thali', 'restaurant_menu'], ['Gujarati thali', 'restaurant_menu'], ['Meals', 'restaurant_menu'], ['Lunch', 'restaurant_menu'], ['Dinner', 'restaurant_menu'], ['Special thali', 'restaurant_menu'],
      ['Combos', 'takeout_dining'], ['Combo meals', 'takeout_dining'], ['Lunch combo', 'takeout_dining'], ['Meal box', 'takeout_dining'], ['Family pack', 'takeout_dining'],
      ['Breakfast', 'breakfast_dining'], ['Poha & upma', 'breakfast_dining'], ['Toast', 'breakfast_dining'], ['Pancakes', 'breakfast_dining'],
      ['Seafood', 'set_meal'], ['Fish', 'set_meal'], ['Prawns', 'set_meal'], ['Sushi', 'set_meal'],
      ['Non-veg', 'kebab_dining'], ['Non veg starters', 'kebab_dining'], ['NONVEG', 'kebab_dining'], ['Chicken', 'kebab_dining'], ['Mutton', 'kebab_dining'], ['Kebabs', 'kebab_dining'], ['Tandoori', 'kebab_dining'],
      ['Grill', 'kebab_dining'], ['Tikka', 'kebab_dining'], ['Paneer tikka', 'kebab_dining'], ['Sizzlers', 'kebab_dining'],
      ['Egg', 'egg_alt'], ['Egg dishes', 'egg_alt'], ['Omelette', 'egg_alt'], ['Eggs', 'egg_alt'],
      ['Coffee', 'local_cafe'], ['Cold coffee', 'local_cafe'], ['Tea & coffee', 'local_cafe'], ['Hot beverages', 'local_cafe'], ['Cafe', 'local_cafe'],
      ['Tea', 'emoji_food_beverage'], ['Chai', 'emoji_food_beverage'], ['Masala chai', 'emoji_food_beverage'], ['Green tea', 'emoji_food_beverage'],
      ['Ice cream', 'icecream'], ['Ice creams', 'icecream'], ['Kulfi', 'icecream'], ['Desserts', 'icecream'], ['Sweets', 'icecream'], ['Mithai', 'icecream'], ['Indian sweets', 'icecream'], ['Falooda', 'icecream'],
      ['Cakes', 'cake'], ['Pastries', 'cake'], ['Brownies', 'cake'], ['Cakes & desserts', 'cake'],
      ['Cookies', 'cookie'], ['Biscuits', 'cookie'],
      ['Drinks', 'local_bar'], ['Beverages', 'local_bar'], ['Cold drinks', 'local_bar'], ['Juices', 'local_bar'], ['Fresh juice', 'local_bar'], ['Lassi', 'local_bar'], ['Chaas', 'local_bar'], ['Buttermilk', 'local_bar'],
      ['Shakes', 'local_bar'], ['Milkshakes', 'local_bar'], ['Mocktails', 'local_bar'], ['Soda', 'local_bar'], ['Sweet lassi', 'local_bar'], ['Cocktails', 'local_bar'],
      ['Salads', 'nutrition'], ['Fruits', 'nutrition'], ['Healthy', 'nutrition'], ['Raita', 'nutrition'],
      ['Specials', 'brunch_dining'], ["Chef's special", 'brunch_dining'], ["Today's special", 'brunch_dining'], ['Platters', 'brunch_dining'], ['Brunch', 'brunch_dining'], ['Signature', 'brunch_dining'], ['Buffet', 'brunch_dining'],
    ],
    'en',
  );
});

test('English names: case, spaces and punctuation do not matter, and several spellings of a word are one word', () => {
  for (const spelling of ['BREADS', 'breads', 'BrEaDs', '  Breads  ', 'Breads!', '*** breads ***', 'Bread / Roti', 'Breads (tandoor)']) assert.equal(iconOf(spelling), 'bakery_dining', spelling);
  for (const spelling of ['Biryani', 'Biriyani', 'Briyani', 'Biryaani', 'Veg. Biryani']) assert.equal(iconOf(spelling), 'rice_bowl', spelling);
  for (const spelling of ['Kebab', 'Kabab', 'Kabob', 'Seekh kebab']) assert.equal(iconOf(spelling), 'kebab_dining', spelling);
  for (const spelling of ['Chaat', 'Chat', 'Chats', 'CHAAT CORNER']) assert.equal(iconOf(spelling), 'tapas', spelling);
  for (const spelling of ['Idli', 'Idly', 'Iddli']) assert.equal(iconOf(spelling), 'rice_bowl', spelling);
  for (const spelling of ['Chinese', 'Chineese', 'Indo-Chinese']) assert.equal(iconOf(spelling), 'ramen_dining', spelling);
  for (const spelling of ['Lassi', 'Lassy', 'Lassis']) assert.equal(iconOf(spelling), 'local_bar', spelling);
  for (const spelling of ['Desserts', 'Dessert', 'DESSERT MENU', 'Desert']) assert.equal(iconOf(spelling), 'icecream', spelling);
  assert.equal(iconOf('Chef’s special'), 'brunch_dining', 'a curly apostrophe');
  assert.equal(iconOf('Rolls & Wraps'), 'fastfood', 'an ampersand');
});

test('a word matches a whole word of the name, never a piece of one', () => {
  // "tea" is in "steamed", "ham" in "hamburger", "bar" in "barfi", "roll" in "controller": none of those is the thing itself.
  assert.equal(iconOf('Steamed vegetables'), 'dinner_dining', 'vegetables (its own word), not tea');
  assert.equal(iconOf('Steamed momos'), 'ramen_dining');
  assert.equal(iconOf('Steak'), DEFAULT_CATEGORY_ICON, 'steak is not tea');
  assert.equal(iconOf('Teatime'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Cakewalk'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Breadth'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Eggplant'), DEFAULT_CATEGORY_ICON, 'eggplant is not egg');
  assert.equal(iconOf('Soupçon'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Riceland'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Pizzeria'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Combination'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf('Cafeteria'), DEFAULT_CATEGORY_ICON);
});

test('the more specific food wins over the more general one, and a main course word is the weakest of all', () => {
  assert.equal(iconOf('Tandoori breads'), 'bakery_dining');
  assert.equal(iconOf('Tandoori starters'), 'kebab_dining');
  assert.equal(iconOf('Chicken noodles'), 'ramen_dining');
  assert.equal(iconOf('Chicken burger'), 'lunch_dining');
  assert.equal(iconOf('Egg fried rice'), 'rice_bowl');
  assert.equal(iconOf('Egg rolls'), 'fastfood');
  assert.equal(iconOf('Fruit cake'), 'cake');
  assert.equal(iconOf('Fruit juice'), 'local_bar');
  assert.equal(iconOf('Ice cream shakes'), 'icecream');
  assert.equal(iconOf('Cold coffee & shakes'), 'local_cafe');
  assert.equal(iconOf('Veg main course'), 'dinner_dining');
  assert.equal(iconOf('Veg soup'), 'soup_kitchen');
  assert.equal(iconOf('Dal rice'), 'rice_bowl');
  assert.equal(iconOf('Pav bhaji'), 'fastfood');
  assert.equal(iconOf('Vada pav'), 'fastfood');
  assert.equal(iconOf('Vada'), 'rice_bowl');
  assert.equal(iconOf('Pani puri'), 'tapas');
  assert.equal(iconOf('Special starters'), 'tapas');
  assert.equal(iconOf('Chef special paneer'), 'dinner_dining');
});

test('an unknown name, an empty name and odd input give the default (a fork and knife), never an error', () => {
  for (const name of ['Zzz', 'Our menu', 'Kids menu', 'Sides', 'Today', 'abc 123', '12345', '!!!', '', '   ', '\n\t']) assert.equal(iconOf(name), DEFAULT_CATEGORY_ICON, JSON.stringify(name));
  assert.equal(iconFromName({}), DEFAULT_CATEGORY_ICON);
  assert.equal(iconFromName({ en: '', hi: '', gu: '' }), DEFAULT_CATEGORY_ICON);
  assert.equal(iconFromName({ en: undefined }), DEFAULT_CATEGORY_ICON);
  assert.equal(iconFromName(null), DEFAULT_CATEGORY_ICON);
  assert.equal(iconFromName(undefined), DEFAULT_CATEGORY_ICON);
  assert.equal(iconFromName({ en: 42, hi: null }), DEFAULT_CATEGORY_ICON, 'a value that is not text is ignored');
  assert.equal(iconFromName({ en: 'Breads', hi: 42 }), 'bakery_dining');
  assert.equal(iconOf('x'.repeat(5000)), DEFAULT_CATEGORY_ICON);
});

// ── Hindi ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('Hindi names (Devanagari): the same sections', () => {
  expectIcons(
    [
      ['स्टार्टर्स', 'tapas'], ['स्नैक्स', 'tapas'], ['चाट', 'tapas'], ['नमकीन', 'tapas'], ['समोसा', 'tapas'], ['पानी पूरी', 'tapas'], ['पकोड़े', 'tapas'], ['ढोकला', 'tapas'],
      ['मुख्य व्यंजन', 'dinner_dining'], ['दाल', 'dinner_dining'], ['दाल तड़का', 'dinner_dining'], ['सब्ज़ी', 'dinner_dining'], ['सब्जियाँ', 'dinner_dining'], ['पनीर', 'dinner_dining'], ['पास्ता', 'dinner_dining'],
      ['पंजाबी', 'dinner_dining'], ['नॉर्थ इंडियन', 'dinner_dining'], ['वेज', 'dinner_dining'], ['मेन कोर्स', 'dinner_dining'],
      ['रोटी और नान', 'bakery_dining'], ['रोटी', 'bakery_dining'], ['रोटियाँ', 'bakery_dining'], ['नान', 'bakery_dining'], ['पराठे', 'bakery_dining'], ['परांठा', 'bakery_dining'], ['कुलचे', 'bakery_dining'], ['ब्रेड', 'bakery_dining'], ['बेकरी', 'bakery_dining'], ['तंदूरी रोटी', 'bakery_dining'],
      ['चावल', 'rice_bowl'], ['चावल और बिरयानी', 'rice_bowl'], ['बिर्यानी', 'rice_bowl'], ['बिरयानी', 'rice_bowl'], ['पुलाव', 'rice_bowl'], ['खिचड़ी', 'rice_bowl'], ['साउथ इंडियन', 'rice_bowl'], ['डोसा', 'rice_bowl'], ['इडली', 'rice_bowl'], ['उत्तपम', 'rice_bowl'], ['सांभर', 'rice_bowl'],
      ['चाइनीज़', 'ramen_dining'], ['चाइनीज', 'ramen_dining'], ['चायनीज', 'ramen_dining'], ['नूडल्स', 'ramen_dining'], ['मंचूरियन', 'ramen_dining'], ['मोमोज़', 'ramen_dining'], ['चाइनीज़ स्टार्टर', 'ramen_dining'],
      ['सूप', 'soup_kitchen'], ['सूप और सलाद', 'soup_kitchen'],
      ['पिज़्ज़ा', 'local_pizza'], ['पिज्जा', 'local_pizza'], ['पीज़ा', 'local_pizza'],
      ['बर्गर', 'lunch_dining'], ['सैंडविच', 'lunch_dining'], ['बर्गर और सैंडविच', 'lunch_dining'],
      ['फास्ट फूड', 'fastfood'], ['पाव भाजी', 'fastfood'], ['वड़ा पाव', 'fastfood'], ['रोल', 'fastfood'], ['फ्रेंच फ्राइज़', 'fastfood'],
      ['थाली', 'restaurant_menu'], ['गुजराती थाली', 'restaurant_menu'], ['भोजन', 'restaurant_menu'], ['लंच', 'restaurant_menu'], ['डिनर', 'restaurant_menu'],
      ['कॉम्बो', 'takeout_dining'], ['कोम्बो', 'takeout_dining'], ['लंच कॉम्बो', 'takeout_dining'], ['पार्सल', 'takeout_dining'],
      ['नाश्ता', 'breakfast_dining'], ['ब्रेकफास्ट', 'breakfast_dining'], ['पोहा', 'breakfast_dining'], ['उपमा', 'breakfast_dining'], ['सुबह का नाश्ता', 'breakfast_dining'],
      ['सीफूड', 'set_meal'], ['सी फूड', 'set_meal'], ['मछली', 'set_meal'], ['झींगा', 'set_meal'],
      ['नॉन-वेज', 'kebab_dining'], ['नॉन वेज', 'kebab_dining'], ['नॉनवेज', 'kebab_dining'], ['चिकन', 'kebab_dining'], ['मटन', 'kebab_dining'], ['कबाब', 'kebab_dining'], ['तंदूरी', 'kebab_dining'], ['ग्रिल्ड', 'kebab_dining'], ['टिक्का', 'kebab_dining'],
      ['अंडा', 'egg_alt'], ['अंडे', 'egg_alt'], ['ऑमलेट', 'egg_alt'],
      ['कॉफ़ी', 'local_cafe'], ['कॉफी', 'local_cafe'], ['चाय और कॉफी', 'local_cafe'], ['गर्म पेय', 'local_cafe'],
      ['चाय', 'emoji_food_beverage'], ['मसाला चाय', 'emoji_food_beverage'],
      ['आइसक्रीम', 'icecream'], ['आईसक्रीम', 'icecream'], ['कुल्फी', 'icecream'], ['मिठाई', 'icecream'], ['मिठाइयाँ', 'icecream'], ['डेज़र्ट', 'icecream'], ['डेसर्ट', 'icecream'], ['रसमलाई', 'icecream'], ['रस मलाई', 'icecream'], ['गुलाब जामुन', 'icecream'],
      ['केक', 'cake'], ['पेस्ट्री', 'cake'],
      ['बिस्कुट', 'cookie'], ['कुकीज़', 'cookie'],
      ['पेय', 'local_bar'], ['पेय पदार्थ', 'local_bar'], ['जूस', 'local_bar'], ['लस्सी', 'local_bar'], ['लस्सी और छाछ', 'local_bar'], ['शेक', 'local_bar'], ['शरबत', 'local_bar'], ['ठंडाई', 'local_bar'], ['मॉकटेल', 'local_bar'], ['कोल्ड ड्रिंक', 'local_bar'], ['ठंडे पेय', 'local_bar'], ['आम का रस', 'local_bar'],
      ['सलाद', 'nutrition'], ['फल', 'nutrition'], ['रायता', 'nutrition'],
      ['स्पेशल', 'brunch_dining'], ['शेफ स्पेशल', 'brunch_dining'], ['खास', 'brunch_dining'], ['बुफे', 'brunch_dining'],
    ],
    'hi',
  );
});

test('Hindi spellings that owners mix up are one word: the nukta dot, chandrabindu or anusvara, long or short i and u', () => {
  for (const spelling of ['पिज़्ज़ा', 'पिज्ज़ा', 'पिज्जा', 'पीज्जा']) assert.equal(iconOf(undefined, spelling), 'local_pizza', spelling);
  for (const spelling of ['कॉफ़ी', 'कॉफी', 'कॉफ़ि']) assert.equal(iconOf(undefined, spelling), 'local_cafe', spelling);
  for (const spelling of ['रोटियाँ', 'रोटियां', 'रोटी']) assert.equal(iconOf(undefined, spelling), 'bakery_dining', spelling);
  for (const spelling of ['आइसक्रीम', 'आईसक्रीम', 'आइसक्रिम']) assert.equal(iconOf(undefined, spelling), 'icecream', spelling);
  for (const spelling of ['पकोड़े', 'पकोडे', 'पकौड़ा']) assert.equal(iconOf(undefined, spelling), 'tapas', spelling);
  for (const spelling of ['नूडल्स', 'नुडल्स', 'नूडल']) assert.equal(iconOf(undefined, spelling), 'ramen_dining', spelling);
  assert.equal(iconOf(undefined, '  रोटी   और  नान  '), 'bakery_dining', 'extra spaces');
  assert.equal(iconOf(undefined, 'रोटी, नान।'), 'bakery_dining', 'a danda and a comma');
});

test('Hindi short words are whole words: चाय (tea) is not चाइनीज़ or चाट, नान (naan) is not नॉन-वेज, दाल is not दालचीनी', () => {
  assert.equal(iconOf(undefined, 'चाय'), 'emoji_food_beverage');
  assert.equal(iconOf(undefined, 'चाट'), 'tapas');
  assert.equal(iconOf(undefined, 'चाइनीज़'), 'ramen_dining');
  assert.equal(iconOf(undefined, 'नान'), 'bakery_dining');
  assert.equal(iconOf(undefined, 'नॉन वेज'), 'kebab_dining');
  assert.equal(iconOf(undefined, 'पूरी'), DEFAULT_CATEGORY_ICON, 'puri on its own is bread, snack and breakfast: no guess');
  assert.equal(iconOf(undefined, 'नानी का घर'), DEFAULT_CATEGORY_ICON, 'नानी is not नान');
});

// ── Gujarati ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('Gujarati names: the same sections', () => {
  expectIcons(
    [
      ['સ્ટાર્ટર્સ', 'tapas'], ['સ્નેક્સ', 'tapas'], ['ચાટ', 'tapas'], ['ફરસાણ', 'tapas'], ['નાસ્તો', 'tapas'], ['ખમણ ઢોકળા', 'tapas'], ['ઢોકળા', 'tapas'], ['ભેળ', 'tapas'], ['સમોસા', 'tapas'], ['પાણી પૂરી', 'tapas'], ['પાણીપુરી', 'tapas'], ['નમકીન', 'tapas'],
      ['મુખ્ય વાનગીઓ', 'dinner_dining'], ['દાળ', 'dinner_dining'], ['શાક', 'dinner_dining'], ['પનીર', 'dinner_dining'], ['પાસ્તા', 'dinner_dining'], ['પંજાબી', 'dinner_dining'], ['મેન કોર્સ', 'dinner_dining'], ['વેજ', 'dinner_dining'],
      ['રોટી અને નાન', 'bakery_dining'], ['રોટલી', 'bakery_dining'], ['રોટલા', 'bakery_dining'], ['નાન', 'bakery_dining'], ['પરાઠા', 'bakery_dining'], ['ભાખરી', 'bakery_dining'], ['થેપલા', 'bakery_dining'], ['બ્રેડ', 'bakery_dining'], ['બેકરી', 'bakery_dining'],
      ['ભાત', 'rice_bowl'], ['ભાત અને બિરયાની', 'rice_bowl'], ['બિરયાની', 'rice_bowl'], ['પુલાવ', 'rice_bowl'], ['ખીચડી', 'rice_bowl'], ['દાળ ભાત', 'rice_bowl'], ['સાઉથ ઈન્ડિયન', 'rice_bowl'], ['ઢોસા', 'rice_bowl'], ['ઈડલી', 'rice_bowl'], ['ઇડલી', 'rice_bowl'], ['ઉત્તપમ', 'rice_bowl'], ['સંભાર', 'rice_bowl'],
      ['ચાઈનીઝ', 'ramen_dining'], ['ચાઇનીઝ', 'ramen_dining'], ['નૂડલ્સ', 'ramen_dining'], ['મંચુરિયન', 'ramen_dining'], ['મોમોઝ', 'ramen_dining'],
      ['સૂપ', 'soup_kitchen'], ['સૂપ અને સલાડ', 'soup_kitchen'],
      ['પિઝા', 'local_pizza'], ['પીઝા', 'local_pizza'],
      ['બર્ગર', 'lunch_dining'], ['સેન્ડવિચ', 'lunch_dining'], ['બર્ગર અને સેન્ડવિચ', 'lunch_dining'],
      ['ફાસ્ટ ફૂડ', 'fastfood'], ['પાવ ભાજી', 'fastfood'], ['વડાપાવ', 'fastfood'], ['રોલ', 'fastfood'], ['દાબેલી', 'fastfood'],
      ['થાળી', 'restaurant_menu'], ['ગુજરાતી થાળી', 'restaurant_menu'], ['ભોજન', 'restaurant_menu'], ['લંચ', 'restaurant_menu'], ['ડિનર', 'restaurant_menu'],
      ['કૉમ્બો', 'takeout_dining'], ['કોમ્બો', 'takeout_dining'], ['લંચ કોમ્બો', 'takeout_dining'], ['પાર્સલ', 'takeout_dining'],
      ['બ્રેકફાસ્ટ', 'breakfast_dining'], ['પોહા', 'breakfast_dining'], ['ઉપમા', 'breakfast_dining'],
      ['સીફૂડ', 'set_meal'], ['માછલી', 'set_meal'], ['ઝીંગા', 'set_meal'],
      ['નોન વેજ', 'kebab_dining'], ['નોનવેજ', 'kebab_dining'], ['ચિકન', 'kebab_dining'], ['મટન', 'kebab_dining'], ['કબાબ', 'kebab_dining'], ['તંદૂરી', 'kebab_dining'], ['ગ્રિલ્ડ', 'kebab_dining'], ['ટિક્કા', 'kebab_dining'],
      ['ઈંડા', 'egg_alt'], ['ઇંડા', 'egg_alt'], ['ઓમલેટ', 'egg_alt'],
      ['કોફી', 'local_cafe'], ['ચા અને કોફી', 'local_cafe'], ['ગરમ પીણાં', 'local_cafe'],
      ['ચા', 'emoji_food_beverage'], ['ચાય', 'emoji_food_beverage'], ['ચાઈ', 'emoji_food_beverage'], ['મસાલા ચા', 'emoji_food_beverage'],
      ['આઈસ્ક્રીમ', 'icecream'], ['આઇસક્રીમ', 'icecream'], ['કુલ્ફી', 'icecream'], ['મીઠાઈ', 'icecream'], ['મીઠાઈઓ', 'icecream'], ['ડેઝર્ટ', 'icecream'], ['રસમલાઈ', 'icecream'], ['ગુલાબ જાંબુ', 'icecream'],
      ['કેક', 'cake'], ['પેસ્ટ્રી', 'cake'],
      ['બિસ્કિટ', 'cookie'], ['કૂકીઝ', 'cookie'],
      ['પીણાં', 'local_bar'], ['પીણા', 'local_bar'], ['જ્યુસ', 'local_bar'], ['લસ્સી', 'local_bar'], ['લસ્સી અને છાશ', 'local_bar'], ['છાશ', 'local_bar'], ['શેક', 'local_bar'], ['શરબત', 'local_bar'], ['ઠંડાઈ', 'local_bar'], ['મોકટેલ', 'local_bar'], ['કોલ્ડ ડ્રિંક', 'local_bar'], ['ઠંડા પીણાં', 'local_bar'], ['કેરીનો રસ', 'local_bar'],
      ['સલાડ', 'nutrition'], ['ફળ', 'nutrition'], ['રાયતું', 'nutrition'],
      ['સ્પેશિયલ', 'brunch_dining'], ['શેફ સ્પેશિયલ', 'brunch_dining'], ['ખાસ', 'brunch_dining'], ['બુફે', 'brunch_dining'],
    ],
    'gu',
  );
});

test('Gujarati spellings are one word too (long and short i and u, the two letters la), and short words stay whole words', () => {
  for (const spelling of ['ઈડલી', 'ઇડલી']) assert.equal(iconOf(undefined, undefined, spelling), 'rice_bowl', spelling);
  for (const spelling of ['આઈસ્ક્રીમ', 'આઇસ્ક્રીમ', 'આઈસક્રીમ', 'આઇસક્રિમ']) assert.equal(iconOf(undefined, undefined, spelling), 'icecream', spelling);
  for (const spelling of ['ચાઈનીઝ', 'ચાઇનીઝ', 'ચાયનીઝ', 'ચાઈનીસ']) assert.equal(iconOf(undefined, undefined, spelling), 'ramen_dining', spelling);
  for (const spelling of ['થાળી', 'થાલી']) assert.equal(iconOf(undefined, undefined, spelling), 'restaurant_menu', spelling);
  for (const spelling of ['રોટલી', 'રોટલા', 'રોટી']) assert.equal(iconOf(undefined, undefined, spelling), 'bakery_dining', spelling);
  assert.equal(iconOf(undefined, undefined, 'ચા'), 'emoji_food_beverage');
  assert.equal(iconOf(undefined, undefined, 'ચાસણી'), DEFAULT_CATEGORY_ICON, 'ચાસણી (syrup) is not ચા (tea)');
  assert.equal(iconOf(undefined, undefined, 'ચાટ'), 'tapas');
  assert.equal(iconOf(undefined, undefined, 'નાન'), 'bakery_dining');
  assert.equal(iconOf(undefined, undefined, 'નાનું ભોજન'), 'restaurant_menu', 'નાનું (small) is not નાન; ભોજન is a meal');
  assert.equal(iconOf(undefined, undefined, 'નાનું'), DEFAULT_CATEGORY_ICON);
  assert.equal(iconOf(undefined, undefined, 'ઈંડિયન ફૂડ'), DEFAULT_CATEGORY_ICON, 'ઈંડિયન (Indian) is not ઈંડા (egg)');
  assert.equal(iconOf(undefined, undefined, 'વડોદરા સ્પેશિયલ'), 'brunch_dining', 'વડોદરા is not વડા');
});

// ── A name written in several languages at once, and Latin letters in a Hindi or Gujarati name ─────────────────────────────────
test('a name is read in every language it is written in, so one language can carry the word', () => {
  assert.equal(iconOf('Breads', 'रोटी और नान', 'રોટી અને નાન'), 'bakery_dining');
  assert.equal(iconOf('Our favourites', 'रोटी और नान'), 'bakery_dining', 'only the Hindi name has a word');
  assert.equal(iconOf('Our favourites', undefined, 'ચા'), 'emoji_food_beverage', 'only the Gujarati name has a word');
  assert.equal(iconOf('', 'पेय', ''), 'local_bar', 'English left empty');
  assert.equal(iconOf('Zzz', 'कुछ और', 'બીજું કંઈ'), DEFAULT_CATEGORY_ICON);
  // Hinglish: Latin letters in a Hindi or Gujarati name still count, and so does Hindi in an English one.
  assert.equal(iconOf(undefined, 'Roti aur Naan'), 'bakery_dining');
  assert.equal(iconOf(undefined, undefined, 'Pizza ane Pasta'), 'local_pizza');
  assert.equal(iconOf('Cold drinks / ठंडे पेय'), 'local_bar');
  assert.equal(iconOf('Starters (स्टार्टर)'), 'tapas');
});

test('the demo restaurant\'s six categories get these icons while the owner has not chosen one (the guest tabs show them)', () => {
  const want = { 'cat-starters': 'tapas', 'cat-mains': 'dinner_dining', 'cat-breads': 'bakery_dining', 'cat-desserts': 'icecream', 'cat-drinks': 'local_bar', 'cat-combos': 'takeout_dining' };
  assert.deepEqual(DEMO_MENU.map((c) => c.id), Object.keys(want));
  for (const category of DEMO_MENU) {
    assert.equal(category.icon, undefined, `${category.id} is left on Automatic in the seed`);
    assert.equal(categoryIconOf(category), want[category.id], category.id);
  }
});

test('every icon of the picker can also be what a name gives, so none is a dead end (the default is the one an unknown name gets)', () => {
  const given = new Set();
  const samples = [
    'Starters', 'Main course', 'Breads', 'Rice', 'Chinese', 'Soup', 'Pizza', 'Burgers', 'Fast food', 'Thali', 'Combos', 'Breakfast', 'Seafood', 'Non-veg', 'Egg', 'Coffee', 'Tea', 'Ice cream', 'Cakes', 'Cookies',
    'Drinks', 'Salads', 'Specials', 'Zzz',
  ];
  for (const name of samples) given.add(iconOf(name));
  assert.deepEqual([...CATEGORY_ICONS].filter((icon) => !given.has(icon)), [], 'an icon no name asks for');
  for (const icon of given) assert.ok(isCategoryIcon(icon), icon);
});

test('whatever the name, the answer is always one of the 24 icons', () => {
  const words = ['bread', 'पनीर', 'ચા', 'x', 'Special', 'Soup', 'rice', 'ice cream', 'नॉन वेज', 'દાળ', '12', 'Pani Puri', "Chef's", '  '];
  for (const a of words) for (const b of words) assert.ok(isCategoryIcon(iconOf(`${a} ${b}`)), `${a} ${b}`);
});

// ── categoryIconOf: the owner's choice first ────────────────────────────────────────────────────────────────────────────────
test('categoryIconOf: the owner\'s icon wins, anything else falls back to the name, then the default', () => {
  const desserts = { en: 'Desserts', hi: 'मिठाई' };
  assert.equal(categoryIconOf({ icon: 'local_bar', name: desserts }), 'local_bar', 'the choice beats the name');
  assert.equal(categoryIconOf({ icon: 'cookie' }), 'cookie', 'a choice needs no name');
  assert.equal(categoryIconOf({ icon: null, name: desserts }), 'icecream', 'null is Automatic');
  assert.equal(categoryIconOf({ name: desserts }), 'icecream', 'no icon key is Automatic');
  assert.equal(categoryIconOf({ icon: undefined, name: desserts }), 'icecream');
  assert.equal(categoryIconOf({ icon: '', name: desserts }), 'icecream', 'an empty string is no choice');
  assert.equal(categoryIconOf({ icon: 'not_a_glyph', name: desserts }), 'icecream', 'a stored name this app does not know is treated as none');
  assert.equal(categoryIconOf({ icon: 'Cake', name: desserts }), 'icecream', 'the list is exact: case matters');
  assert.equal(categoryIconOf({ icon: 42, name: desserts }), 'icecream', 'a value that is not text');
  assert.equal(categoryIconOf({ icon: 'bogus' }), DEFAULT_CATEGORY_ICON, 'no good icon and no name');
  assert.equal(categoryIconOf({}), DEFAULT_CATEGORY_ICON);
  assert.equal(categoryIconOf({ name: {} }), DEFAULT_CATEGORY_ICON);
  for (const icon of CATEGORY_ICONS) assert.equal(categoryIconOf({ icon, name: { en: 'Soup' } }), icon, icon);
});

// ── The live guest mapping: `guest_menu` sends `icon` on each category ──────────────────────────────────────────────────────
test('guest_menu: a category keeps the icon the database sends (a name, or null for Automatic), junk reads as null, and a function that does not send it leaves it out', () => {
  const sent = [
    { id: 'c1', name: { en: 'Starters' }, sortOrder: 1, icon: 'tapas', items: [] },
    { id: 'c2', name: { en: 'Breads' }, sortOrder: 2, icon: null, items: [] },
    { id: 'c3', name: { en: 'Drinks' }, sortOrder: 3, items: [] },
    { id: 'c4', name: { en: 'Soups' }, sortOrder: 4, icon: 42, items: [] },
    { id: 'c5', name: { en: 'Mains' }, sortOrder: 5, icon: { bad: true }, items: [] },
    { id: 'c6', name: { en: 'Combos' }, sortOrder: 6, icon: 'a_glyph_from_a_newer_app', items: [] },
  ];
  const [c1, c2, c3, c4, c5, c6] = toGuestMenu(sent);
  assert.equal(c1.icon, 'tapas');
  assert.equal(c2.icon, null);
  assert.equal('icon' in c3, false, 'not sent: not invented');
  assert.equal(c4.icon, null);
  assert.equal(c5.icon, null);
  assert.equal(c6.icon, 'a_glyph_from_a_newer_app', 'the mapping does not judge names: categoryIconOf does');
  assert.deepEqual(toGuestMenu(sent).map((c) => categoryIconOf(c)), ['tapas', 'bakery_dining', 'local_bar', 'soup_kitchen', 'dinner_dining', 'takeout_dining']);
  // Nothing else about the category or its dishes changed.
  assert.deepEqual([c1.id, c1.name, c1.sortOrder, c1.items], ['c1', { en: 'Starters' }, 1, []]);
});

// ── The demo's guest menu and its category save ─────────────────────────────────────────────────────────────────────────────
const R = DEMO_RESTAURANT;
const { menu } = adminCatalog;
const category = async (id) => (await menu.list(R)).find((c) => c.id === id);
const stored = (id) => readDb().menu.find((c) => c.id === id);
const snapshot = () => JSON.stringify(readDb().menu);

test('demo guest menu: a category the owner gave an icon sends it, one on Automatic sends null or nothing, junk becomes null', () => {
  const sent = guestMenu([
    { id: 'a', name: { en: 'Breads' }, sortOrder: 1, icon: 'cookie', items: [] },
    { id: 'b', name: { en: 'Breads' }, sortOrder: 2, icon: null, items: [] },
    { id: 'c', name: { en: 'Breads' }, sortOrder: 3, items: [] },
    { id: 'd', name: { en: 'Breads' }, sortOrder: 4, icon: 7, items: [] },
  ]);
  assert.deepEqual(sent.map((c) => ('icon' in c ? c.icon : 'absent')), ['cookie', null, 'absent', null]);
  assert.deepEqual(sent.map(categoryIconOf), ['cookie', 'bakery_dining', 'bakery_dining', 'bakery_dining']);
  // The seeded demo menu: no category has an icon key, so the guest sees none either.
  assert.equal(guestMenu(DEMO_MENU).some((c) => 'icon' in c), false);
});

test('demo: choosing an icon is saved, listed, and reaches the guest menu', async () => {
  const saved = await menu.saveCategory(R, { id: 'cat-breads', name: { en: 'Breads', hi: 'रोटी और नान', gu: 'રોટી અને નાન' }, icon: 'cookie' });
  assert.equal(saved.icon, 'cookie');
  assert.equal((await category('cat-breads')).icon, 'cookie');
  assert.equal(stored('cat-breads').icon, 'cookie');
  const guest = guestMenu(readDb().menu).find((c) => c.id === 'cat-breads');
  assert.equal(guest.icon, 'cookie');
  assert.equal(categoryIconOf(guest), 'cookie');
  assert.equal(guest.items.length, DEMO_MENU.find((c) => c.id === 'cat-breads').items.length, 'the dishes are untouched');
  assert.equal(stored('cat-breads').sortOrder, 3, 'so is the position');
});

test('demo: a new category with an icon, and one without (Automatic, no icon key)', async () => {
  const withIcon = await menu.saveCategory(R, { id: '', name: { en: 'Chaat' }, icon: 'local_cafe' });
  assert.equal(withIcon.icon, 'local_cafe');
  assert.equal(stored(withIcon.id).icon, 'local_cafe');
  const without = await menu.saveCategory(R, { id: '', name: { en: 'Pizzas' } });
  assert.equal('icon' in without, false, 'nothing said, nothing stored');
  assert.equal(categoryIconOf(stored(without.id)), 'local_pizza');
  const automatic = await menu.saveCategory(R, { id: '', name: { en: 'Soups' }, icon: null });
  assert.equal(automatic.icon, null);
  assert.equal(categoryIconOf(automatic), 'soup_kitchen');
});

test('demo: Automatic (null) clears a chosen icon, and a save that does not mention the icon keeps it', async () => {
  const name = { en: 'Breads', hi: 'रोटी और नान' };
  await menu.saveCategory(R, { id: 'cat-breads', name, icon: 'cake' });
  // A rename from somewhere that knows nothing about icons (the dish form, an old screen): the icon stays.
  const renamed = await menu.saveCategory(R, { id: 'cat-breads', name: { en: 'Naan and roti', hi: 'रोटी और नान' } });
  assert.equal(renamed.icon, 'cake');
  assert.equal(stored('cat-breads').icon, 'cake');
  assert.deepEqual(stored('cat-breads').name, { en: 'Naan and roti', hi: 'रोटी और नान' });
  // `icon: undefined` is the same as not mentioning it.
  await menu.saveCategory(R, { id: 'cat-breads', name, icon: undefined });
  assert.equal(stored('cat-breads').icon, 'cake');
  // A position change keeps it too.
  const moved = await menu.saveCategory(R, { id: 'cat-breads', name, sortOrder: 1 });
  assert.equal(moved.icon, 'cake');
  assert.equal(moved.sortOrder, 1);
  // Automatic.
  const cleared = await menu.saveCategory(R, { id: 'cat-breads', name, icon: null });
  assert.equal(cleared.icon, null);
  assert.equal(stored('cat-breads').icon, null);
  assert.equal(categoryIconOf(guestMenu(readDb().menu).find((c) => c.id === 'cat-breads')), 'bakery_dining', 'the guest is back to the name');
  // A category that had no icon key and is saved without one stays without.
  await menu.saveCategory(R, { id: 'cat-drinks', name: { en: 'Drinks', hi: 'पेय', gu: 'પીણાં' } });
  assert.equal('icon' in stored('cat-drinks'), false);
});

test('demo: moving, renaming another category and deleting one keep every other category\'s icon', async () => {
  await menu.saveCategory(R, { id: 'cat-desserts', name: { en: 'Desserts' }, icon: 'cake' });
  await menu.saveCategory(R, { id: 'cat-drinks', name: { en: 'Drinks' }, icon: 'local_cafe' });
  await menu.reorderCategories(R, ['cat-drinks', 'cat-desserts']);
  await menu.saveCategory(R, { id: 'cat-starters', name: { en: 'Small plates' } });
  await menu.deleteCategory(R, 'cat-mains');
  assert.equal(stored('cat-desserts').icon, 'cake');
  assert.equal(stored('cat-drinks').icon, 'local_cafe');
  assert.equal(stored('cat-starters')?.icon, undefined);
  assert.deepEqual(readDb().menu.map((c) => c.id), ['cat-drinks', 'cat-desserts', 'cat-starters', 'cat-breads', 'cat-combos']);
});

test('demo: an icon that is not on the list is refused and nothing is written, like the live adapter', async () => {
  const before = snapshot();
  for (const icon of ['pizza_box', 'Cake', '', 'cake ', 7, {}, ['cake']]) {
    await assert.rejects(menu.saveCategory(R, { id: 'cat-breads', name: { en: 'Breads' }, icon }), /icon-invalid/, JSON.stringify(icon));
    await assert.rejects(menu.saveCategory(R, { id: '', name: { en: 'New one' }, icon }), /icon-invalid/, JSON.stringify(icon));
  }
  assert.equal(snapshot(), before);
  // The name is checked too, and still says what it said before.
  await assert.rejects(menu.saveCategory(R, { id: 'cat-breads', name: { hi: 'रोटी' }, icon: 'cake' }), /English/);
  assert.equal(snapshot(), before);
});

test('demo: every icon of the picker can be saved and read back', async () => {
  for (const icon of CATEGORY_ICONS) {
    const saved = await menu.saveCategory(R, { id: 'cat-breads', name: { en: 'Breads' }, icon });
    assert.equal(saved.icon, icon);
    assert.equal(stored('cat-breads').icon, icon);
    assert.equal(categoryIconOf(guestMenu(readDb().menu).find((c) => c.id === 'cat-breads')), icon);
  }
});

// ── Messages of the Icon field ──────────────────────────────────────────────────────────────────────────────────────────────
test('messages: the Icon field and a name for each of the 24 icons exist in English, Hindi and Gujarati, with the same placeholders, and Hindi and Gujarati are in their own script', () => {
  const group = (lang) => keysOf('adminCatalog', lang).filter((key) => key.startsWith('adminCatalog.categoryIcon.'));
  const en = group('en');
  assert.deepEqual(group('hi'), en);
  assert.deepEqual(group('gu'), en);
  assert.deepEqual(
    en.filter((key) => key.includes('.names.')).map((key) => key.split('.names.')[1]),
    [...CATEGORY_ICONS],
    'one name per icon, in the picker order',
  );
  for (const key of en) {
    const english = messageOf('en', key);
    assert.ok(english && english.trim() === english, key);
    assert.deepEqual(placeholdersOf(messageOf('hi', key)), placeholdersOf(english), `hi ${key}`);
    assert.deepEqual(placeholdersOf(messageOf('gu', key)), placeholdersOf(english), `gu ${key}`);
    assert.match(messageOf('hi', key), /[ऀ-ॿ]/, `hi ${key} is Hindi`);
    assert.match(messageOf('gu', key), /[઀-૿]/, `gu ${key} is Gujarati`);
    assert.doesNotMatch(english, /[ऀ-෿]/, `en ${key} is English`);
  }
  // Names that tell icons apart: no two icons share a name in one language (a screen reader would read two buttons the same).
  for (const lang of ['en', 'hi', 'gu']) {
    const names = CATEGORY_ICONS.map((icon) => messageOf(lang, `adminCatalog.categoryIcon.names.${icon}`));
    assert.equal(new Set(names).size, names.length, `${lang}: names are unique`);
  }
  for (const [key, placeholder] of [['automaticFrom', ['icon']], ['rowLabel', ['icon']], ['label', []], ['hint', []], ['automatic', []]]) {
    assert.deepEqual(placeholdersOf(messageOf('en', `adminCatalog.categoryIcon.${key}`)), placeholder, key);
  }
});
