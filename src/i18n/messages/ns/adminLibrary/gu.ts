// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the food image library in the dish editor (phase A): suggestions, Browse, the note about library pictures

import type en from './en';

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

export default gu;
