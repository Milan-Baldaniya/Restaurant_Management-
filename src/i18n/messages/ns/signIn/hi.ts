// Hindi strings of "signIn". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  title: 'स्टाफ साइन इन',
  lead: 'अपने मैनेजर से मिला ईमेल या मोबाइल नंबर और पासवर्ड इस्तेमाल करें।',
  email: 'ईमेल',
  identifier: 'ईमेल या मोबाइल नंबर',
  password: 'पासवर्ड',
  showPassword: 'पासवर्ड दिखाएँ',
  hidePassword: 'पासवर्ड छिपाएँ',
  submit: 'साइन इन',
  submitting: 'साइन इन हो रहा है…',
  emailRequired: 'अपना ईमेल दर्ज करें',
  emailInvalid: 'मान्य ईमेल दर्ज करें, जैसे name@restaurant.com',
  identifierRequired: 'अपना ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें',
  identifierInvalid: 'मान्य ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें',
  passwordRequired: 'अपना पासवर्ड दर्ज करें',
  errorInvalid: 'ईमेल, मोबाइल नंबर या पासवर्ड गलत है। दोनों जाँचकर फिर कोशिश करें।',
  errorNotStaff: 'इस अकाउंट को स्टाफ एक्सेस नहीं मिला है। अपने मैनेजर से जुड़वाएँ।',
  errorRateLimited: 'बहुत ज़्यादा कोशिशें हुईं। एक मिनट रुककर फिर कोशिश करें।',
  errorNetwork: 'सर्वर से संपर्क नहीं हो पा रहा। इंटरनेट जाँचकर फिर कोशिश करें।',
  errorUnknown: 'कुछ गड़बड़ हो गई। फिर कोशिश करें।',
  forgot: 'पासवर्ड भूल गए? अपने मैनेजर से रीसेट करवाएँ।',
  fillDemo: 'डेमो अकाउंट भरें',
  panelTitle: 'नए ऑर्डर किचन की स्क्रीन पर टिकट बनकर आते हैं',
};

export default hi;
