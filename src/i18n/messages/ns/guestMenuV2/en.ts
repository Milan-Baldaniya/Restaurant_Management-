// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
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

export default en;
