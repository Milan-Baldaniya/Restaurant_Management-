// Gujarati strings of "signIn". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  title: 'સ્ટાફ સાઇન ઇન',
  lead: 'તમારા મેનેજરે આપેલ ઇમેઇલ અથવા મોબાઇલ નંબર અને પાસવર્ડનો ઉપયોગ કરો.',
  email: 'ઈમેલ',
  identifier: 'ઇમેઇલ અથવા મોબાઇલ નંબર',
  password: 'પાસવર્ડ',
  showPassword: 'પાસવર્ડ બતાવો',
  hidePassword: 'પાસવર્ડ છુપાવો',
  submit: 'સાઇન ઇન',
  submitting: 'સાઇન ઇન થઈ રહ્યું છે…',
  emailRequired: 'તમારો ઈમેલ દાખલ કરો',
  emailInvalid: 'માન્ય ઈમેલ દાખલ કરો, જેમ કે name@restaurant.com',
  identifierRequired: 'તમારો ઇમેઇલ અથવા 10 અંકનો મોબાઇલ નંબર દાખલ કરો',
  identifierInvalid: 'માન્ય ઇમેઇલ અથવા 10 અંકનો મોબાઇલ નંબર દાખલ કરો',
  passwordRequired: 'તમારો પાસવર્ડ દાખલ કરો',
  errorInvalid: 'ઇમેઇલ, મોબાઇલ નંબર અથવા પાસવર્ડ ખોટો છે. બંને તપાસીને ફરી પ્રયાસ કરો.',
  errorNotStaff: 'આ એકાઉન્ટને સ્ટાફ એક્સેસ મળ્યો નથી. તમારા મેનેજરને ઉમેરવા કહો.',
  errorRateLimited: 'ઘણા બધા પ્રયાસો થયા. એક મિનિટ રાહ જોઈને ફરી પ્રયાસ કરો.',
  errorNetwork: 'સર્વર સુધી પહોંચી શકાતું નથી. ઇન્ટરનેટ તપાસીને ફરી પ્રયાસ કરો.',
  errorUnknown: 'કંઈક ખોટું થયું. ફરી પ્રયાસ કરો.',
  forgot: 'પાસવર્ડ ભૂલી ગયા? તમારા મેનેજરને રીસેટ કરવા કહો.',
  fillDemo: 'ડેમો એકાઉન્ટ ભરો',
  panelTitle: 'નવા ઓર્ડર રસોડાની સ્ક્રીન પર ટિકિટ તરીકે આવે છે',
};

export default gu;
