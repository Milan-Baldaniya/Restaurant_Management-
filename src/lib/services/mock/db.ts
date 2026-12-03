// The demo restaurant's whole database, in one place. The guest portal, the kitchen display and the admin tools all read and
// write this one record (localStorage, so it is shared across tabs of the same browser): a dish edited in admin shows in the
// guest menu, an order placed on a phone tab appears on the kitchen tab, and a waiter call reaches the kitchen banner.
// `subscribeDb` fires for changes made in this tab and, through the browser's `storage` event, in other tabs.
import { computeTotals } from '@/lib/pricing';
import type { AdminTable, MenuCategory, Offer, Order, OrderLine, OrderStatus, RestaurantSettings, StaffMember, WaiterCall } from '../types';
import { DEMO_MENU, DEMO_OFFERS, DEMO_SLUG, DEMO_TABLE_COUNT, demoTable } from './demo-data';

export interface StoredOrder {
  order: Order;
  /** Idempotency key it was placed with. */
  key: string;
  /** Once the kitchen has acted on an order its status is what the kitchen set; before that the demo walks it along on a timer. */
  kitchenManaged: boolean;
}

export interface DemoDb {
  settings: RestaurantSettings;
  menu: MenuCategory[];
  offers: Offer[];
  tables: AdminTable[];
  staff: StaffMember[];
  orders: StoredOrder[];
  waiterCalls: WaiterCall[];
}

const KEY = 'rm:v1:demo-db';
const EVENT = 'rm:demo-db-changed';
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
  const items = DEMO_MENU.flatMap((c) => c.items).filter((i) => i.isAvailable);
  const make = (number: number, createdAt: number, status: OrderStatus, tableNumber: number): StoredOrder => {
    const count = 1 + Math.floor(rand() * 3);
    const lines: OrderLine[] = [];
    for (let k = 0; k < count; k++) {
      const item = items[Math.floor(rand() * items.length)];
      if (lines.some((l) => l.itemId === item.id)) continue;
      lines.push({ itemId: item.id, name: item.name, price: item.price, quantity: 1 + Math.floor(rand() * 2), dietary: item.dietary, imageUrl: null });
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
  };
}

function defaults(): DemoDb {
  const now = Date.now();
  return {
    settings: seedSettings(),
    menu: DEMO_MENU,
    offers: DEMO_OFFERS,
    tables: Array.from({ length: DEMO_TABLE_COUNT + 1 }, (_, n) => ({ number: n, isActive: true, qrToken: `d${n}x7`, qrRotatedAt: iso(now - 30 * 86_400_000) })),
    staff: [
      { id: 'staff-1', name: 'Asha Mehta', email: 'owner@demo.test', mobile: null, loginId: 'owner@demo.test', role: 'owner', isActive: true },
      { id: 'staff-2', name: 'Rahul Shah', email: 'rahul@demo.test', mobile: null, loginId: 'rahul@demo.test', role: 'manager', isActive: true },
      { id: 'staff-3', name: 'Kavya Nair', email: 'kitchen@demo.test', mobile: null, loginId: 'kitchen@demo.test', role: 'kitchen', isActive: true },
      { id: 'staff-4', name: 'Dev Patel', email: 'dev@demo.test', mobile: null, loginId: 'dev@demo.test', role: 'waiter', isActive: true },
    ],
    orders: buildSeedOrders(now),
    waiterCalls: [],
  };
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
      return { ...stored, settings: { ...seedSettings(), ...stored.settings }, staff };
    }
  } catch {
    /* fall through to a fresh database */
  }
  const fresh = defaults();
  writeDb(fresh);
  return fresh;
}

export function writeDb(db: DemoDb) {
  const trimmed = { ...db, orders: db.orders.slice(-MAX_ORDERS) };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    /* blocked or full storage: the demo keeps working for this page view only */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Applies a change to the database and saves it. The updater may mutate the object it is given. */
export function updateDb(change: (db: DemoDb) => void): DemoDb {
  const db = readDb();
  change(db);
  writeDb(db);
  return db;
}

/** Fires for changes in this tab and in other tabs of the same browser. */
export function subscribeDb(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Back to the seeded demo: for the "Reset demo data" button in admin settings. */
export function resetDb() {
  writeDb(defaults());
}
