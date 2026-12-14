// Hindi strings of "cart". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  title: 'आपका ऑर्डर',
  back: 'मेन्यू पर वापस',
  empty: 'आपका कार्ट खाली है',
  emptyBody: 'ऑर्डर शुरू करने के लिए मेन्यू से व्यंजन जोड़ें।',
  browse: 'मेन्यू देखें',
  instructions: 'किचन के लिए नोट',
  instructionsHint: 'एलर्जी, तीखापन, या कुछ भी जो रसोइये को पता होना चाहिए',
  details: 'आपकी जानकारी (वैकल्पिक)',
  payment: 'भुगतान कैसे करेंगे?',
  cash: 'नकद',
  upi: 'यूपीआई',
  paymentNote: 'भुगतान काउंटर पर करें। ऑनलाइन कुछ चार्ज नहीं होता।',
  promo: 'प्रोमो कोड',
  apply: 'लागू करें',
  removePromo: 'कोड हटाएँ',
  promoApplied: '{code} लागू हुआ',
  promoInvalid: 'यह कोड मान्य नहीं है',
  promoMin: 'इस कोड के लिए {amount} और जोड़ें',
  subtotal: 'उप-कुल',
  discount: 'छूट',
  tax: 'जीएसटी ({rate}%)',
  total: 'कुल',
  place: 'ऑर्डर दें',
  placing: 'ऑर्डर दिया जा रहा है…',
  errorPlace: 'ऑर्डर नहीं दिया जा सका। इंटरनेट जाँचकर फिर कोशिश करें।',
  errorUnavailable: 'कुछ व्यंजन अब उपलब्ध नहीं हैं। कार्ट बदलकर फिर कोशिश करें।',
  errorRejected: 'रेस्टोरेंट यह ऑर्डर नहीं ले सका। स्टाफ से मदद लें।',
  removeLine: '{name} हटाएँ',
  itemOne: '1 आइटम',
  itemMany: '{count} आइटम',
  orderFor: '{table} के लिए ऑर्डर',
};

export default hi;
