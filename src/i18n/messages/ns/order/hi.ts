// Hindi strings of "order". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  placed: 'ऑर्डर हो गया',
  number: 'ऑर्डर #{number}',
  placedAt: '{time} पर दिया गया',
  viewReceipt: 'रसीद देखें',
  receiptTitle: 'रसीद',
  print: 'प्रिंट करें',
  orderMore: 'और ऑर्डर करें',
  myOrders: 'मेरे ऑर्डर',
  progress: 'ऑर्डर की प्रगति',
  payment: 'भुगतान',
  missing: 'यह ऑर्डर नहीं मिला',
  missingBody: 'यह किसी दूसरे डिवाइस का हो सकता है, या पुराना हो गया हो सकता है।',
  status: {
    pending: 'मिला',
    accepted: 'स्वीकार',
    preparing: 'तैयार हो रहा है',
    ready: 'तैयार',
    completed: 'परोसा गया',
    cancelled: 'रद्द',
  },
  statusText: {
    pending: 'किचन की पुष्टि का इंतज़ार',
    accepted: 'किचन को आपका ऑर्डर मिल गया',
    preparing: 'रसोइया आपका ऑर्डर बना रहा है',
    ready: 'आपका ऑर्डर तैयार है',
    completed: 'आपका भोजन स्वादिष्ट हो',
    cancelled: 'यह ऑर्डर रद्द कर दिया गया',
  },
};

export default hi;
