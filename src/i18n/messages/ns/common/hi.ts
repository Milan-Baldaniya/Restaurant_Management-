// Hindi strings of "common". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  appName: 'Restonu',
  appHome: 'Restonu, होम',
  loading: 'लोड हो रहा है…',
  retry: 'फिर से कोशिश करें',
  close: 'बंद करें',
  back: 'वापस',
  language: 'भाषा',
  signIn: 'साइन इन',
  skipToContent: 'मुख्य सामग्री पर जाएँ',
  upload: {
    drop: 'यहाँ छवि छोड़ें, या चुनें',
    hint: 'PNG, JPEG या WebP, {mb} MB तक',
    replace: 'बदलें',
    remove: 'हटाएँ',
    wrongType: 'PNG, JPEG या WebP छवि चुनें',
    tooLarge: 'यह फ़ाइल {mb} MB से बड़ी है',
    failed: 'हम यह छवि पढ़ नहीं सके',
  },
};

export default hi;
