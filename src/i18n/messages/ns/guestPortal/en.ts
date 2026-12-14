// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: The guest portal: the menu-only experience of the free plan

const en = {
  /** Heading of the strip of offers above the dishes. */
  offersTitle: 'Offers',
  dishOne: '1 dish',
  dishMany: '{count} dishes',
  /** Name of the button that opens a dish's photo in a larger view. */
  viewPhoto: 'View photo of {name}',
  emptyTitle: 'The menu is being prepared',
  emptyBody: 'Dishes will appear here as soon as the restaurant adds them.',
  /** Read out before the level, so a screen reader hears "Spice level: Medium" while the page shows a flame and "Medium". */
  spiceLevel: 'Spice level',
  spiceMild: 'Mild',
  spiceMedium: 'Medium',
  spiceHot: 'Hot',
  spiceExtra: 'Extra hot',
  prepLabel: 'Preparation time',
  prepMinutes: '{minutes} min',
  /** The hub's link to the free plan's guest page, next to the other demos. */
  hubMenuOnly: 'Menu-only demo',
  hubMenuOnlyText: 'The free plan: guests scan the code and read the menu, nothing else.',
  /** The option sheet of a dish with sizes and extras (the shared menu.options.* keys are in en.ts). */
  chooseExactly: 'Choose {count}',
  clearChoice: 'Clear',
  clearChoiceLabel: 'Clear your choice for {group}',
  stillToChoose: 'Still to choose: {groups}',
  /** Names the read-only list of a dish's sizes and extras on the free plan's menu. */
  optionsFor: 'Options for {name}',
  /** The notice on the cart when the menu changed after a dish was added: what was taken off and why. */
  cartUpdatedTitle: 'Your order was updated',
  removedUnavailable: 'Not available right now, so it was taken off your order.',

  // Combos: dishes of the menu that come together (docs/menu/combo-spec.md). The names are the dishes' own, in the guest's language.
  /** The heading above the dishes a combo always includes in the option sheet. */
  includedTitle: 'Included',
  /** The quiet line under a combo's name on the menu: what comes with it, then what the guest chooses ("Burger", "Drink"). */
  comboIncludes: 'Includes {items}',
  comboChoose: 'Your choice: {groups}',
  /** A part of a combo that is sold out, in that line. */
  partSoldOut: '{name} (sold out)',
  /** In the option sheet, when a combo cannot be ordered because something it needs is sold out. */
  blockedNote: 'Sold out right now: {names}. This cannot be ordered until it is back.',

  // Offers. A chip says what an offer does in plain words, built from the offer's own fields (kind, quantities, percent, minimum, cap, what it counts); the
  // owner's title is kept for screen readers. No sentence here depends on a number being one or many.
  chipBuyGetFree: 'Buy {buy} Get {get} free',
  chipBuyGetPercent: 'Buy {buy} get {get} at {percent}% off',
  chipPercent: '{percent}% off',
  chipPercentMin: '{percent}% off on {amount} or more',
  /** The dishes or the category a buy-get offer counts: "On Butter naan", "On Starters". */
  chipScopeOn: 'On {names}',
  chipScopeAny: 'On any dish',
  chipMinOrder: 'On orders of {amount} or more',
  chipUpTo: 'Up to {amount} off',
  /** The discount line of a bill while the order is being made, and the same line once it is placed (also read out on a chip). The title is the owner's. */
  offerApplied: 'Offer applied: {title}',
  offerPlaced: 'Offer: {title}',
  /** The nudge in the cart. `reward` is one of the four phrases below; `scope` words differ by what the offer counts. */
  nudgeAll: 'Add {count} more to get {reward}',
  nudgeDish: 'Add {count} more {names} to get {reward}',
  nudgeCategory: 'Add {count} more from {names} to get {reward}',
  rewardFree: '{count} free',
  rewardFreeMore: '{count} more free',
  rewardPercent: '{count} at {percent}% off',
  rewardPercentMore: '{count} more at {percent}% off',
  /** Under the promo code field. */
  promoNotValid: 'This code is not valid for this order',
  promoNotUsed: 'A better offer is already applied, so this code is not used',
};

export default en;
