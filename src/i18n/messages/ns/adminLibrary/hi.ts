// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the food image library in the dish editor (phase A): suggestions, Browse, the note about library pictures

import type en from './en';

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

export default hi;
