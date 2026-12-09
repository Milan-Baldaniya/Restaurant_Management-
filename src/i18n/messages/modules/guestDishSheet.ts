// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
// Area: the dish drawer of the guest menu (phase A, redesigned in phase F): plate, options, quantity, Order
//
// Most words of the drawer already exist and are reused: the group sections and their hints (menu.options.*, guestPortal.chooseExactly / clearChoice /
// stillToChoose / includedTitle / blockedNote), "Sold out" (menu.soldOut), the quantity buttons (menu.decrease / menu.increase), the spice and preparation
// lines (guestPortal.*) and the veg marks (menu.vegShort ...). Only what is new is here.

const en = {
  /** The name of the back arrow at the top left of the sheet: it closes the sheet and the menu is where it was. */
  back: 'Back to the menu',
  /** Under the plate of a dish whose picture comes from the picture library (the same sentence the foot of the menu says). */
  libraryNote: 'Pictures are for illustration. A dish may look a little different.',
  /** Read out before the large price of the action bar ("Price: ₹430"). */
  price: 'Price',
  /** Under the large price when more than one portion is chosen: the price is one portion's, the Add pill holds the total. */
  each: 'each',
  /** The name of the quantity pill beside the Add pill. */
  quantityGroup: 'Quantity of {name}',
  /** Above the disabled Order pill of a dish that is sold out. */
  soldOutNow: 'Sold out right now. It cannot be ordered until it is back.',
  /** The filled pill at the foot of the drawer while the dish cannot be ordered yet (a choice is missing, or it is sold out). */
  order: 'Order',
  /** The same pill once it can be ordered: the word and the total of what is chosen ("Order · ₹860"). */
  orderWithPrice: 'Order · {price}',
};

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

export const guestDishSheetMessages = { en, hi, gu };
