// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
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

const hi: typeof en = {
  ownPhoto: 'आपकी अपनी फ़ोटो',
  browse: 'तस्वीरें देखें',
  note: 'तैयार तस्वीरें चित्र (इलस्ट्रेशन) हैं, इसलिए आपका व्यंजन थोड़ा अलग दिख सकता है। अपना असली व्यंजन दिखाने के लिए नीचे अपनी फ़ोटो अपलोड करें।',
  suggest: {
    use: 'क्या {name} की तस्वीर इस्तेमाल करें?',
  },
  chosen: {
    label: 'तैयार तस्वीर: {name}',
    kind: 'तैयार तस्वीर',
    remove: 'तस्वीर हटाएँ',
  },
  dialog: {
    title: 'तस्वीरें देखें',
    search: 'तस्वीरें खोजें',
    searchHint: 'अंग्रेज़ी, हिन्दी या गुजराती में व्यंजन का नाम लिखें।',
    count: '{count} तस्वीरें',
    countOne: '1 तस्वीर',
    emptyNone: 'अभी कोई तैयार तस्वीर नहीं है। आप इसके बजाय अपनी फ़ोटो अपलोड कर सकते हैं।',
    emptyNoMatch: '“{query}” से कोई तस्वीर नहीं मिली। कोई दूसरा नाम आज़माएँ, या अपनी फ़ोटो अपलोड करें।',
    chosen: 'चुनी हुई',
    close: 'बंद करें',
  },
  group: {
    gujarati: 'गुजराती',
    northVeg: 'पंजाबी और उत्तर भारतीय',
    nonVeg: 'मांसाहारी',
    breadsRice: 'रोटी और चावल',
    thali: 'थाली',
    southIndian: 'दक्षिण भारतीय',
    street: 'स्ट्रीट फ़ूड और नाश्ता',
    chineseSoups: 'चाइनीज़ और सूप',
    fastFood: 'फ़ास्ट फ़ूड',
    beverages: 'पेय',
    desserts: 'मिठाई और डेज़र्ट',
  },
};

const gu: typeof en = {
  ownPhoto: 'તમારો પોતાનો ફોટો',
  browse: 'ચિત્રો જુઓ',
  note: 'તૈયાર ચિત્રો માત્ર દર્શાવવા માટેના છે, એટલે તમારી વાનગી થોડી અલગ દેખાઈ શકે. તમારી અસલી વાનગી બતાવવા નીચે તમારો પોતાનો ફોટો અપલોડ કરો.',
  suggest: {
    use: '{name} નું ચિત્ર વાપરવું છે?',
  },
  chosen: {
    label: 'તૈયાર ચિત્ર: {name}',
    kind: 'તૈયાર ચિત્ર',
    remove: 'ચિત્ર દૂર કરો',
  },
  dialog: {
    title: 'ચિત્રો જુઓ',
    search: 'ચિત્રો શોધો',
    searchHint: 'અંગ્રેજી, હિન્દી અથવા ગુજરાતીમાં વાનગીનું નામ લખો.',
    count: '{count} ચિત્રો',
    countOne: '1 ચિત્ર',
    emptyNone: 'હજી કોઈ તૈયાર ચિત્ર નથી. તેના બદલે તમે તમારો પોતાનો ફોટો અપલોડ કરી શકો છો.',
    emptyNoMatch: '“{query}” માટે કોઈ ચિત્ર મળ્યું નથી. બીજું નામ અજમાવો, અથવા તમારો પોતાનો ફોટો અપલોડ કરો.',
    chosen: 'પસંદ કરેલું',
    close: 'બંધ કરો',
  },
  group: {
    gujarati: 'ગુજરાતી',
    northVeg: 'પંજાબી અને ઉત્તર ભારતીય',
    nonVeg: 'માંસાહારી',
    breadsRice: 'રોટલી અને ભાત',
    thali: 'થાળી',
    southIndian: 'દક્ષિણ ભારતીય',
    street: 'સ્ટ્રીટ ફૂડ અને નાસ્તો',
    chineseSoups: 'ચાઇનીઝ અને સૂપ',
    fastFood: 'ફાસ્ટ ફૂડ',
    beverages: 'પીણાં',
    desserts: 'મીઠાઈ અને ડેઝર્ટ',
  },
};

export const adminLibraryMessages = { en, hi, gu };
