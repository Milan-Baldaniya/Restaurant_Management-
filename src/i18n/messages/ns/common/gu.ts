// Gujarati strings of "common". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  appName: 'Restonu',
  appHome: 'Restonu, હોમ',
  loading: 'લોડ થઈ રહ્યું છે…',
  retry: 'ફરી પ્રયાસ કરો',
  close: 'બંધ કરો',
  back: 'પાછા',
  language: 'ભાષા',
  signIn: 'સાઇન ઇન',
  skipToContent: 'મુખ્ય સામગ્રી પર જાઓ',
  upload: {
    drop: 'અહીં છબી મૂકો, અથવા પસંદ કરો',
    hint: 'PNG, JPEG અથવા WebP, {mb} MB સુધી',
    replace: 'બદલો',
    remove: 'દૂર કરો',
    wrongType: 'PNG, JPEG અથવા WebP છબી પસંદ કરો',
    tooLarge: 'આ ફાઇલ {mb} MB કરતાં મોટી છે',
    failed: 'અમે આ છબી વાંચી શક્યા નથી',
  },
};

export default gu;
