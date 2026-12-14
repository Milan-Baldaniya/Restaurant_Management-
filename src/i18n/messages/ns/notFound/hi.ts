// Hindi strings of "notFound". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  title: 'यह पेज नहीं मिला',
  body: 'लिंक गलत हो सकता है, या इस टेबल का QR कोड समाप्त हो गया हो सकता है।',
  home: 'होम पर जाएँ',
  openMenu: 'मेन्यू खोलें',
  ticketTitle: 'अज्ञात लिंक',
  status: 'नहीं मिला',
  requested: 'माँगा गया लिंक',
  tryTitle: 'यह आज़माएँ',
  stepScan: 'टेबल का QR कोड फिर से स्कैन करें',
  stepAsk: 'अपने वेटर से मदद लें',
  stepCheck: 'लिंक में टाइपिंग की गलती जाँचें',
  ticketLabel: 'टिकट: अज्ञात लिंक {path}, नहीं मिला',
};

export default hi;
