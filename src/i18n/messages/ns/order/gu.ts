// Gujarati strings of "order". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  placed: 'ઓર્ડર થઈ ગયો',
  number: 'ઓર્ડર #{number}',
  placedAt: '{time} વાગ્યે અપાયો',
  viewReceipt: 'રસીદ જુઓ',
  receiptTitle: 'રસીદ',
  print: 'પ્રિન્ટ કરો',
  orderMore: 'વધુ ઓર્ડર કરો',
  myOrders: 'મારા ઓર્ડર',
  progress: 'ઓર્ડરની પ્રગતિ',
  payment: 'ચૂકવણી',
  missing: 'આ ઓર્ડર મળ્યો નથી',
  missingBody: 'તે બીજા ડિવાઇસનો હોઈ શકે છે, અથવા જૂનો થઈ ગયો હોઈ શકે છે.',
  status: {
    pending: 'મળ્યો',
    accepted: 'સ્વીકાર્યો',
    preparing: 'તૈયાર થઈ રહ્યો છે',
    ready: 'તૈયાર',
    completed: 'પીરસાયો',
    cancelled: 'રદ',
  },
  statusText: {
    pending: 'કિચનની પુષ્ટિની રાહ',
    accepted: 'કિચનને તમારો ઓર્ડર મળી ગયો છે',
    preparing: 'રસોઈયો તમારો ઓર્ડર બનાવી રહ્યો છે',
    ready: 'તમારો ઓર્ડર તૈયાર છે',
    completed: 'ભોજનનો આનંદ માણો',
    cancelled: 'આ ઓર્ડર રદ કરવામાં આવ્યો છે',
  },
};

export default gu;
