// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the dish drawer of the guest menu (phase A, redesigned in phase F): plate, options, quantity, Order
//
// Most words of the drawer already exist and are reused: the group sections and their hints (menu.options.*, guestPortal.chooseExactly / clearChoice /
// stillToChoose / includedTitle / blockedNote), "Sold out" (menu.soldOut), the quantity buttons (menu.decrease / menu.increase), the spice and preparation
// lines (guestPortal.*) and the veg marks (menu.vegShort ...). Only what is new is here.

import type en from './en';

const hi: typeof en = {
  back: 'मेनू पर वापस',
  libraryNote: 'तस्वीरें केवल उदाहरण के लिए हैं। असली डिश थोड़ी अलग दिख सकती है।',
  price: 'कीमत',
  each: 'प्रति नग',
  quantityGroup: '{name} की मात्रा',
  soldOutNow: 'अभी खत्म है। जब तक यह वापस नहीं आता, इसे ऑर्डर नहीं किया जा सकता।',
  order: 'ऑर्डर करें',
  orderWithPrice: 'ऑर्डर करें · {price}',
};

export default hi;
