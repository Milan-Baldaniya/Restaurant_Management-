// Hindi strings of "waiter". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  call: 'वेटर बुलाएँ',
  notified: 'वेटर को बता दिया',
  cooldown: 'वेटर को बता दिया गया। {seconds} सेकंड बाद फिर बुला सकते हैं',
  failed: 'वेटर तक संदेश नहीं पहुँचा। फिर कोशिश करें।',
};

export default hi;
