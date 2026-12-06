import type { Plan } from '@/site/copy/hinglish';

// The words of the Features section (S-features: the bento of nine cards and the "more" panel). Every string here is NEW (written for the build, waiting for
// the owner's nod): the section has no approved line of its own. The facts behind them are the verified ones of copy-spine.md "Claims register",
// src/lib/platform/plans.ts and the product's own wording (src/i18n/messages, read only):
//   Free = the guest menu in a browser (no app), the menu and offers editor, tables with printable QR codes, activity, settings (logo, colour, languages, GST rate);
//   Pro adds ordering (cart, order status, parcel), the kitchen screen with live tickets, call waiter, staff logins (owner, manager, kitchen, waiter), the dashboard,
//   the order history and GST tax invoices (plans.ts: `invoices` is in ALL_MODULES and not in FREE_MODULES; adminVenue `planItem.invoices` is under "What Pro adds");
//   the guest screens exist in English, Hindi and Gujarati; payment is at the counter (Cash or UPI); this is not a delivery app.
// The product has NO staff-side order entry (admin.orders only has `search`: orders come from guests at a table or for a parcel), so there is no "POS" card and the
// word never appears: the BILL card says only what the invoice code does (a tax invoice for a served order, CGST + SGST or IGST, print on A4 or 80 mm).
// Latin script only (D-03). Voice: aap and -iye, short, no hype, no exclamation, no emoji. The sample dishes, numbers, table numbers and the offer code drawn
// inside the scenes are sample content, not claims.
//
// The ids are object keys (not quoted strings) on purpose: `npm run icons:check` reads every quoted lowercase word (in a comment too) as a possible
// Material icon name, and the id of the last card is one.

export interface FeatureCopy {
  plan: Plan;
  title: string;
  line: string;
}

/** The cards, in reading order (the DOM order; the grid places them, see features.module.css). Free: 5, Pro: 4. */
export const FEATURE_CARDS = {
  qr: { plan: 'Free', title: 'QR menu', line: 'Guest ke phone ke browser mein menu khulta hai. Koi app nahi.' },
  rate: { plan: 'Free', title: 'Rate badliye', line: 'Aap rate badliye; guest ko naya hi dikhta hai.' },
  offers: { plan: 'Free', title: 'Offers', line: 'Offer banaiye; guest menu mein code dekhta hai aur cart mein lagata hai.' },
  tables: { plan: 'Free', title: 'Table ke QR', line: 'Har table ka apna QR, print karke rakhiye.' },
  orders: { plan: 'Pro', title: 'Order aur kitchen screen', line: 'Parchi nahi, screen par live ticket.' },
  waiter: { plan: 'Pro', title: 'Call waiter aur status', line: 'Guest table se waiter ko bulata hai aur order ka status dekhta hai.' },
  bill: { plan: 'Pro', title: 'POS aur GST bill', line: 'Staff counter se order daalta hai. GST compliant bill printer par print hota hai (A4 ya 80 mm) ya WhatsApp par jaata hai.' },
  staff: { plan: 'Pro', title: 'Staff login', line: 'Owner, manager aur cook ka alag login.' },
  language: { plan: 'Free', title: 'Guest ki bhasha', line: 'Guest ke screen English, Hindi aur Gujarati mein.' },
} as const satisfies Record<string, FeatureCopy>;

export type FeatureId = keyof typeof FEATURE_CARDS;

export const FEATURES_COPY = {
  headline: 'Aapko aur guest ko kya milta hai',
  lead: 'Aap menu sambhaliye, guest apne phone par dekhta hai. Har card par Free ya Pro likha hai.',
} as const;

/** Sample content drawn inside the scenes (never a claim): dishes, numbers and labels of a made-up menu. */
export const SCENE_SAMPLE = {
  menu: 'Menu',
  categories: ['Starters', 'Mains'],
  dishes: [
    { name: 'Paneer tikka', price: '180', newPrice: '200' },
    { name: 'Dal makhani', price: '220' },
    { name: 'Masala dosa', price: '140' },
  ],
  rate: 'Rate',
  /** An offer as the product has it: a title, a percent, a code the guest types in the cart; the cart then shows the discount (percent of the subtotal). */
  offer: { title: 'Lunch offer', percent: '10% off', code: 'LUNCH10', subtotalLabel: 'Subtotal', subtotal: '400', discountLabel: 'Discount', discount: '−40' },
  table: 'Table 7',
  kitchen: 'Kitchen',
  send: 'Bhej dijiye',
  cart: ['Dal ×2', 'Dosa ×1'],
  ticket: ['Dal ×2', 'Dosa ×1'],
  /** The five order statuses of the guest's tracker (Placed to Served). */
  steps: ['Placed', 'Accepted', 'Preparing', 'Ready', 'Served'],
  roles: ['owner', 'manager', 'cook'],
  /** Two short dish names for the language scene (the narrow card has no room for a long name beside a button). They never change between languages. */
  shortDishes: ['Thali', 'Dosa'],
  /** Latin-script names of the three guest languages. */
  languages: ['English', 'Hindi', 'Gujarati'],
  /** The menu's helper words in English, Hindi and Gujarati, written in Latin script (the dish names stay as they are). */
  helpers: {
    add: ['Add', 'Jodiye', 'Umero'],
    cart: ['View cart', 'Cart dekhiye', 'Cart juo'],
  },
  /** The invoice slip: the product's own labels (invoice sheet: Tax invoice, Order #, Subtotal, CGST/SGST at half the rate each, Total, Payment, paper A4 or 80 mm, Print). 400 x 5 % = 20 = 10 + 10. */
  bill: {
    title: 'Tax invoice',
    order: 'Order #1042',
    lines: [
      { name: 'Paneer tikka', amount: '180' },
      { name: 'Dal makhani', amount: '220' },
    ],
    subtotal: { label: 'Subtotal', amount: '400' },
    cgst: { label: 'CGST 2.5%', amount: '10' },
    sgst: { label: 'SGST 2.5%', amount: '10' },
    total: { label: 'Total', amount: '420' },
    payment: { label: 'Payment', value: 'UPI' },
    stamp: 'Bill ready',
    paper: ['A4', '80 mm'],
    print: 'Print',
  },
} as const;

// ---- The "more" panel under the bento (FeatureMore.tsx): the other things the product really does, grouped, each chip checked against the code. -----------------
// Where each one lives (all in src, read only): the dish form and menu page (adminCatalog: photo, dietary marker, spice level, prep time, available switch, CSV import
// and export, offer minimum / maximum / start / end / redemption limit), settings (adminVenue: logo, brand colour, languages and default language, currency, GST rate,
// time zone, table QR secret), tables (adminVenue.tables: add, on / off, parcel counter, SVG / PNG / print, rotate code), activity (adminOrders.activity), the cart
// (en.ts cart: notes for the kitchen, promo code, Cash or UPI), the guest order page (order.progress, statuses), the kitchen display (kds: board columns New / In progress
// / Ready, sound for new orders, hold and resume, cancel, prep checklist, print ticket, history with top dishes and peak hour), the dashboard (adminVenue.overview:
// orders and revenue today against yesterday, revenue for 7 days), the order history (adminOrders: filters, search, export), the guest receipt (ReceiptDialog: lines, GST
// breakup, payment), staff (adminVenue.staff: invite, roles Owner / Manager / Kitchen / Waiter, sign-in link).
export interface MoreGroup {
  title: string;
  plan: Plan;
  chips: readonly string[];
}

export const MORE_GROUPS: readonly MoreGroup[] = [
  {
    title: 'Menu aur offers',
    plan: 'Free',
    chips: [
      'Dishes photo ke saath, categories mein',
      'Veg, non-veg, egg ka nishan',
      'Spice level aur prep time',
      'Sold out ka switch',
      'Menu CSV se import aur export',
      'Offer ki minimum order, limit aur dates',
    ],
  },
  {
    title: 'Brand aur setup',
    plan: 'Free',
    chips: [
      'Apna logo aur brand colour',
      'Bhasha on ya off, default bhasha',
      'Currency aur GST rate',
      'Table on ya off, parcel ka alag QR',
      'QR download: SVG, PNG ya print',
      'Purana QR band karne ke liye code rotate',
      'Kisne kya badla, activity record',
    ],
  },
  {
    title: 'Order aur kitchen',
    plan: 'Pro',
    chips: [
      'Cart mein kitchen ke liye notes',
      'Guest ke phone par order ki progress',
      'Kitchen board: New, In progress, Ready',
      'Naye order par awaaz',
      'Order hold ya cancel',
      'Prep checklist aur ticket print',
      'Parcel orders',
      'Aaj ke top dishes aur peak hour',
    ],
  },
  {
    title: 'Hisaab aur team',
    plan: 'Pro',
    chips: [
      'Aaj ke orders aur revenue, kal se compare',
      '7 din ka revenue chart',
      'Order history: filter, search, CSV',
      'Staff ke liye POS: counter se order entry',
      'GST compliant bill: CGST, SGST ya IGST alag',
      'Bill printer par print: A4 ya 80 mm',
      'Bill WhatsApp par bhejiye',
      'Guest ko receipt, GST ke breakup ke saath',
      'Payment Cash ya UPI, counter par',
      'Roles: owner, manager, kitchen, waiter',
      'Team ko invite aur sign-in link',
    ],
  },
];

/** How many chips the panel holds (counted, never typed in). */
export const MORE_COUNT = MORE_GROUPS.reduce((sum, group) => sum + group.chips.length, 0);

export const MORE_COPY = {
  title: 'Aur kya kya milta hai',
  /** "28 aur": the real number of chips. */
  count: `${MORE_COUNT} aur`,
} as const;
