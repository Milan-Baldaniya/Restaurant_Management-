// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the admin shell (navigation, titles, sign out)

import type en from './en';

const gu: typeof en = {
  nav: {
    overview: 'ઝાંખી',
    orders: 'ઑર્ડર',
    invoices: 'ઇનવોઇસ',
    menu: 'મેનુ',
    offers: 'ઑફર',
    reviews: 'રિવ્યૂ',
    tables: 'ટેબલ',
    staff: 'સ્ટાફ',
    activity: 'પ્રવૃત્તિ',
    settings: 'સેટિંગ',
    more: 'વધુ',
    kitchen: 'કિચન ડિસ્પ્લે',
    signOut: 'સાઇન આઉટ',
    label: 'એડમિનના ભાગો',
    collapse: 'સાઇડબાર નાનું કરો',
    expand: 'સાઇડબાર મોટું કરો',
  },
  demoData: 'ડેમો ડેટા',
  unavailableTitle: 'અમે બેક ઑફિસ ખોલી શક્યા નથી',
  unavailableBody: 'તમારી રેસ્ટોરન્ટ લોડ કરતી વખતે કંઈક ખોટું થયું. સાઇન આઉટ કરીને ફરી સાઇન ઇન કરો, અથવા કિચન ડિસ્પ્લે અજમાવો.',
  openKitchen: 'કિચન ડિસ્પ્લે ખોલો',
  moreTitle: 'વધુ',
  account: { label: '{email} માટે એકાઉન્ટ મેનુ' },
  plan: { free: 'ફ્રી પ્લાન', pro: 'પ્રો પ્લાન' },
  moduleOffTitle: 'આ વિભાગ તમારા પ્લાનમાં સામેલ નથી',
  moduleOffBody: 'તમારી રેસ્ટોરન્ટ સેટ કરનારને તેને ઉમેરવા કહો.',
};

export default gu;
