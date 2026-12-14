// Gujarati strings of "notFound". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  title: 'આ પેજ મળ્યું નથી',
  body: 'લિંક ખોટી હોઈ શકે છે, અથવા આ ટેબલનો QR કોડ સમાપ્ત થઈ ગયો હોઈ શકે છે.',
  home: 'હોમ પર જાઓ',
  openMenu: 'મેનુ ખોલો',
  ticketTitle: 'અજાણી લિંક',
  status: 'મળ્યું નથી',
  requested: 'માંગેલી લિંક',
  tryTitle: 'આ અજમાવો',
  stepScan: 'ટેબલનો QR કોડ ફરી સ્કેન કરો',
  stepAsk: 'વેઇટરની મદદ લો',
  stepCheck: 'લિંકમાં ટાઇપિંગની ભૂલ તપાસો',
  ticketLabel: 'ટિકિટ: અજાણી લિંક {path}, મળ્યું નથી',
};

export default gu;
