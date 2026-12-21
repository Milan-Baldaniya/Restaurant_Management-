// Deterministic demo restaurant served for the slug "demo". Same data on every run, so a page can be reviewed (and
// tested) without a database. Fourteen dishes cover every state a card must handle: all three FSSAI markers, a popular
// pick, a sold-out dish, and all three languages. Three of them also show the options feature: a required Half/Full size
// (Veg biryani), optional extras (Garlic naan), a plate with two required "choose one" groups (Paneer butter masala, one
// choice sold out) and tags (best seller, chef special, must try, new, thali, today's special). Dish ids, names and base
// prices are what the end-to-end tests read, so they never change; the dishes the tests add to the cart with one tap
// (Paneer tikka, Dal makhani, Butter chicken, Butter naan, Sweet lassi) have no options, because a dish with options
// opens its sheet instead.
// A sixth category, "Combos", shows the combo feature (docs/menu/combo-spec.md): one combo made of the menu's own dishes and the solo dish that exists
// only to sit inside it (a papad, kept off the guest menu). No end-to-end spec deletes a dish the combo uses, and the seeded order history never picks the
// combo or the papad (db.ts).
import { cachedName, choiceFromDish } from '@/lib/menu/links';
import type { ItemOptionGroup, MenuCategory, MenuItem, Offer, RestaurantInfo, TableRef } from '../types';
// The demo's slugs live in lib/demo/slugs.ts (the app asks "is this a demo?" without loading this file); re-exported for this file's own importers.
import { DEMO_MENU_SLUG, DEMO_SLUG, isDemoSlug } from '@/lib/demo/slugs';
export { DEMO_MENU_SLUG, DEMO_SLUG, isDemoSlug };
export const DEMO_TABLE_COUNT = 12;

/** The demo's "Post on Google" target. A made-up Place ID: it opens Google's page, which does not know this restaurant (the demo is not on Google). */
export const DEMO_GOOGLE_REVIEW_URL = 'https://search.google.com/local/writereview?placeid=ChIJdemoRestonuSpiceRoute01';

export const DEMO_RESTAURANT: RestaurantInfo = {
  id: 'demo-restaurant',
  slug: DEMO_SLUG,
  name: 'Spice Route Kitchen',
  logoUrl: null,
  currency: 'INR',
  taxRateBps: 500,
  defaultLocale: 'en',
  enabledLocales: ['en', 'hi', 'gu'],
  brandSeed: null,
  plan: 'pro',
  features: { ordering: true, reviews: true },
  googleReviewUrl: DEMO_GOOGLE_REVIEW_URL,
};

/**
 * The Free-plan demo. Its own name and brand colour (a saffron seed), so the menu-only page can be judged as one restaurant's
 * own page, and `ordering: false`, which is all the guest portal needs to leave out the cart, orders and the waiter call.
 */
export const DEMO_MENU_RESTAURANT: RestaurantInfo = {
  ...DEMO_RESTAURANT,
  id: 'demo-menu-restaurant',
  slug: DEMO_MENU_SLUG,
  name: 'Spice Route Menu',
  brandSeed: '#B4531A',
  plan: 'free',
  features: { ordering: false, reviews: true },
};

export const demoTable = (number: number): TableRef => ({
  id: `demo-table-${number}`,
  number,
  isParcel: number === 0,
});

type Seed = Omit<MenuItem, 'categoryId' | 'imageUrl' | 'isAvailable' | 'isPopular' | 'options' | 'badges'> &
  Partial<Pick<MenuItem, 'isAvailable' | 'isPopular' | 'options' | 'badges'>>;

const item = (categoryId: string, s: Seed): MenuItem => ({
  categoryId,
  imageUrl: null,
  isAvailable: true,
  isPopular: false,
  options: [],
  badges: [],
  ...s,
});

// ── The options the demo shows ───────────────────────────────────────────────────────────────────────────────────────────
// Ids are 4 to 12 characters of a-z0-9 and unique within a dish (`validateOptions`, tests/unit/mock-demo-menu.test.mjs). Rupees are added to the
// dish's own price, which stays what it always was: for Veg biryani that price is now the Half.

const choice = (id: string, en: string, hi: string, gu: string, delta: number, rest: { available?: boolean; isDefault?: boolean } = {}) => ({
  id,
  name: { en, hi, gu },
  delta,
  available: rest.available ?? true,
  ...(rest.isDefault ? { isDefault: true } : {}),
});

/** Half 250 (the dish's price), Full 430. Required, with no default, so the guest has to choose. */
const BIRYANI_SIZE: ItemOptionGroup[] = [
  {
    id: 'sizebiry',
    name: { en: 'Size', hi: 'साइज़', gu: 'સાઇઝ' },
    kind: 'single',
    min: 1,
    max: 1,
    choices: [choice('halfbiry', 'Half', 'हाफ', 'હાફ', 0), choice('fullbiry', 'Full', 'फुल', 'ફુલ', 180)],
  },
];

/** Optional extras: any of the two, none needed. */
const NAAN_EXTRAS: ItemOptionGroup[] = [
  {
    id: 'extrnaan',
    name: { en: 'Extras', hi: 'एक्स्ट्रा', gu: 'એક્સ્ટ્રા' },
    kind: 'multi',
    min: 0,
    max: 2,
    choices: [
      choice('butrnaan', 'Extra butter', 'एक्स्ट्रा मक्खन', 'એક્સ્ટ્રા માખણ', 10),
      choice('chesnaan', 'Extra cheese', 'एक्स्ट्रा चीज़', 'એક્સ્ટ્રા ચીઝ', 30),
    ],
  },
];

/** A plate with two required "choose one" groups. No bread is pre-selected (Add waits for one), steamed rice is; one rice is sold out. */
const PLATE_CHOICES: ItemOptionGroup[] = [
  {
    id: 'breadpbm',
    name: { en: 'Choose your bread', hi: 'अपनी रोटी चुनें', gu: 'તમારી રોટલી પસંદ કરો' },
    kind: 'single',
    min: 1,
    max: 1,
    choices: [
      choice('rotipbm0', 'Plain roti', 'सादी रोटी', 'સાદી રોટલી', 0),
      choice('naanbpbm', 'Butter naan', 'बटर नान', 'બટર નાન', 20),
      choice('naangpbm', 'Garlic naan', 'लहसुन नान', 'લસણ નાન', 30),
    ],
  },
  {
    id: 'ricepbm0',
    name: { en: 'Choose your rice', hi: 'अपना चावल चुनें', gu: 'તમારા ચોખા પસંદ કરો' },
    kind: 'single',
    min: 1,
    max: 1,
    choices: [
      choice('steampbm', 'Steamed rice', 'सादा चावल', 'સાદા ચોખા', 0, { isDefault: true }),
      choice('jeerapbm', 'Jeera rice', 'जीरा राइस', 'જીરા રાઇસ', 20),
      choice('pulaopbm', 'Veg pulao', 'वेज पुलाव', 'વેજ પુલાવ', 40, { available: false }),
    ],
  },
];

/** The five categories the demo always had, in the order they were seeded. */
const CORE_MENU: MenuCategory[] = [
  {
    id: 'cat-starters',
    name: { en: 'Starters', hi: 'स्टार्टर्स', gu: 'સ્ટાર્ટર્સ' },
    sortOrder: 1,
    items: [
      item('cat-starters', {
        id: 'paneer-tikka',
        name: { en: 'Paneer tikka', hi: 'पनीर टिक्का', gu: 'પનીર ટીક્કા' },
        description: {
          en: 'Cottage cheese marinated in yoghurt and spices, grilled in the tandoor.',
          hi: 'दही और मसालों में मैरीनेट किया हुआ पनीर, तंदूर में सेंका हुआ।',
          gu: 'દહીં અને મસાલામાં મેરીનેટ કરેલું પનીર, તંદૂરમાં શેકેલું.',
        },
        price: 260,
        dietary: 'veg',
        spiceLevel: 1, prepMinutes: 15,
        isPopular: true,
      }),
      item('cat-starters', {
        id: 'hara-bhara-kebab',
        name: { en: 'Hara bhara kebab', hi: 'हरा भरा कबाब', gu: 'હરા ભરા કબાબ' },
        description: {
          en: 'Spinach, peas and potato patties, pan-seared until crisp.',
          hi: 'पालक, मटर और आलू की टिक्की, कुरकुरी सिंकी हुई।',
          gu: 'પાલક, વટાણા અને બટાકાની ટિક્કી, ક્રિસ્પી શેકેલી.',
        },
        price: 220,
        dietary: 'veg',
        spiceLevel: 0, prepMinutes: 12,
        badges: ['chef_special'],
      }),
      item('cat-starters', {
        id: 'chicken-tikka',
        name: { en: 'Chicken tikka', hi: 'चिकन टिक्का', gu: 'ચિકન ટીક્કા' },
        description: {
          en: 'Boneless chicken in a smoky red marinade, charred on skewers.',
          hi: 'स्मोकी लाल मसाले में मैरीनेट बोनलेस चिकन, सीख पर सेंका हुआ।',
          gu: 'સ્મોકી લાલ મસાલામાં મેરીનેટ કરેલું બોનલેસ ચિકન, સીખ પર શેકેલું.',
        },
        price: 320,
        dietary: 'non_veg',
        spiceLevel: 2, prepMinutes: 20,
        isPopular: true,
      }),
      item('cat-starters', {
        id: 'fish-tikka',
        name: { en: 'Fish tikka', hi: 'फिश टिक्का', gu: 'ફિશ ટીક્કા' },
        description: {
          en: 'River fish with ajwain and lemon, finished in the tandoor.',
          hi: 'अजवाइन और नींबू के साथ मछली, तंदूर में तैयार।',
          gu: 'અજમો અને લીંબુ સાથે માછલી, તંદૂરમાં તૈયાર.',
        },
        price: 380,
        dietary: 'non_veg',
        isAvailable: false,
      }),
      item('cat-starters', {
        id: 'egg-bhurji',
        name: { en: 'Egg bhurji', hi: 'अंडा भुर्जी', gu: 'ઈંડા ભુર્જી' },
        description: {
          en: 'Scrambled eggs with onion, tomato and green chilli.',
          hi: 'प्याज़, टमाटर और हरी मिर्च के साथ भुने अंडे।',
          gu: 'ડુંગળી, ટામેટા અને લીલા મરચા સાથે ભુર્જી કરેલા ઈંડા.',
        },
        price: 180,
        dietary: 'egg',
        spiceLevel: 1, prepMinutes: 10,
      }),
    ],
  },
  {
    id: 'cat-mains',
    name: { en: 'Main course', hi: 'मुख्य व्यंजन', gu: 'મુખ્ય વાનગીઓ' },
    sortOrder: 2,
    items: [
      item('cat-mains', {
        id: 'dal-makhani',
        name: { en: 'Dal makhani', hi: 'दाल मखनी', gu: 'દાલ મખની' },
        description: {
          en: 'Black lentils simmered overnight with butter and cream.',
          hi: 'मक्खन और क्रीम के साथ रात भर धीमी आँच पर पकी काली दाल।',
          gu: 'માખણ અને ક્રીમ સાથે આખી રાત ધીમા તાપે રંધાયેલી કાળી દાળ.',
        },
        price: 240,
        dietary: 'veg',
        spiceLevel: 0, prepMinutes: 15,
        isPopular: true,
        badges: ['best_seller'],
      }),
      item('cat-mains', {
        id: 'paneer-butter-masala',
        name: { en: 'Paneer butter masala', hi: 'पनीर बटर मसाला', gu: 'પનીર બટર મસાલા' },
        description: {
          en: 'Paneer in a silky tomato and cashew gravy.',
          hi: 'टमाटर और काजू की मखमली ग्रेवी में पनीर।',
          gu: 'ટામેટા અને કાજુની મખમલી ગ્રેવીમાં પનીર.',
        },
        price: 290,
        dietary: 'veg',
        spiceLevel: 1, prepMinutes: 18,
        options: PLATE_CHOICES,
        badges: ['thali'],
      }),
      item('cat-mains', {
        id: 'butter-chicken',
        name: { en: 'Butter chicken', hi: 'बटर चिकन', gu: 'બટર ચિકન' },
        description: {
          en: 'Tandoori chicken in a mild, buttery tomato gravy.',
          hi: 'हल्की, मक्खनी टमाटर ग्रेवी में तंदूरी चिकन।',
          gu: 'હળવી, માખણવાળી ટામેટાની ગ્રેવીમાં તંદૂરી ચિકન.',
        },
        price: 360,
        dietary: 'non_veg',
        spiceLevel: 2, prepMinutes: 20,
        isPopular: true,
        badges: ['best_seller'],
      }),
      item('cat-mains', {
        id: 'veg-biryani',
        name: { en: 'Veg biryani', hi: 'वेज बिरयानी', gu: 'વેજ બિરયાની' },
        description: {
          en: 'Basmati rice layered with vegetables, saffron and fried onion.',
          hi: 'सब्ज़ियों, केसर और तले प्याज़ के साथ परतदार बासमती चावल।',
          gu: 'શાકભાજી, કેસર અને તળેલી ડુંગળી સાથે પરતવાળા બાસમતી ચોખા.',
        },
        price: 250,
        dietary: 'veg',
        spiceLevel: 1, prepMinutes: 25,
        options: BIRYANI_SIZE,
        badges: ['must_try'],
      }),
    ],
  },
  {
    id: 'cat-breads',
    name: { en: 'Breads', hi: 'रोटी और नान', gu: 'રોટી અને નાન' },
    sortOrder: 3,
    items: [
      item('cat-breads', {
        id: 'butter-naan',
        name: { en: 'Butter naan', hi: 'बटर नान', gu: 'બટર નાન' },
        description: {
          en: 'Soft leavened bread brushed with butter.',
          hi: 'मक्खन लगी नरम नान।',
          gu: 'માખણ લગાવેલી નરમ નાન.',
        },
        price: 60,
        dietary: 'veg',
        prepMinutes: 8,
      }),
      item('cat-breads', {
        id: 'garlic-naan',
        name: { en: 'Garlic naan', hi: 'लहसुन नान', gu: 'લસણ નાન' },
        description: {
          en: 'Naan topped with roasted garlic and coriander.',
          hi: 'भुने लहसुन और धनिये वाली नान।',
          gu: 'શેકેલું લસણ અને ધાણાવાળી નાન.',
        },
        price: 70,
        dietary: 'veg',
        options: NAAN_EXTRAS,
        badges: ['new'],
      }),
    ],
  },
  {
    id: 'cat-desserts',
    name: { en: 'Desserts', hi: 'मिठाई', gu: 'મીઠાઈ' },
    sortOrder: 4,
    items: [
      item('cat-desserts', {
        id: 'gulab-jamun',
        name: { en: 'Gulab jamun', hi: 'गुलाब जामुन', gu: 'ગુલાબ જાંબુ' },
        description: {
          en: 'Two warm milk dumplings in cardamom syrup.',
          hi: 'इलायची की चाशनी में दो गरम गुलाब जामुन।',
          gu: 'એલચીની ચાસણીમાં બે ગરમ ગુલાબ જાંબુ.',
        },
        price: 90,
        dietary: 'veg',
        prepMinutes: 5,
        badges: ['todays_special'],
      }),
    ],
  },
  {
    id: 'cat-drinks',
    name: { en: 'Drinks', hi: 'पेय', gu: 'પીણાં' },
    sortOrder: 5,
    items: [
      item('cat-drinks', {
        id: 'masala-chaas',
        name: { en: 'Masala chaas', hi: 'मसाला छाछ', gu: 'મસાલા છાશ' },
        description: {
          en: 'Spiced buttermilk with roasted cumin and mint.',
          hi: 'भुना जीरा और पुदीना डली मसालेदार छाछ।',
          gu: 'શેકેલું જીરું અને ફુદીનાવાળી મસાલેદાર છાશ.',
        },
        price: 50,
        dietary: 'veg',
      }),
      item('cat-drinks', {
        id: 'sweet-lassi',
        name: { en: 'Sweet lassi', hi: 'मीठी लस्सी', gu: 'મીઠી લસ્સી' },
        description: {
          en: 'Thick chilled yoghurt drink, lightly sweetened.',
          hi: 'गाढ़ी ठंडी दही की लस्सी, हल्की मीठी।',
          gu: 'ઘટ્ટ ઠંડી દહીંની લસ્સી, હળવી મીઠી.',
        },
        price: 80,
        dietary: 'veg',
      }),
    ],
  },
];

// ── The showcase combo (docs/menu/combo-spec.md) ──────────────────────────────────────────────────────────────────────────────
// A combo is an ordinary dish whose option groups LINK dishes already on the menu (`choice.itemId`), so a dish renamed or sold out is renamed or sold out in the
// combo too. The existing end-to-end specs delete Masala chaas, Sweet lassi and Gulab jamun (the screens refuse to delete a dish a combo uses), so no drink and no
// dessert is a part; the parts they only order, edit or mark sold out are untouched by it. Ordering the parts alone is exactly as before, and an offer on a dish
// never counts it inside the combo. The ids of the dishes, groups and choices below are what the end-to-end specs of the combo read: they never change.

export const DEMO_COMBO_CATEGORY_ID = 'cat-combos';
/** The solo dish that exists only to sit inside the combo: not on the guest menu (`isListed: false`), so it cannot be ordered alone. */
export const DEMO_PAPAD_ID = 'papad';
export const DEMO_COMBO_ID = 'lunch-combo';

const coreDish = (id: string): MenuItem => {
  const found = CORE_MENU.flatMap((category) => category.items).find((dish) => dish.id === id);
  if (!found) throw new Error(`the demo menu has no dish ${id}`);
  return found;
};

const PAPAD: MenuItem = item(DEMO_COMBO_CATEGORY_ID, {
  id: DEMO_PAPAD_ID,
  name: { en: 'Papad', hi: 'पापड़', gu: 'પાપડ' },
  description: {
    en: 'Roasted papad with a pinch of masala.',
    hi: 'थोड़े मसाले के साथ भुना पापड़।',
    gu: 'થોડા મસાલા સાથે શેકેલો પાપડ.',
  },
  price: 20,
  dietary: 'veg',
  isListed: false,
});

/** A required group with one linked dish, pre-selected: an "Included" part of the combo. `qty` is how many of the dish it includes. */
const includedPart = (groupId: string, choiceId: string, dish: MenuItem, qty = 1): ItemOptionGroup => ({
  id: groupId,
  name: cachedName(dish.name),
  kind: 'single',
  min: 1,
  max: 1,
  choices: [choiceFromDish(dish, choiceId, { qty, isDefault: true })],
});

const COMBO_OPTIONS: ItemOptionGroup[] = [
  includedPart('gpapad01', 'cpapad01', PAPAD),
  includedPart('gdal0001', 'cdal0001', coreDish('dal-makhani')),
  // Two of the dish: what `qty` is for.
  includedPart('gnaan001', 'cnaan001', coreDish('butter-naan'), 2),
  // Choose one of two dishes; the paneer one costs more. No default, so the guest has to choose.
  {
    id: 'gstart001',
    name: { en: 'Choose your starter', hi: 'अपना स्टार्टर चुनें', gu: 'તમારું સ્ટાર્ટર પસંદ કરો' },
    kind: 'single',
    min: 1,
    max: 1,
    choices: [choiceFromDish(coreDish('hara-bhara-kebab'), 'ckebab01'), choiceFromDish(coreDish('paneer-tikka'), 'ctikka01', { delta: 40 })],
  },
  // An optional dish that is also on the menu on its own.
  {
    id: 'gadd00001',
    name: { en: 'Add to your combo', hi: 'कॉम्बो में जोड़ें', gu: 'કૉમ્બોમાં ઉમેરો' },
    kind: 'multi',
    min: 0,
    max: 1,
    choices: [choiceFromDish(coreDish('garlic-naan'), 'cgarlic01', { delta: 40 })],
  },
];

const COMBO: MenuItem = item(DEMO_COMBO_CATEGORY_ID, {
  id: DEMO_COMBO_ID,
  name: { en: 'Veg lunch combo', hi: 'वेज लंच कॉम्बो', gu: 'વેજ લંચ કૉમ્બો' },
  description: {
    en: 'A full plate for one, with a starter of your choice.',
    hi: 'एक व्यक्ति के लिए पूरी थाली, आपकी पसंद के स्टार्टर के साथ।',
    gu: 'એક વ્યક્તિ માટે પૂરી થાળી, તમારી પસંદના સ્ટાર્ટર સાથે.',
  },
  price: 399,
  dietary: 'veg',
  spiceLevel: 1,
  prepMinutes: 20,
  options: COMBO_OPTIONS,
  badges: ['combo'],
});

/** The sixth category: the combo, then the dish only it uses. A browser saved before version 4 gets exactly this once (db.ts). */
export const DEMO_COMBO_CATEGORY: MenuCategory = {
  id: DEMO_COMBO_CATEGORY_ID,
  name: { en: 'Combos', hi: 'कॉम्बो', gu: 'કૉમ્બો' },
  sortOrder: 6,
  items: [COMBO, PAPAD],
};

export const DEMO_MENU: MenuCategory[] = [...CORE_MENU, DEMO_COMBO_CATEGORY];

/**
 * The demo's own offer a guest has to type: 10% off from ₹300, at most ₹100. Dated first, so it is the older of the two offers.
 */
const WELCOME10: Offer = {
  code: 'WELCOME10',
  title: { en: '10% off your order', hi: 'आपके ऑर्डर पर 10% छूट', gu: 'તમારા ઓર્ડર પર 10% છૂટ' },
  description: {
    en: 'On orders of ₹300 or more, up to ₹100 off.',
    hi: '₹300 या उससे ज़्यादा के ऑर्डर पर, ₹100 तक की छूट।',
    gu: '₹300 કે તેથી વધુના ઓર્ડર પર, ₹100 સુધીની છૂટ.',
  },
  percentOff: 10,
  minSubtotal: 300,
  maxDiscount: 100,
  kind: 'percent',
  autoApply: false,
  createdAt: '2026-12-01T00:00:00.000Z',
};

/**
 * The demo's automatic offer: buy 1 get 1 free on the Hara bhara kebab, applied without a code. It is scoped to one dish on purpose, and one no end-to-end spec
 * puts in a cart, so it changes the total of no order those specs place: an order that holds fewer than two Hara bhara kebab gets nothing from it, whatever else it
 * holds (tests/unit/mock-orders.test.mjs). A returning browser gets it once, from the version 3 upgrade in db.ts.
 */
export const DEMO_SHOWCASE_OFFER: Offer = {
  code: 'KEBAB1GET1',
  title: { en: 'Buy 1 get 1 free on Hara bhara kebab', hi: 'हरा भरा कबाब पर 1 खरीदें, 1 मुफ़्त पाएँ', gu: 'હરા ભરા કબાબ પર 1 ખરીદો, 1 મફત મેળવો' },
  description: {
    en: 'Add 2 Hara bhara kebab to your order and the second one is free.',
    hi: 'अपने ऑर्डर में 2 हरा भरा कबाब जोड़ें, दूसरा मुफ़्त।',
    gu: 'તમારા ઓર્ડરમાં 2 હરા ભરા કબાબ ઉમેરો, બીજું મફત.',
  },
  percentOff: 100,
  minSubtotal: 0,
  maxDiscount: null,
  kind: 'buy_get',
  buyQty: 1,
  getQty: 1,
  scope: { type: 'items', itemIds: ['hara-bhara-kebab'] },
  autoApply: true,
  createdAt: '2026-12-02T00:00:00.000Z',
};

export const DEMO_OFFERS: Offer[] = [WELCOME10, DEMO_SHOWCASE_OFFER];
