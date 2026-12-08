// The demo restaurant's invoices. The whole `invoices` contract runs over the demo database the way the database functions do for a live
// restaurant (supabase/migrations/20261202120000_plans_platform_invoices.sql, section "Invoices"): the same number
// ("INV/26-27/000001": prefix, financial year from April, six-digit running number per year), the same CGST + SGST split (an odd paisa
// goes to CGST, because the database rounds half the tax up), IGST when the buyer's GSTIN is from another state, one invoice per
// order (asking again returns it), a cancelled invoice keeps its number and leaves the totals, and the same stable error codes.
//
// Invoices live in their own localStorage record, not in the shared demo database, so the demo's orders and settings are untouched.
// A first visit finds a few invoices for older served orders, so the ledger has something to show.
import type { AdminService, Invoice, InvoiceFilters, InvoicePage, Order, RestaurantSettings } from '../types';
import { demoGuest } from './admin-orders';
import { readDb } from './db';
import { orderNow } from './orders';

const KEY = 'rm:v1:demo-invoices';
const EVENT = 'rm:demo-invoices-changed';
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const SAC = '996331';
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

interface Store {
  invoices: Invoice[];
  /** Last running number used, per financial year ("26-27"). */
  counters: Record<string, number>;
}

type Buyer = { name?: string; mobile?: string; gstin?: string };

// ── Money, in whole paise ──────────────────────────────────────────────────────────────────────────────────────────────────────

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

// ── Financial year ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const pad2 = (n: number) => String(n).padStart(2, '0');

/** "26-27" for 1 April 2026 to 31 March 2027, read in the restaurant's own zone like the database does. */
function fiscalYearOf(ms: number, zone: string): string {
  let year: number;
  let month: number;
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: 'numeric' }).formatToParts(ms);
    year = Number(parts.find((p) => p.type === 'year')?.value);
    month = Number(parts.find((p) => p.type === 'month')?.value);
  } catch {
    const d = new Date(ms);
    year = d.getUTCFullYear();
    month = d.getUTCMonth() + 1;
  }
  const start = month >= 4 ? year : year - 1;
  return `${pad2(start % 100)}-${pad2((start + 1) % 100)}`;
}

// ── Building an invoice ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The database raises these as short stable codes; the screens read the message. */
function fail(code: string): never {
  throw new Error(code);
}

function buildInvoice(order: Order, settings: RestaurantSettings, buyer: Buyer | undefined, issuedAtMs: number, seq: number, fiscalYear: string): Invoice {
  const gstin = (buyer?.gstin ?? '').trim().toUpperCase() || null;
  if (gstin && !GSTIN_PATTERN.test(gstin)) fail('buyer-gstin-invalid');

  const sellerGstin = settings.gstin as string;
  const interstate = gstin !== null && gstin.slice(0, 2) !== sellerGstin.slice(0, 2);
  const taxPaise = toPaise(order.totals.tax);
  // The database rounds half the tax to the nearest paisa (halves up) for CGST and gives SGST the rest.
  const cgstPaise = interstate ? 0 : Math.ceil(taxPaise / 2);
  const sgstPaise = interstate ? 0 : taxPaise - cgstPaise;
  const igstPaise = interstate ? taxPaise : 0;

  const guest = demoGuest(order);
  const guestName = guest.name?.trim() || null;
  const guestMobile = guest.mobile?.trim() || null;

  return {
    id: `demo-inv-${issuedAtMs.toString(36)}-${seq}-${fiscalYear}`,
    orderId: order.id,
    orderNumber: order.number,
    number: `${(settings.invoicePrefix || 'INV').trim()}/${fiscalYear}/${String(seq).padStart(6, '0')}`,
    fiscalYear,
    issuedAt: new Date(issuedAtMs).toISOString(),
    status: 'issued',
    cancelledAt: null,
    cancelReason: null,
    buyer: { name: buyer?.name?.trim() || guestName, mobile: buyer?.mobile?.trim() || guestMobile, gstin },
    totals: {
      subtotal: order.totals.subtotal,
      discount: order.totals.discount,
      taxableValue: toRupees(toPaise(order.totals.subtotal) - toPaise(order.totals.discount)),
      cgst: toRupees(cgstPaise),
      sgst: toRupees(sgstPaise),
      igst: toRupees(igstPaise),
      taxRateBps: order.totals.taxRateBps,
      total: order.totals.total,
    },
    paymentMethod: order.paymentMethod,
    seller: {
      name: settings.name,
      legalName: settings.legalName as string,
      gstin: sellerGstin,
      address: settings.addressLine as string,
      city: settings.city,
      state: settings.state as string,
      pincode: settings.pincode,
      fssai: settings.fssaiNumber,
      sac: SAC,
    },
    lines: order.lines.map((l) => ({ name: invoiceLineName(l), quantity: l.quantity, price: l.price, amount: toRupees(toPaise(l.price) * l.quantity) })),
  };
}

/**
 * The dish's English name, then what was chosen: "Veg biryani (Full)", "Garlic naan (Extra butter, Extra cheese)", exactly as the database writes it. A combo's
 * part with a count above 1 keeps its count ("Thali (Dal tadka, Roti x2)", migration 20261211130000); a count of 1, or none, adds nothing.
 */
function invoiceLineName(line: Order['lines'][number]): string {
  const name = line.name.en ?? Object.values(line.name)[0] ?? '';
  const chosen = (line.options ?? [])
    .filter((option) => Boolean(option.choiceName?.en))
    .map((option) => (option.qty !== undefined && option.qty > 1 ? `${option.choiceName.en} x${option.qty}` : (option.choiceName.en as string)));
  return chosen.length ? `${name} (${chosen.join(', ')})` : name;
}

// ── The store ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Kept in memory too, so a browser that blocks storage still shows what was issued in this page view. */
let memory: Store | null = null;

function seedStore(): Store {
  const db = readDb();
  const now = Date.now();
  const store: Store = { invoices: [], counters: {} };
  const settings = db.settings;
  if (!settings.legalName || !settings.gstin || !settings.addressLine || !settings.state) return store;

  const served = db.orders
    .map((s) => orderNow(s, now))
    .filter((o) => o.status === 'completed' && Date.parse(o.createdAt) < now - 3_600_000)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  // A third of the older served orders, oldest first so the numbers run in the order of the dates.
  const picks = served.filter((_, i) => i % 3 === 1).slice(0, 9);
  const buyers: Record<number, Buyer> = {
    2: { name: 'Mehta Traders', mobile: '9825012345', gstin: '24AAAPM1234C1Z7' },
    4: { name: 'Kothari Foods Private Limited', gstin: '27AABCK5678Q1Z2' },
  };
  picks.forEach((order, i) => {
    const issuedAt = Date.parse(order.closedAt ?? order.createdAt);
    const fy = fiscalYearOf(issuedAt, settings.timezone);
    const seq = (store.counters[fy] ?? 0) + 1;
    store.counters[fy] = seq;
    const invoice = buildInvoice(order, settings, buyers[i], issuedAt, seq, fy);
    if (i === 6) Object.assign(invoice, { status: 'cancelled', cancelledAt: new Date(issuedAt + 2 * 3_600_000).toISOString(), cancelReason: 'Order was refunded at the counter' });
    store.invoices.push(invoice);
  });
  return store;
}

function persist(store: Store, notify: boolean) {
  memory = store;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* blocked or full storage: the memory copy carries this page view */
  }
  if (notify) window.dispatchEvent(new Event(EVENT));
}

function read(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (Array.isArray(parsed.invoices) && parsed.counters && typeof parsed.counters === 'object') {
        memory = parsed;
        return parsed;
      }
    }
  } catch {
    /* fall through */
  }
  if (memory) return memory;
  const fresh = seedStore();
  persist(fresh, false);
  return fresh;
}

/** Fires when an invoice is issued or cancelled in this tab or in another tab of the same browser. */
export function subscribeInvoices(onChange: () => void): () => void {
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

// ── The contract ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Newest first, ties broken by id: the same order as `order by issued_at desc, id desc`. */
const newestFirst = (a: Invoice, b: Invoice) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);

/** An invoice number, an order number, or a buyer's name or GSTIN, matched as text anywhere in it (the database's `ilike`). */
function matchesQuery(invoice: Invoice, raw: string | undefined): boolean {
  const q = raw?.trim();
  if (!q) return true;
  const needle = q.toLowerCase();
  const orderNumber = /^#?\d{1,9}$/.test(q) ? Number(q.replace(/^#/, '')) : null;
  return (
    invoice.number.toLowerCase().includes(needle) ||
    (orderNumber !== null && Number(invoice.orderNumber) === orderNumber) ||
    (invoice.buyer.name?.toLowerCase().includes(needle) ?? false) ||
    (invoice.buyer.gstin?.toLowerCase().includes(needle) ?? false)
  );
}

function searchInvoices(filters: InvoiceFilters): InvoicePage {
  const limit = Math.min(Math.max(Math.trunc(filters.limit ?? DEFAULT_LIMIT), 1), MAX_LIMIT);
  const from = filters.from ? Date.parse(filters.from) : null;
  const to = filters.to ? Date.parse(filters.to) : null;

  const matched = read()
    .invoices.filter((i) => {
      const at = Date.parse(i.issuedAt);
      return (!filters.status || i.status === filters.status) && (from === null || at >= from) && (to === null || at < to) && matchesQuery(i, filters.query);
    })
    .sort(newestFirst);

  const cursor = filters.before;
  const after = cursor
    ? matched.filter((i) => {
        const at = Date.parse(i.issuedAt);
        const cursorAt = Date.parse(cursor.issuedAt);
        return at < cursorAt || (at === cursorAt && i.id < cursor.id);
      })
    : matched;

  // The totals count issued invoices only: a cancelled one keeps its number but drops out of them.
  const counted = matched.filter((i) => i.status === 'issued');
  const sum = (pick: (i: Invoice) => number) => toRupees(counted.reduce((acc, i) => acc + toPaise(pick(i)), 0));
  return {
    invoices: after.slice(0, limit),
    hasMore: after.length > limit,
    summary: {
      count: counted.length,
      taxableValue: sum((i) => i.totals.taxableValue),
      tax: sum((i) => i.totals.cgst + i.totals.sgst + i.totals.igst),
      total: sum((i) => i.totals.total),
    },
  };
}

function findOrder(orderId: string): Order | null {
  const stored = readDb().orders.find((s) => s.order.id === orderId);
  return stored ? orderNow(stored) : null;
}

export const adminInvoices: Pick<AdminService, 'invoices'> = {
  invoices: {
    async search(_restaurant, filters) {
      return searchInvoices(filters);
    },

    async issue(_restaurant, orderId, buyer) {
      const store = read();
      const existing = store.invoices.find((i) => i.orderId === orderId);
      if (existing) return existing;

      const order = findOrder(orderId);
      if (!order) fail('not-found');
      if (order.status !== 'completed') fail('order-not-completed');

      const settings = readDb().settings;
      if (!settings.legalName || !settings.gstin || !settings.addressLine || !settings.state) fail('business-details-missing');

      const now = Date.now();
      const fy = fiscalYearOf(now, settings.timezone);
      const seq = (store.counters[fy] ?? 0) + 1;
      const invoice = buildInvoice(order, settings, buyer, now, seq, fy);
      store.counters[fy] = seq;
      store.invoices.push(invoice);
      persist(store, true);
      return invoice;
    },

    async forOrder(_restaurant, orderId) {
      const existing = read().invoices.find((i) => i.orderId === orderId);
      if (existing) return existing;
      if (!findOrder(orderId)) fail('not-found');
      return null;
    },

    async cancel(_restaurant, invoiceId, reason) {
      const store = read();
      const invoice = store.invoices.find((i) => i.id === invoiceId);
      if (!invoice) fail('not-found');
      if (!reason?.trim()) fail('reason-required');
      // Cancelling twice changes nothing: the first reason and time stand.
      if (invoice.status === 'issued') {
        Object.assign(invoice, { status: 'cancelled', cancelledAt: new Date().toISOString(), cancelReason: reason.trim().slice(0, 300) });
        persist(store, true);
      }
      return invoice;
    },
  },
};
