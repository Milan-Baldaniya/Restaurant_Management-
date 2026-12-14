// Gujarati strings of "cart". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  title: 'તમારો ઓર્ડર',
  back: 'મેનુ પર પાછા',
  empty: 'તમારું કાર્ટ ખાલી છે',
  emptyBody: 'ઓર્ડર શરૂ કરવા મેનુમાંથી વાનગીઓ ઉમેરો.',
  browse: 'મેનુ જુઓ',
  instructions: 'કિચન માટે નોંધ',
  instructionsHint: 'એલર્જી, તીખાશ, કે રસોઈયાને જાણવા જેવું કંઈ પણ',
  details: 'તમારી વિગતો (વૈકલ્પિક)',
  payment: 'ચૂકવણી કેવી રીતે કરશો?',
  cash: 'રોકડ',
  upi: 'યુપીઆઈ',
  paymentNote: 'ચૂકવણી કાઉન્ટર પર કરો. ઓનલાઇન કંઈ ચાર્જ થતું નથી.',
  promo: 'પ્રોમો કોડ',
  apply: 'લાગુ કરો',
  removePromo: 'કોડ દૂર કરો',
  promoApplied: '{code} લાગુ થયો',
  promoInvalid: 'આ કોડ માન્ય નથી',
  promoMin: 'આ કોડ માટે {amount} વધુ ઉમેરો',
  subtotal: 'પેટા-કુલ',
  discount: 'છૂટ',
  tax: 'જીએસટી ({rate}%)',
  total: 'કુલ',
  place: 'ઓર્ડર આપો',
  placing: 'ઓર્ડર અપાઈ રહ્યો છે…',
  errorPlace: 'ઓર્ડર આપી શકાયો નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.',
  errorUnavailable: 'કેટલીક વાનગીઓ હવે ઉપલબ્ધ નથી. કાર્ટ બદલીને ફરી પ્રયાસ કરો.',
  errorRejected: 'રેસ્ટોરન્ટ આ ઓર્ડર સ્વીકારી શકી નથી. સ્ટાફની મદદ લો.',
  removeLine: '{name} દૂર કરો',
  itemOne: '1 આઇટમ',
  itemMany: '{count} આઇટમ',
  orderFor: '{table} માટે ઓર્ડર',
};

export default gu;
