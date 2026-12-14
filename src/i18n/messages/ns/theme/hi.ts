// Hindi strings of "theme". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  change: 'थीम बदलें (अभी: {mode})',
  system: 'ऑटो',
  light: 'लाइट',
  dark: 'डार्क',
};

export default hi;
