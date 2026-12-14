// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the dish drawer of the guest menu (phase A, redesigned in phase F): plate, options, quantity, Order
//
// Most words of the drawer already exist and are reused: the group sections and their hints (menu.options.*, guestPortal.chooseExactly / clearChoice /
// stillToChoose / includedTitle / blockedNote), "Sold out" (menu.soldOut), the quantity buttons (menu.decrease / menu.increase), the spice and preparation
// lines (guestPortal.*) and the veg marks (menu.vegShort ...). Only what is new is here.

import type en from './en';

const gu: typeof en = {
  back: 'મેનૂ પર પાછા',
  libraryNote: 'ચિત્રો માત્ર સમજ માટે છે. વાનગી થોડી અલગ દેખાઈ શકે છે.',
  price: 'કિંમત',
  each: 'પ્રતિ નંગ',
  quantityGroup: '{name} ની માત્રા',
  soldOutNow: 'હમણાં ખતમ છે. તે પાછું ન આવે ત્યાં સુધી તેનો ઓર્ડર આપી શકાશે નહીં.',
  order: 'ઓર્ડર કરો',
  orderWithPrice: 'ઓર્ડર કરો · {price}',
};

export default gu;
