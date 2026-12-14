// Gujarati strings of "customer". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const gu: typeof en = {
  title: 'તમારી વિગતો',
  lead: 'ઓર્ડર શરૂ કરવા માટે તમારું નામ અને મોબાઇલ નંબર દાખલ કરો.',
  name: 'નામ',
  mobile: 'મોબાઇલ નંબર',
  mobileHint: 'તમને તમારા ઓર્ડર બતાવવા માટે',
  nameRequired: 'તમારું નામ દાખલ કરો',
  mobileInvalid: '10 અંકનો મોબાઇલ નંબર દાખલ કરો',
  submit: 'ઓર્ડર શરૂ કરો',
  ticketStatus: 'નવો ઓર્ડર',
  ticketNext: 'આગળ: મેનુમાંથી વાનગીઓ પસંદ કરો',
  ticketLabel: '{table} માટે ઓર્ડર સ્લિપ',
};

export default gu;
