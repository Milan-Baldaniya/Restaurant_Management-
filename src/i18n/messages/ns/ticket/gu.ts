// Gujarati strings of "ticket". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  table: 'ટેબલ {n}',
  parcel: 'પાર્સલ',
  elapsed: 'ઓર્ડર પછી વીતેલો સમય',
  note: 'નોંધ',
  lessSpicy: 'ઓછું તીખું',
  statusNew: 'નવો',
  statusPreparing: 'તૈયાર થઈ રહ્યું છે',
  statusReady: 'તૈયાર',
  label: 'નમૂનારૂપ કિચન ટિકિટ: {table}, ઓર્ડર {order}, {status}',
};

export default gu;
