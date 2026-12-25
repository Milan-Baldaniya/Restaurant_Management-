import type en from './en';

const hi: typeof en = {
  card: {
    title: 'आपका खाना कैसा लगा?',
    hint: 'रेटिंग देने के लिए तारे पर टैप करें',
    rated: 'आपने 5 में से {count} तारे दिए',
    change: 'बदलें',
    starsGroup: 'आपकी रेटिंग',
    star: '5 में से {count} तारे',
    posted: 'आपने Google पर रिव्यू डाला। धन्यवाद!',
  },
  sheet: {
    title: '{name} को रेटिंग दें',
    commentLabel: 'कुछ और बताएँ (वैकल्पिक)',
    nameLabel: 'आपका नाम (वैकल्पिक)',
    send: 'भेजें',
    close: 'बंद करें',
  },
  ratings: {
    one: 'खराब',
    two: 'ठीक-ठाक',
    three: 'अच्छा',
    four: 'बहुत अच्छा',
    five: 'शानदार',
  },
  done: {
    title: 'धन्यवाद!',
    body: 'आपकी रेटिंग से {name} को बेहतर बनने में मदद मिलती है।',
    google: 'Google पर भी लिखें',
    googleHint: 'Google खुलेगा। हम आपकी टिप्पणी कॉपी कर देते हैं, वहाँ पेस्ट कर दें।',
    copied: 'टिप्पणी कॉपी हो गई। Google पर पेस्ट करें।',
    done: 'हो गया',
  },
  ask: {
    title: 'क्या आपने Google पर रिव्यू डाला?',
    body: 'हमें सिर्फ़ इतना पता है कि आपने Google खोला। बताइए, रिव्यू डाला या नहीं।',
    yes: 'हाँ, डाल दिया',
    no: 'अभी नहीं',
  },
  scan: {
    title: 'पहले QR कोड स्कैन करें',
    body: '{name} को रेटिंग देने के लिए अपने टेबल का QR कोड स्कैन करें। बस एक पल लगता है।',
    close: 'ठीक है',
  },
  errors: {
    invalid: 'पहले तारे चुनें।',
    throttled: 'आप आज इस रेस्टोरेंट को रेटिंग दे चुके हैं।',
    unavailable: 'अभी रेटिंग उपलब्ध नहीं है।',
    network: 'भेज नहीं सके। इंटरनेट जाँचकर फिर कोशिश करें।',
  },
  header: {
    rate: 'रेटिंग दें',
    rated: 'रेटिंग {count}/5',
  },
  more: {
    rateUs: 'हमें रेटिंग दें',
  },
  success: {
    title: 'खाना कैसा लगा?',
    action: 'हमें रेटिंग दें',
  },
};

export default hi;
