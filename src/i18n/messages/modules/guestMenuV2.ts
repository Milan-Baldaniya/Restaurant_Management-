// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
// Area: the new guest menu page (phase A, docs/menu/guest-v2-spec.md): top bar, offer line, category band, dish cards, filters

const en = {
  /** Name of the top bar's button that opens the menu of languages and theme. */
  moreLabel: 'More options',
  themeTitle: 'Theme',
  themeSystem: 'Automatic',
  themeLight: 'Light',
  themeDark: 'Dark',
  /** The offer line: the claim and what it counts, in one sentence. `headline` is "Buy 1 Get 1 free", `names` the dishes or the category. */
  offerLineOn: '{headline} on {names}',
  offerLineAny: '{headline} on any dish',
  /** How many more offers the sheet holds, after the best one on the offer line. */
  offerMore: '+{count} more',
  /** In the offers sheet, under an offer a guest does not type a code for. */
  offerAuto: 'Applied automatically',
  /** The first of the diet tabs: every kind of dish. */
  dietAll: 'All',
  /** The name of the button that opens a dish: the whole card is the button, so its name is the dish and what it opens. */
  viewDish: '{name}, details',
  /** The note at the foot of the menu when a dish shown uses a library picture. */
  libraryNote: 'Pictures are for illustration. A dish may look a little different.',
  /** The small status word at the top left of a dish's tile (a dish that cannot be ordered says "Sold out", which is `menu.soldOut`). */
  available: 'Available',
  /** The title of the page while a search is typed: every dish that matches, from every category. */
  results: 'Results',
  /** The name of the top bar's cart button; the count is added after it ("Cart, 3 items"). */
  cart: 'Cart',
  /** The name of the button that empties the search field. */
  clearSearch: 'Clear search',
};

const hi: typeof en = {
  moreLabel: 'और विकल्प',
  themeTitle: 'थीम',
  themeSystem: 'ऑटो',
  themeLight: 'लाइट',
  themeDark: 'डार्क',
  offerLineOn: '{names} पर {headline}',
  offerLineAny: 'किसी भी व्यंजन पर {headline}',
  offerMore: '+{count} और',
  offerAuto: 'अपने आप लागू होता है',
  dietAll: 'सभी',
  viewDish: '{name}, विवरण',
  libraryNote: 'तस्वीरें सिर्फ़ उदाहरण के लिए हैं। असली व्यंजन थोड़ा अलग दिख सकता है।',
  available: 'उपलब्ध',
  results: 'परिणाम',
  cart: 'कार्ट',
  clearSearch: 'खोज साफ़ करें',
};

const gu: typeof en = {
  moreLabel: 'વધુ વિકલ્પો',
  themeTitle: 'થીમ',
  themeSystem: 'ઑટો',
  themeLight: 'લાઇટ',
  themeDark: 'ડાર્ક',
  offerLineOn: '{names} પર {headline}',
  offerLineAny: 'કોઈ પણ વાનગી પર {headline}',
  offerMore: '+{count} વધુ',
  offerAuto: 'આપમેળે લાગુ થાય છે',
  dietAll: 'બધી',
  viewDish: '{name}, વિગતો',
  libraryNote: 'ફોટા ફક્ત ઉદાહરણ માટે છે. વાનગી થોડી અલગ દેખાઈ શકે છે.',
  available: 'ઉપલબ્ધ',
  results: 'પરિણામો',
  cart: 'કાર્ટ',
  clearSearch: 'શોધ સાફ કરો',
};

export const guestMenuV2Messages = { en, hi, gu };
