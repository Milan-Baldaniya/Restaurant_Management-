// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
// Area: The guest portal: the menu-only experience of the free plan

const en = {
  /** Heading of the strip of offers above the dishes. */
  offersTitle: 'Offers',
  dishOne: '1 dish',
  dishMany: '{count} dishes',
  /** Name of the button that opens a dish's photo in a larger view. */
  viewPhoto: 'View photo of {name}',
  emptyTitle: 'The menu is being prepared',
  emptyBody: 'Dishes will appear here as soon as the restaurant adds them.',
  /** Read out before the level, so a screen reader hears "Spice level: Medium" while the page shows a flame and "Medium". */
  spiceLevel: 'Spice level',
  spiceMild: 'Mild',
  spiceMedium: 'Medium',
  spiceHot: 'Hot',
  spiceExtra: 'Extra hot',
  prepLabel: 'Preparation time',
  prepMinutes: '{minutes} min',
  /** The hub's link to the free plan's guest page, next to the other demos. */
  hubMenuOnly: 'Menu-only demo',
  hubMenuOnlyText: 'The free plan: guests scan the code and read the menu, nothing else.',
};

const hi: typeof en = {
  offersTitle: 'ऑफ़र',
  dishOne: '1 व्यंजन',
  dishMany: '{count} व्यंजन',
  viewPhoto: '{name} की फ़ोटो देखें',
  emptyTitle: 'मेन्यू तैयार हो रहा है',
  emptyBody: 'रेस्टोरेंट के व्यंजन जोड़ते ही वे यहाँ दिखने लगेंगे।',
  spiceLevel: 'तीखापन',
  spiceMild: 'हल्का',
  spiceMedium: 'मध्यम',
  spiceHot: 'तीखा',
  spiceExtra: 'बहुत तीखा',
  prepLabel: 'तैयार होने का समय',
  prepMinutes: '{minutes} मिनट',
  hubMenuOnly: 'सिर्फ़ मेन्यू वाला डेमो',
  hubMenuOnlyText: 'फ़्री प्लान: मेहमान कोड स्कैन करके मेन्यू देखते हैं, बस।',
};

const gu: typeof en = {
  offersTitle: 'ઑફર',
  dishOne: '1 વાનગી',
  dishMany: '{count} વાનગીઓ',
  viewPhoto: '{name} નો ફોટો જુઓ',
  emptyTitle: 'મેનુ તૈયાર થઈ રહ્યું છે',
  emptyBody: 'રેસ્ટોરન્ટ વાનગીઓ ઉમેરશે કે તરત તે અહીં દેખાશે.',
  spiceLevel: 'તીખાશ',
  spiceMild: 'હળવી',
  spiceMedium: 'મધ્યમ',
  spiceHot: 'તીખી',
  spiceExtra: 'ખૂબ તીખી',
  prepLabel: 'તૈયાર થવાનો સમય',
  prepMinutes: '{minutes} મિનિટ',
  hubMenuOnly: 'ફક્ત મેનુ ડેમો',
  hubMenuOnlyText: 'ફ્રી પ્લાન: મહેમાનો કોડ સ્કેન કરીને મેનુ જુએ છે, બસ.',
};

export const guestPortalMessages = { en, hi, gu };
