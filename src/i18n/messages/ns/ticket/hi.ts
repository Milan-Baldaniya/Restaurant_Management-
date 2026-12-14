// Hindi strings of "ticket". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  table: 'टेबल {n}',
  parcel: 'पार्सल',
  elapsed: 'ऑर्डर के बाद का समय',
  note: 'नोट',
  lessSpicy: 'कम तीखा',
  statusNew: 'नया',
  statusPreparing: 'तैयार हो रहा है',
  statusReady: 'तैयार',
  label: 'नमूना किचन टिकट: {table}, ऑर्डर {order}, {status}',
};

export default hi;
