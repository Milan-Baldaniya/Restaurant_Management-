// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the food image library in the dish editor (phase A): suggestions, Browse, the note about library pictures

const en = {
  /** The heading the photo upload box gets now that the section also offers ready-made pictures. */
  ownPhoto: 'Your own photo',
  browse: 'Browse pictures',
  /** Under the buttons, always: what a ready-made picture is, and what to do for the real dish. */
  note: 'Ready-made pictures are illustrations, so your dish may look a little different. To show your real dish, upload your own photo below.',
  suggest: {
    /** One tap: the whole row is the button. */
    use: 'Use the {name} picture?',
  },
  chosen: {
    label: 'Ready-made picture: {name}',
    kind: 'Ready-made picture',
    remove: 'Remove picture',
  },
  dialog: {
    title: 'Browse pictures',
    search: 'Search pictures',
    searchHint: 'Type a dish name in English, Hindi or Gujarati.',
    count: '{count} pictures',
    countOne: '1 picture',
    emptyNone: 'There are no ready-made pictures yet. You can upload your own photo instead.',
    emptyNoMatch: 'No picture matches “{query}”. Try another name, or upload your own photo.',
    chosen: 'Chosen',
    close: 'Close',
  },
  group: {
    gujarati: 'Gujarati',
    northVeg: 'Punjabi and North Indian',
    nonVeg: 'Non-veg',
    breadsRice: 'Breads and rice',
    thali: 'Thali',
    southIndian: 'South Indian',
    street: 'Street food and snacks',
    chineseSoups: 'Chinese and soups',
    fastFood: 'Fast food',
    beverages: 'Beverages',
    desserts: 'Desserts',
  },
};

export default en;
