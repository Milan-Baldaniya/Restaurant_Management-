// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the new guest menu page (phase A, docs/menu/guest-v2-spec.md): top bar, offer line, category band, dish cards, filters

import type en from './en';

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

export default hi;
