// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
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

export default en;
