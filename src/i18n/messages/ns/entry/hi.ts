// Hindi strings of "entry". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  opening: 'मेन्यू खुल रहा है…',
  inactiveTitle: 'यह रेस्टोरेंट अभी ऑर्डर नहीं ले रहा है',
  inactiveBody: 'कृपया स्टाफ से मदद लें।',
  errorTitle: 'मेन्यू नहीं खुल सका',
  errorBody: 'इंटरनेट जाँचकर फिर कोशिश करें।',
};

export default hi;
