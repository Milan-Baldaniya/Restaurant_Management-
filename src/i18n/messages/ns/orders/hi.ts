// Hindi strings of "orders". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  title: 'मेरे ऑर्डर',
  active: 'चालू',
  previous: 'पिछले',
  emptyActive: 'कोई चालू ऑर्डर नहीं',
  emptyPrevious: 'कोई पिछला ऑर्डर नहीं',
  emptyBody: 'इस डिवाइस से दिए गए ऑर्डर यहाँ दिखते हैं।',
  loadError: 'आपके ऑर्डर लोड नहीं हो सके',
  open: 'ऑर्डर #{number} खोलें',
};

export default hi;
