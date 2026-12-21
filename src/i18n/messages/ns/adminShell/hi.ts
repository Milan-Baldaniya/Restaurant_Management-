// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the admin shell (navigation, titles, sign out)

import type en from './en';

const hi: typeof en = {
  nav: {
    overview: 'अवलोकन',
    orders: 'ऑर्डर',
    invoices: 'इनवॉइस',
    menu: 'मेन्यू',
    offers: 'ऑफ़र',
    reviews: 'रिव्यू',
    tables: 'टेबल',
    staff: 'स्टाफ',
    activity: 'गतिविधि',
    settings: 'सेटिंग',
    more: 'और',
    kitchen: 'किचन डिस्प्ले',
    signOut: 'साइन आउट',
    label: 'एडमिन के हिस्से',
    collapse: 'साइडबार छोटा करें',
    expand: 'साइडबार बड़ा करें',
  },
  demoData: 'डेमो डेटा',
  unavailableTitle: 'हम बैक ऑफ़िस नहीं खोल पाए',
  unavailableBody: 'आपका रेस्टोरेंट लोड करते समय कुछ गड़बड़ हुई। साइन आउट करके दोबारा साइन इन करें, या किचन डिस्प्ले आज़माएँ।',
  openKitchen: 'किचन डिस्प्ले खोलें',
  moreTitle: 'और',
  account: { label: '{email} का अकाउंट मेन्यू' },
  plan: { free: 'फ्री प्लान', pro: 'प्रो प्लान' },
  moduleOffTitle: 'यह हिस्सा आपके प्लान में शामिल नहीं है',
  moduleOffBody: 'अपना रेस्टोरेंट सेट करने वाले से इसे जुड़वाने के लिए कहें।',
};

export default hi;
