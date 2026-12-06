// The words and the sample data of the "Screens" section (id="screens"): five paper-and-ink drawings of the product's screens (the fifth, the staff's POS counter, is
// a promise the product must keep by launch: D-34), each cropped by a quiet frame. Two kinds of words live here:
//   1. The section's own Hinglish (the heading, the lead, the tab labels, the one line per screen, the sample-data caption). Every one is NEW and waits for
//      the owner's nod (see the NEW list in the build report); none promises a time, a saving, a count or a price.
//   2. The product's real English UI labels, as the product shows them, shortened. Where each comes from is written beside it ("src/i18n/messages/..." paths
//      are read-only sources; nothing is imported from the product).
// All numbers and names are SAMPLE data: dishes from the approved list (Paneer Tikka, Masala Dosa, Dal Tadka, Butter Naan, Jeera Rice, Masala Chai), whole-rupee
// prices as plain numbers with a small "Rs" label, Table 2 / 4 / 5 / 7 (the POS counter's switcher says T-3 / T-7 / T-9).
//
// Ids and keys are camelCase or capitalised on purpose: `npm run icons:check` reads every quoted all-lowercase word as a possible Material icon name.

import type { Plan } from '@/site/copy/hinglish';

export type ScreenId = 'Guest' | 'Editor' | 'Orders' | 'Kitchen' | 'Pos';

export interface ScreenMeta {
  id: ScreenId;
  /** The tab's label, and the panel's h3. */
  label: string;
  plan: Plan;
  /** The ONE line the callout carries (NEW). */
  callout: string;
}

// ---- The section's own words. NEW: needs the owner's nod. ----
export const SCREENS_HEADING = 'Paanch screen, ek hi order';
export const SCREENS_LEAD = 'Tab badaliye aur dekhiye: guest ka phone, aapka menu editor, orders, kitchen aur counter ka POS.';
export const SCREENS_SAMPLE = 'Sirf samjhane ke liye: sample data';
export const SCREENS_TABLIST_LABEL = 'Product ki screens';

export const SCREEN_LIST: readonly ScreenMeta[] = [
  { id: 'Guest', label: 'Guest ka phone', plan: 'Free', callout: 'Free mein menu aur offers. Add aur cart Pro mein, order ke saath.' },
  { id: 'Editor', label: 'Menu editor', plan: 'Free', callout: 'Dish khatam? Switch band kijiye, guest ko Sold out dikhega.' },
  { id: 'Orders', label: 'Orders', plan: 'Pro', callout: 'Har order ka status badalta hai aur guest ke phone par dikhta hai.' },
  { id: 'Kitchen', label: 'Kitchen', plan: 'Pro', callout: 'Parchi ki jagah live ticket: table, dish aur timer ek nazar mein.' },
  { id: 'Pos', label: 'POS counter', plan: 'Pro', callout: 'Counter par order daaliye; bill GST ke saath print ya WhatsApp par.' },
];

// ---- Sample dishes (whole rupees) ----
export interface Dish {
  name: string;
  price: number;
}

export const DISH = {
  paneerTikka: { name: 'Paneer Tikka', price: 220 },
  masalaDosa: { name: 'Masala Dosa', price: 140 },
  dalTadka: { name: 'Dal Tadka', price: 180 },
  jeeraRice: { name: 'Jeera Rice', price: 120 },
  butterNaan: { name: 'Butter Naan', price: 50 },
  masalaChai: { name: 'Masala Chai', price: 40 },
} as const satisfies Record<string, Dish>;

// ---- 1. Guest ka phone. Labels from the guest menu: menu.add "Add", menu.offerCode "Code {code}", cart.itemMany "{count} items", menu.viewCart "View cart",
//      ticket.table "Table {n}", menu.vegShort "Veg" (src/i18n/messages/en.ts); components/restaurant/StickyCartBar.tsx (count, total, "View cart"). ----
export const GUEST = {
  /** A placeholder: the owner's own name goes here, so it is words, not a made-up brand (NEW). */
  restaurant: 'Aapka restaurant',
  table: 'Table 7',
  categories: ['Starters', 'Main course', 'Breads'],
  add: 'Add',
  veg: 'Veg',
  offer: 'Code WELCOME',
  cartCount: '2 items',
  cartTotal: 360,
  viewCart: 'View cart',
  selected: 'Selected',
  inOrder: 'In your order',
  sections: [
    { title: 'Starters', dishes: [{ dish: DISH.paneerTikka, qty: 1, offer: true }] },
    {
      title: 'Main course',
      dishes: [
        { dish: DISH.masalaDosa, qty: 1, offer: false },
        { dish: DISH.dalTadka, qty: 0, offer: false },
      ],
    },
  ],
} as const;

// ---- 2. Menu editor. Labels from adminCatalog.menu: colDish "Dish", colPrice "Price", colAvailable "Available", addDish "Add dish", statusSoldOut "Sold out",
//      dishMany "{count} dishes", and manageTitle "Categories" (src/i18n/messages/modules/adminCatalog.ts); components/admin/catalog/DishRow.tsx, PriceCell.tsx. ----
export const EDITOR = {
  categoriesTitle: 'Categories',
  addDish: 'Add dish',
  colDish: 'Dish',
  colPrice: 'Price',
  colAvailable: 'Available',
  soldOut: 'Sold out',
  selectedCategory: 'Main course',
  categories: [
    { name: 'Starters', count: '1 dish' },
    { name: 'Main course', count: '3 dishes' },
    { name: 'Breads', count: '1 dish' },
  ],
  rows: [
    { dish: DISH.masalaDosa, available: true },
    { dish: DISH.dalTadka, available: true },
    { dish: DISH.jeeraRice, available: false },
  ],
} as const;

// ---- 3. Orders. Labels from adminOrders.orders (colTable, colItems, colStatus, today, summaryMany "{count} orders", moreItems "+{n} more") and the real statuses
//      of order.status (pending is shown to the guest as "Placed", completed as "Served"): Placed, Accepted, Preparing, Ready, Served
//      (src/i18n/messages/en.ts, src/lib/services/types.ts OrderStatus; components/admin/orders/OrdersResults.tsx). ----
export type OrderStatusWord = 'Placed' | 'Accepted' | 'Preparing' | 'Ready' | 'Served';

export interface OrderRow {
  table: string;
  itemsText: string;
  /** What the row's items add up to, spelled the product's way. */
  count: string;
  status: OrderStatusWord;
  time: string;
  highlighted: boolean;
}

export const ORDERS = {
  title: 'Orders',
  range: 'Today',
  summary: '5 orders',
  rows: [
    { table: 'Table 4', itemsText: 'Paneer Tikka, Dal Tadka +1 more', count: '3 items', status: 'Preparing', time: '12:38', highlighted: false },
    { table: 'Table 7', itemsText: 'Paneer Tikka, Jeera Rice', count: '2 items', status: 'Ready', time: '12:41', highlighted: true },
    { table: 'Table 2', itemsText: 'Masala Dosa, Dal Tadka +1 more', count: '4 items', status: 'Placed', time: '12:43', highlighted: false },
    { table: 'Table 5', itemsText: 'Masala Chai', count: '1 item', status: 'Accepted', time: '12:44', highlighted: false },
    { table: 'Table 1', itemsText: 'Dal Tadka, Butter Naan', count: '2 items', status: 'Served', time: '12:31', highlighted: false },
  ] as readonly OrderRow[],
} as const;

// ---- 4. Kitchen screen. Labels from kds: title "Kitchen display", header.live "Live", column.new "New", column.progress "In progress", column.ready "Ready",
//      filter.withCount "{label} ({count})", ticket.elapsed "Time since ordered" (src/i18n/messages/modules/kds.ts); components/kitchen/*. The task said
//      "Preparing" for the middle column; the product's own column is "In progress" (its tickets say "Preparing"), so that is what is drawn. ----
export interface TicketLine {
  qty: number;
  name: string;
}

export interface Ticket {
  table: string;
  timer: string;
  lines: readonly TicketLine[];
  highlighted: boolean;
}

export interface KitchenColumn {
  label: string;
  tickets: readonly Ticket[];
}

export const KITCHEN = {
  title: 'Kitchen display',
  live: 'Live',
  elapsed: 'Time since ordered',
  highlight: 'Highlighted',
  columns: [
    {
      label: 'New (1)',
      tickets: [
        {
          table: 'Table 2',
          timer: '00:48',
          highlighted: false,
          lines: [
            { qty: 2, name: 'Masala Dosa' },
            { qty: 1, name: 'Dal Tadka' },
            { qty: 1, name: 'Masala Chai' },
          ],
        },
      ],
    },
    {
      label: 'In progress (1)',
      tickets: [
        {
          table: 'Table 4',
          timer: '03:20',
          highlighted: false,
          lines: [
            { qty: 1, name: 'Paneer Tikka' },
            { qty: 1, name: 'Dal Tadka' },
            { qty: 1, name: 'Butter Naan' },
          ],
        },
      ],
    },
    {
      label: 'Ready (1)',
      tickets: [
        {
          table: 'Table 7',
          timer: '04:12',
          highlighted: true,
          lines: [
            { qty: 1, name: 'Paneer Tikka' },
            { qty: 1, name: 'Jeera Rice' },
          ],
        },
      ],
    },
  ] as readonly KitchenColumn[],
} as const;

// ---- 5. POS counter (a NEW screen, D-34: the owner's order, "yeh sab chahiye bhale hamari product me na ho"; the product has no staff-side order entry today, so
//      there is nothing to copy and the claim must be true by launch). Where the product already has a word it is reused: adminCatalog.menu.searchLabel "Search dishes",
//      cart.subtotal "Subtotal" and cart.total "Total" (src/i18n/messages/en.ts), order.print "Print", adminInvoices.list.cgstSgst "CGST + SGST". The three actions
//      ("Bill banao", "Print", "WhatsApp par bhejo") and the chip "GST compliant" are the owner's own words (NEW). Table 7's running bill: GST at 5 % shown as 2.5 % CGST +
//      2.5 % SGST on the subtotal, in whole rupees; every figure is DERIVED from the lines below so the sums can never disagree on the page. ----
export interface PosLine {
  dish: Dish;
  qty: number;
}

const POS_LINES: readonly PosLine[] = [
  { dish: DISH.paneerTikka, qty: 1 },
  { dish: DISH.dalTadka, qty: 2 },
  { dish: DISH.butterNaan, qty: 2 },
];
const POS_ITEMS = POS_LINES.reduce((sum, line) => sum + line.qty, 0);
const POS_SUBTOTAL = POS_LINES.reduce((sum, line) => sum + line.dish.price * line.qty, 0);
/** 2.5 % of the subtotal, whole rupees (680 gives 17). */
const POS_HALF_TAX = Math.round((POS_SUBTOTAL * 25) / 1000);
const POS_TILES: readonly Dish[] = [DISH.paneerTikka, DISH.masalaDosa, DISH.dalTadka, DISH.butterNaan, DISH.jeeraRice, DISH.masalaChai];

export const POS = {
  tablesLabel: 'Tables',
  tables: ['T-3', 'T-7', 'T-9'],
  selectedTable: 'T-7',
  search: 'Search dishes',
  categories: ['All', 'Starters', 'Main course', 'Breads'],
  selectedCategory: 'All',
  inBill: 'In the bill',
  /** The dish grid: every dish, with how many of it are already on the bill (0 = none). */
  tiles: POS_TILES.map((dish): PosLine => ({ dish, qty: POS_LINES.find((line) => line.dish.name === dish.name)?.qty ?? 0 })),
  billTitle: GUEST.table,
  itemCount: `${POS_ITEMS} items`,
  qtyLabel: 'Quantity',
  lines: POS_LINES,
  subtotalLabel: 'Subtotal',
  subtotal: POS_SUBTOTAL,
  taxes: [
    { label: 'CGST 2.5%', amount: POS_HALF_TAX },
    { label: 'SGST 2.5%', amount: POS_HALF_TAX },
  ],
  totalLabel: 'Total',
  total: POS_SUBTOTAL + 2 * POS_HALF_TAX,
  gst: 'GST compliant',
  makeBill: 'Bill banao',
  print: 'Print',
  whatsapp: 'WhatsApp par bhejo',
};
