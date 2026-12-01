// Deterministic demo restaurant served for the slug "demo". Same data on every run, so a page can be reviewed (and
// tested) without a database. Thirteen dishes cover every state a card must handle: all three FSSAI markers, a popular
// pick, a sold-out dish, and all three languages.
import type { MenuCategory, MenuItem, Offer, RestaurantInfo, TableRef } from '../types';

export const DEMO_SLUG = 'demo';
/** The same demo kitchen on the Free plan: a menu and nothing else. Shares the demo's dishes and offers (one demo database). */
export const DEMO_MENU_SLUG = 'demo-menu';
export const DEMO_TABLE_COUNT = 12;

/** True for either demo restaurant: both are served from the in-browser demo database, never from Supabase. */
export const isDemoSlug = (slug: string): boolean => slug === DEMO_SLUG || slug === DEMO_MENU_SLUG;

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
  features: { ordering: true },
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
  features: { ordering: false },
};

export const demoTable = (number: number): TableRef => ({
  id: `demo-table-${number}`,
  number,
  isParcel: number === 0,
});

type Seed = Omit<MenuItem, 'categoryId' | 'imageUrl' | 'isAvailable' | 'isPopular'> &
  Partial<Pick<MenuItem, 'isAvailable' | 'isPopular'>>;

const item = (categoryId: string, s: Seed): MenuItem => ({
  categoryId,
  imageUrl: null,
  isAvailable: true,
  isPopular: false,
  ...s,
});

export const DEMO_MENU: MenuCategory[] = [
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


export const DEMO_OFFERS: Offer[] = [
  {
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
  },
];
