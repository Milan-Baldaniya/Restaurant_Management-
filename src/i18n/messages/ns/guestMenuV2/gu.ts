// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the new guest menu page (phase A, docs/menu/guest-v2-spec.md): top bar, offer line, category band, dish cards, filters

import type en from './en';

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

export default gu;
