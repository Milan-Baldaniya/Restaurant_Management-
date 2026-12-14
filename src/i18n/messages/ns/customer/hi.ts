// Hindi strings of "customer". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  title: 'आपकी जानकारी',
  lead: 'ऑर्डर शुरू करने के लिए अपना नाम और मोबाइल नंबर दर्ज करें।',
  name: 'नाम',
  mobile: 'मोबाइल नंबर',
  mobileHint: 'आपके ऑर्डर दिखाने के लिए',
  nameRequired: 'अपना नाम दर्ज करें',
  mobileInvalid: '10 अंकों का मोबाइल नंबर दर्ज करें',
  submit: 'ऑर्डर शुरू करें',
  ticketStatus: 'नया ऑर्डर',
  ticketNext: 'अगला: मेन्यू से व्यंजन चुनें',
  ticketLabel: '{table} की ऑर्डर पर्ची',
};

export default hi;
