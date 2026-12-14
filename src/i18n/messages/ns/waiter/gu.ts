// Gujarati strings of "waiter". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  call: 'વેઇટર બોલાવો',
  notified: 'વેઇટરને જણાવ્યું',
  cooldown: 'વેઇટરને જણાવ્યું. {seconds} સેકન્ડ પછી ફરી બોલાવી શકો છો',
  failed: 'વેઇટર સુધી સંદેશ પહોંચ્યો નથી. ફરી પ્રયાસ કરો.',
};

export default gu;
