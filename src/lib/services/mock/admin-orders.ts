// The demo restaurant's order history and activity log. Order search runs over the demo database exactly as the database function
// `admin_orders` does for live restaurants (same filters, same newest-first keyset paging, same summary rules), so the screen
// behaves identically on both. The activity log is a fixed, believable history spread over the last ten days.
import type { AdminService, AuditEntry, Order, OrderFilters, OrderPage } from '../types';
import { readDb } from './db';
import { orderNow } from './orders';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

// ── Orders ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const FIRST_NAMES = ['Aarav', 'Diya', 'Kabir', 'Ananya', 'Rohan', 'Meera', 'Vihaan', 'Isha', 'Arjun', 'Saanvi', 'Neel', 'Priya', 'Kunal', 'Tanvi', 'Yash', 'Nisha'];
const LAST_NAMES = ['Shah', 'Patel', 'Mehta', 'Iyer', 'Desai', 'Joshi', 'Kapoor', 'Nair', 'Reddy', 'Gupta', 'Trivedi', 'Menon', 'Bhatt', 'Parikh', 'Vyas', 'Kulkarni'];

/**
 * The seeded orders have no guest, so the demo makes one up from the order number: always the same person for the same number,
 * and now and then nobody (a guest who skipped the details). A guest saved with the order itself wins.
 */
export function demoGuest(order: Order): NonNullable<Order['guest']> {
  if (order.guest) return order.guest;
  const n = Number(order.number) || 0;
  if (n % 9 === 0) return { name: null, mobile: null };
  const h = Math.imul(n + 17, 2654435761) >>> 0;
  const name = `${FIRST_NAMES[h % FIRST_NAMES.length]} ${LAST_NAMES[(h >>> 8) % LAST_NAMES.length]}`;
  const tail = String(Math.imul(n + 101, 40503) >>> 0).padStart(9, '0').slice(-9);
  return { name, mobile: `${['9', '8', '7', '6'][h % 4]}${tail}` };
}

/** The order's number, a guest's name or mobile, or a dish name, the way the database matches them. */
function matchesQuery(order: Order, guest: NonNullable<Order['guest']>, raw: string): boolean {
  const q = raw.trim();
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    order.number === q.replace(/^#/, '') ||
    (guest.name?.toLowerCase().includes(needle) ?? false) ||
    (guest.mobile?.includes(q) ?? false) ||
    // The database searches the dish name as it was saved on the order (English).
    order.lines.some((l) => (l.name.en ?? '').toLowerCase().includes(needle))
  );
}

/** Newest first, ties broken by id: the same order as `order by created_at desc, id desc`. */
const newestFirst = (a: Order, b: Order) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);

function isBefore(order: Order, cursor: NonNullable<OrderFilters['before']>): boolean {
  const at = Date.parse(order.createdAt);
  const cursorAt = Date.parse(cursor.createdAt);
  return at < cursorAt || (at === cursorAt && order.id < cursor.id);
}

function searchOrders(filters: OrderFilters): OrderPage {
  const limit = Math.min(Math.max(Math.trunc(filters.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
  const from = filters.from ? Date.parse(filters.from) : null;
  const to = filters.to ? Date.parse(filters.to) : null;
  const now = Date.now();

  const matched = readDb()
    .orders.map((stored) => orderNow(stored, now))
    .map((order): Order => ({ ...order, guest: demoGuest(order) }))
    .filter((o) => {
      const at = Date.parse(o.createdAt);
      return (
        (!filters.status?.length || filters.status.includes(o.status)) &&
        (from === null || at >= from) &&
        (to === null || at < to) &&
        (filters.table === undefined || filters.table === null || o.table?.number === filters.table) &&
        (!filters.payment || o.paymentMethod === filters.payment) &&
        matchesQuery(o, o.guest!, filters.query ?? '')
      );
    })
    .sort(newestFirst);

  const after = filters.before ? matched.filter((o) => isBefore(o, filters.before!)) : matched;
  const revenue = matched.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.totals.total, 0);
  return {
    orders: after.slice(0, limit),
    hasMore: after.length > limit,
    summary: { orders: matched.length, revenue: Math.round((revenue + Number.EPSILON) * 100) / 100 },
  };
}

// ── Activity ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const OWNER = 'owner@demo.test';
const MANAGER = 'rahul@demo.test';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The log is dated from when this page was opened, so "ten minutes ago" stays the same entry while paging through it. */
const ANCHOR = Date.now();

type Seed = [agoMs: number, actor: string, action: AuditEntry['action'], entity: string, entityId: string, changes: Record<string, unknown>];

const change = (from: unknown, to: unknown) => ({ from, to });

const SEEDS: Seed[] = [
  [6 * MINUTE, OWNER, 'update', 'menu_items', 'paneer-tikka', { price: change(260, 280), _label: 'Paneer tikka' }],
  [38 * MINUTE, MANAGER, 'update', 'menu_items', 'fish-tikka', { is_available: change(true, false), _label: 'Fish tikka' }],
  [95 * MINUTE, OWNER, 'insert', 'offers', 'FESTIVE15', { id: 'offer-festive15', code: 'FESTIVE15', percent_off: 15, min_subtotal: 400, max_discount: 150, is_active: true, _label: 'FESTIVE15' }],
  [190 * MINUTE, MANAGER, 'update', 'tables', 'table-4', { qr_rotated_at: change('2026-11-01T09:00:00.000Z', new Date(ANCHOR - 190 * MINUTE).toISOString()), _label: 'Table 4' }],
  [330 * MINUTE, OWNER, 'update', 'restaurants', 'demo-restaurant', { tax_rate_bps: change(1200, 500), _label: 'Spice Route Kitchen' }],
  [DAY + 2 * HOUR, OWNER, 'update', 'restaurant_users', 'staff-4', { role: change('kitchen', 'waiter'), _label: 'Dev Patel' }],
  [DAY + 5 * HOUR, OWNER, 'insert', 'restaurant_users', 'staff-3', { id: 'staff-3', role: 'kitchen', email: 'kitchen@demo.test', display_name: 'Kavya Nair', is_active: true, _label: 'Kavya Nair' }],
  [DAY + 9 * HOUR, MANAGER, 'update', 'menu_items', 'butter-chicken', { price: change(340, 360), _label: 'Butter chicken' }],
  [2 * DAY + 3 * HOUR, OWNER, 'update', 'offers', 'LUNCH20', { is_active: change(true, false), _label: 'LUNCH20' }],
  [2 * DAY + 3 * HOUR + 5 * MINUTE, OWNER, 'update', 'offers', 'LUNCH20', { max_discount: change(150, 100), _label: 'LUNCH20' }],
  [2 * DAY + 8 * HOUR, OWNER, 'insert', 'menu_items', 'masala-chaas', { id: 'masala-chaas', name: 'Masala chaas', price: 80, dietary: 'veg', is_available: true, is_popular: false, _label: 'Masala chaas' }],
  [2 * DAY + 8 * HOUR + 20 * MINUTE, OWNER, 'insert', 'categories', 'cat-drinks', { id: 'cat-drinks', name: 'Drinks', sort_order: 5, _label: 'Drinks' }],
  [3 * DAY + 6 * HOUR, MANAGER, 'update', 'categories', 'cat-breads', { name: change('Bread', 'Breads'), _label: 'Breads' }],
  [3 * DAY + 6 * HOUR + 1 * MINUTE, MANAGER, 'update', 'menu_items', 'chicken-tikka', { sort_order: change(2, 3), _label: 'Chicken tikka' }],
  [3 * DAY + 6 * HOUR + 1 * MINUTE + 1000, MANAGER, 'update', 'menu_items', 'paneer-tikka', { sort_order: change(1, 2), _label: 'Paneer tikka' }],
  [3 * DAY + 6 * HOUR + 1 * MINUTE + 2000, MANAGER, 'update', 'menu_items', 'hara-bhara-kebab', { sort_order: change(3, 1), _label: 'Hara bhara kebab' }],
  [4 * DAY, OWNER, 'delete', 'menu_items', 'chicken-lollipop', { id: 'chicken-lollipop', name: 'Chicken lollipop', price: 340, dietary: 'non_veg', is_available: true, _label: 'Chicken lollipop' }],
  [4 * DAY + 5 * HOUR, OWNER, 'update', 'tables', 'table-7', { is_active: change(true, false), _label: 'Table 7' }],
  [5 * DAY, OWNER, 'insert', 'tables', 'table-12', { id: 'table-12', table_number: 12, is_active: true, _label: 'Table 12' }],
  [5 * DAY + 4 * HOUR, OWNER, 'update', 'restaurants', 'demo-restaurant', { name: change('Spice Route', 'Spice Route Kitchen'), _label: 'Spice Route Kitchen' }],
  [6 * DAY, MANAGER, 'update', 'menu_items', 'gulab-jamun', { is_popular: change(false, true), _label: 'Gulab jamun' }],
  [6 * DAY + 5 * HOUR, OWNER, 'delete', 'offers', 'DIWALI25', { id: 'offer-diwali25', code: 'DIWALI25', percent_off: 25, min_subtotal: 500, is_active: false, _label: 'DIWALI25' }],
  [7 * DAY, OWNER, 'update', 'restaurant_users', 'staff-3', { is_active: change(false, true), _label: 'Kavya Nair' }],
  [8 * DAY, OWNER, 'update', 'menu_items', 'veg-biryani', { price: change(280, 300), description: change('Basmati rice with vegetables.', 'Basmati rice layered with vegetables, saffron and fried onion.'), _label: 'Veg biryani' }],
  [8 * DAY + 6 * HOUR, OWNER, 'update', 'categories', 'cat-desserts', { translations: change({ hi: { name: 'डेज़र्ट' } }, { hi: { name: 'मिठाई' } }), _label: 'Desserts' }],
  [9 * DAY, OWNER, 'insert', 'menu_items', 'garlic-naan', { id: 'garlic-naan', name: 'Garlic naan', price: 70, dietary: 'veg', is_available: true, _label: 'Garlic naan' }],
  [9 * DAY + 6 * HOUR, OWNER, 'delete', 'categories', 'cat-specials', { id: 'cat-specials', name: 'Specials', sort_order: 6, _label: 'Specials' }],
  [9 * DAY + 8 * HOUR, OWNER, 'delete', 'restaurant_users', 'staff-9', { id: 'staff-9', role: 'kitchen', email: 'old.cook@demo.test', display_name: 'Old Cook', is_active: false, _label: 'Old Cook' }],
];

function auditEntries(): AuditEntry[] {
  return SEEDS.map(([ago, actor, action, entity, entityId, changes], i) => ({
    id: String(1000 - i),
    at: new Date(ANCHOR - ago).toISOString(),
    actor,
    action,
    entity,
    entityId,
    changes,
  })).sort((a, b) => b.at.localeCompare(a.at));
}

export const adminOrders: Pick<AdminService, 'orders' | 'audit'> = {
  orders: {
    async search(_restaurant, filters) {
      return searchOrders(filters);
    },
  },
  audit: {
    async list(_restaurant, options = {}) {
      const limit = Math.min(Math.max(Math.trunc(options.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
      const before = options.before ? Date.parse(options.before) : null;
      return auditEntries()
        .filter((e) => before === null || Date.parse(e.at) < before)
        .slice(0, limit);
    },
  },
};
