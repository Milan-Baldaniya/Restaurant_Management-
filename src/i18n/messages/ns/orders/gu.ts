// Gujarati strings of "orders". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  title: 'મારા ઓર્ડર',
  active: 'ચાલુ',
  previous: 'અગાઉના',
  emptyActive: 'કોઈ ચાલુ ઓર્ડર નથી',
  emptyPrevious: 'કોઈ અગાઉનો ઓર્ડર નથી',
  emptyBody: 'આ ડિવાઇસ પરથી અપાયેલા ઓર્ડર અહીં દેખાય છે.',
  loadError: 'તમારા ઓર્ડર લોડ થઈ શક્યા નથી',
  open: 'ઓર્ડર #{number} ખોલો',
};

export default gu;
