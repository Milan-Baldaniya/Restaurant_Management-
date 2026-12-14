// Hindi strings of "dietary". The same keys as ./en (the type is taken from it, so a missing key fails tsc).
import type en from './en';

const hi: typeof en = {
  veg: 'शाकाहारी',
  nonVeg: 'मांसाहारी',
  egg: 'अंडा युक्त',
};

export default hi;
