// The demo restaurant's whole database, in one place. The guest portal, the kitchen display and the admin tools all read and
// write this one record (localStorage, so it is shared across tabs of the same browser): a dish edited in admin shows in the
// guest menu, an order placed on a phone tab appears on the kitchen tab, and a waiter call reaches the kitchen banner.
// `subscribeDb` fires for changes made in this tab and, through the browser's `storage` event, in other tabs.
import { isCombo, linkedItemIds } from '@/lib/menu/links';
import { computeTotals } from '@/lib/pricing';
import type { AdminTable, MenuCategory, MenuItem, Offer, Order, OrderLine, OrderStatus, RestaurantSettings, StaffMember, WaiterCall } from '../types';
import { DEMO_COMBO_CATEGORY, DEMO_GOOGLE_REVIEW_URL, DEMO_MENU, DEMO_OFFERS, DEMO_SHOWCASE_OFFER, DEMO_SLUG, DEMO_TABLE_COUNT, demoTable } from './demo-data';
import { UNDATED } from './offers';
import { seedReviews, type StoredReview } from './review-seed';
import { DEMO_DB_EVENT, DEMO_DB_KEY, subscribeDb } from '@/lib/demo/events';

// The subscription lives in lib/demo/events.ts (the back-office hooks use it without loading this file); re-exported for this file's own importers.
export { subscribeDb };

export interface StoredOrder {
  order: Order;
  /** Idempotency key it was placed with. */
  key: string;
  /** Once the kitchen has acted on an order its status is what the kitchen set; before that the demo walks it along on a timer. */
  kitchenManaged: boolean;
}

/**
 * The shape of the stored database. A blob without a stamp (1) was saved before dishes had options and tags; 2 has `options` and `badges` on every dish
 * and `options` on every order line; 3 has the offer fields (`kind`, `autoApply`, `createdAt`) on every offer and the demo's automatic showcase offer; 4 has the
 * "Combos" category with the showcase combo and the unlisted papad it uses (docs/menu/combo-spec.md).
 * A returning browser is upgraded in place on its next read (the upgrade function below): nothing it holds is thrown away.
 */
export const DB_VERSION = 5;

export interface DemoDb {
  /** `DB_VERSION` when it was saved. Missing (read as 1) in a database saved before the stamp existed. */
  version: number;
  settings: RestaurantSettings;
  menu: MenuCategory[];
  offers: Offer[];
  tables: AdminTable[];
  staff: StaffMember[];
  orders: StoredOrder[];
  waiterCalls: WaiterCall[];
  /** Guest ratings and the owner's own entries (reviews.ts). */
  reviews: StoredReview[];
}

const KEY = DEMO_DB_KEY;
const EVENT = DEMO_DB_EVENT;
const MAX_ORDERS = 120;

/** Highest order number the seed data uses; guest orders continue from the next one. */
export const SEED_LAST_NUMBER = 1041;

const iso = (ms: number) => new Date(ms).toISOString();

// A tiny deterministic generator, so the seeded history is the same shape on every machine.
function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildSeedOrders(now: number): StoredOrder[] {
  const rand = lcg(42);
  // The history is the restaurant's own dishes sold one at a time: never a combo and never a dish kept off the menu. The pick list, and so every number the generator
  // draws from it, is exactly what it was before the combo existed (tests/unit/mock-combos.test.mjs holds the seeded orders to it).
  const items = DEMO_MENU.flatMap((c) => c.items).filter((i) => i.isAvailable && i.isListed !== false && !isCombo(i));
  const make = (number: number, createdAt: number, status: OrderStatus, tableNumber: number): StoredOrder => {
    const count = 1 + Math.floor(rand() * 3);
    const lines: OrderLine[] = [];
    for (let k = 0; k < count; k++) {
      const item = items[Math.floor(rand() * items.length)];
      if (lines.some((l) => l.itemId === item.id)) continue;
      lines.push({ itemId: item.id, menuItemId: item.id, name: item.name, price: item.price, quantity: 1 + Math.floor(rand() * 2), dietary: item.dietary, imageUrl: null, options: [] });
    }
    const totals = computeTotals(lines, 500);
    const closed = status === 'completed' || status === 'cancelled';
    const prepMinutes = 8 + Math.floor(rand() * 13);
    const order: Order = {
      id: `demo-seed-${number}`,
      number: String(number),
      status,
      createdAt: iso(createdAt),
      table: demoTable(tableNumber),
      lines,
      totals,
      paymentMethod: rand() > 0.5 ? 'upi' : 'cash',
      instructions: '',
      promoCode: null,
      acceptedAt: status === 'pending' ? null : iso(createdAt + 60_000),
      closedAt: closed ? iso(createdAt + (prepMinutes + 1) * 60_000) : null,
      onHold: false,
      prepChecked: [],
    };
    return { order, key: `seed-${number}`, kitchenManaged: true };
  };

  const seeded: StoredOrder[] = [];
  let number = 1000;
  // Seven days of served orders, a few more on busier days.
  [5, 6, 4, 7, 5, 6, 5].forEach((perDay, index) => {
    const daysAgo = 6 - index;
    for (let k = 0; k < perDay; k++) {
      // Spread through the evening of that day; today's are placed earlier than now.
      const at = daysAgo === 0 ? now - (k + 1) * 53 * 60_000 : now - daysAgo * 86_400_000 - k * 41 * 60_000;
      seeded.push(make(number++, at, rand() > 0.94 ? 'cancelled' : 'completed', 1 + Math.floor(rand() * DEMO_TABLE_COUNT)));
    }
  });

  // Three tickets on the board right now: new, in progress and ready, at different ages.
  const active = make(number++, now - 2 * 60_000, 'pending', 3);
  const cooking = make(number++, now - 9 * 60_000, 'preparing', 7);
  const ready = make(number++, now - 21 * 60_000, 'ready', 2);
  cooking.order.instructions = 'Less spicy, no onion';
  seeded.push(active, cooking, ready);
  return seeded;
}

function seedSettings(): DemoDb['settings'] {
  return {
    name: 'Spice Route Kitchen',
    slug: DEMO_SLUG,
    logoUrl: null,
    brandSeed: null,
    enabledLocales: ['en', 'hi', 'gu'],
    defaultLocale: 'en',
    currency: 'INR',
    taxRateBps: 500,
    timezone: 'Asia/Kolkata',
    requireTableToken: false,
    legalName: 'Spice Route Kitchen Private Limited',
    gstin: '24ABCDE1234F1Z5',
    addressLine: '12 Ring Road',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395001',
    fssaiNumber: '12345678901234',
    invoicePrefix: 'INV',
    googleReviewUrl: DEMO_GOOGLE_REVIEW_URL,
  };
}

/** A copy that shares nothing with the seed constants, so a change made through the database can never alter the seed itself. */
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function defaults(): DemoDb {
  const now = Date.now();
  return {
    version: DB_VERSION,
    settings: seedSettings(),
    menu: copy(DEMO_MENU),
    offers: copy(DEMO_OFFERS),
    tables: Array.from({ length: DEMO_TABLE_COUNT + 1 }, (_, n) => ({ number: n, isActive: true, qrToken: `d${n}x7`, qrRotatedAt: iso(now - 30 * 86_400_000) })),
    staff: [
      { id: 'staff-1', name: 'Asha Mehta', email: 'owner@demo.test', mobile: null, loginId: 'owner@demo.test', role: 'owner', isActive: true },
      { id: 'staff-2', name: 'Rahul Shah', email: 'rahul@demo.test', mobile: null, loginId: 'rahul@demo.test', role: 'manager', isActive: true },
      { id: 'staff-3', name: 'Kavya Nair', email: 'kitchen@demo.test', mobile: null, loginId: 'kitchen@demo.test', role: 'kitchen', isActive: true },
      { id: 'staff-4', name: 'Dev Patel', email: 'dev@demo.test', mobile: null, loginId: 'dev@demo.test', role: 'waiter', isActive: true },
    ],
    orders: buildSeedOrders(now),
    waiterCalls: [],
    reviews: seedReviews(now),
  };
}

/** A dish saved before options existed has none; it gets what the seed shows for it (only when it is a seed dish and has nothing of its own). */
function upgradeDish(dish: MenuItem, seed: MenuItem | undefined): MenuItem {
  const ownOptions = Array.isArray(dish.options) && dish.options.length > 0;
  const ownBadges = Array.isArray(dish.badges) && dish.badges.length > 0;
  return {
    ...dish,
    options: ownOptions ? dish.options : seed ? copy(seed.options) : [],
    badges: ownBadges ? dish.badges : seed ? [...seed.badges] : [],
  };
}

/**
 * The showcase combo, added to a menu that does not have it. Only what is missing is added (a dish with the combo's or the papad's id is the visitor's and stays as
 * it is), in the "Combos" category (made at the end when the visitor's menu has none). A visitor who has since deleted one of the dishes the combo is made of gets
 * no combo: it would open with a part that is gone, which is never free but is never useful either, and `Reset demo data` brings the whole showcase back.
 */
function withShowcaseCombo(menu: MenuCategory[]): MenuCategory[] {
  const have = new Set(menu.flatMap((category) => category.items.map((dish) => dish.id)));
  const missing = DEMO_COMBO_CATEGORY.items.filter((dish) => !have.has(dish.id));
  if (missing.length === 0) return menu;
  const own = new Set(DEMO_COMBO_CATEGORY.items.map((dish) => dish.id));
  const parts = DEMO_COMBO_CATEGORY.items.flatMap((dish) => linkedItemIds(dish.options)).filter((id) => !own.has(id));
  if (!parts.every((id) => have.has(id))) return menu;
  const category = menu.find((c) => c.id === DEMO_COMBO_CATEGORY.id);
  if (category) return menu.map((c) => (c === category ? { ...c, items: [...c.items, ...copy(missing)] } : c));
  const sortOrder = menu.reduce((highest, c) => Math.max(highest, c.sortOrder), 0) + 1;
  return [...menu, { ...copy(DEMO_COMBO_CATEGORY), sortOrder, items: copy(missing) }];
}

/** An order line saved before options existed: no choices, and the dish it was for is the line's own id (a cart line was the dish id then). */
function upgradeLine(line: OrderLine): OrderLine {
  return {
    ...line,
    menuItemId: line.menuItemId === undefined ? line.itemId : line.menuItemId,
    options: Array.isArray(line.options) ? line.options : [],
  };
}

/**
 * An offer saved before offers could apply by themselves or be buy-X-get-Y: a percent offer that applies only when typed, made when the seed offer with its
 * code was (one the visitor made is dated before every seed offer, as it existed first). A field the record already has is never changed.
 */
function upgradeOffer(offer: Offer): Offer {
  const seed = DEMO_OFFERS.find((o) => o.code === offer.code);
  return { ...offer, kind: offer.kind ?? 'percent', autoApply: offer.autoApply ?? false, createdAt: offer.createdAt ?? seed?.createdAt ?? UNDATED };
}

/**
 * Brings a stored database up to `DB_VERSION` without losing anything the visitor did (orders, staff, settings, menu edits, offers, tables):
 *  - every dish gets `options` and `badges`, and every order line gets `options` and `menuItemId` (`[]`/the dish id), always, so a record that lacks them
 *    (an older save, or one a test wrote by hand) never reaches a screen as `undefined`;
 *  - a database saved before version 2 also gets the demo's own option showcase on the seed dishes that have no options of their own yet
 *    (same ids, same prices: only `options` and `badges` are added). A dish the visitor has edited to carry options or tags is left as it is;
 *  - every offer gets its offer fields, always (see `upgradeOffer`), and a database saved before version 3 also gets the demo's automatic showcase offer,
 *    once, unless an offer with its code is there already. The visitor's own offers (and a WELCOME10 they deleted) are left as they are;
 *  - a database saved before version 4 also gets the "Combos" category with the showcase combo and its unlisted papad, once (see `withShowcaseCombo`).
 *  - a database saved before version 5 also gets the demo's starting reviews, once (see `seedReviews`).
 */
function upgrade(stored: DemoDb): DemoDb {
  const version = typeof stored.version === 'number' ? stored.version : 1;
  const seedDishes = version < 2 ? new Map(DEMO_MENU.flatMap((category) => category.items).map((dish): [string, MenuItem] => [dish.id, dish])) : null;
  const upgraded = (stored.menu ?? []).map((category) => ({
    ...category,
    items: (category.items ?? []).map((dish) => upgradeDish(dish, seedDishes?.get(dish.id))),
  }));
  const menu = version < 4 ? withShowcaseCombo(upgraded) : upgraded;
  const orders = (stored.orders ?? []).map((entry) => (Array.isArray(entry.order?.lines) ? { ...entry, order: { ...entry.order, lines: entry.order.lines.map(upgradeLine) } } : entry));
  const offers = (stored.offers ?? []).map(upgradeOffer);
  if (version < 3 && !offers.some((offer) => offer.code === DEMO_SHOWCASE_OFFER.code)) offers.push(copy(DEMO_SHOWCASE_OFFER));
  return { ...stored, version: Math.max(version, DB_VERSION), menu, orders, offers };
}

export function readDb(): DemoDb {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      // A database saved before a setting existed gets that setting's default, so the screens never read `undefined`.
      const stored = JSON.parse(raw) as DemoDb;
      const staff = (stored.staff ?? []).map((member) => ({
        ...member,
        email: member.email ?? null,
        mobile: member.mobile ?? null,
        loginId: member.loginId ?? member.email ?? member.mobile ?? '',
      }));
      let db: DemoDb = { ...stored, settings: { ...seedSettings(), ...stored.settings }, staff, reviews: stored.reviews ?? seedReviews(Date.now()) };
      try {
        db = upgrade(db);
      } catch {
        /* a record in a shape nobody expected: keep the visitor's data as it is rather than start over */
      }
      // Saved once, quietly (the other tabs hear it through the browser's `storage` event and read the upgraded copy themselves).
      if (stored.version !== db.version) save(db);
      return db;
    }
  } catch {
    /* fall through to a fresh database */
  }
  const fresh = defaults();
  writeDb(fresh);
  return fresh;
}

function save(db: DemoDb) {
  const trimmed = { ...db, orders: db.orders.slice(-MAX_ORDERS) };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    /* blocked or full storage: the demo keeps working for this page view only */
  }
}

export function writeDb(db: DemoDb) {
  save(db);
  window.dispatchEvent(new Event(EVENT));
}

/** Applies a change to the database and saves it. The updater may mutate the object it is given. */
export function updateDb(change: (db: DemoDb) => void): DemoDb {
  const db = readDb();
  change(db);
  writeDb(db);
  return db;
}

/** Back to the seeded demo: for the "Reset demo data" button in admin settings. */
export function resetDb() {
  writeDb(defaults());
}
