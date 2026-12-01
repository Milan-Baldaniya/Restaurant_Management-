// What the guest portal remembers for one visit (sessionStorage, so it ends with the tab), scoped per restaurant.
//
// A guest is recognised by a long random key their device makes once (`getGuestKey`), not by a name or a mobile number: the
// server hands back only the orders placed with that key. Name and mobile are optional extras the kitchen may use.
import type { KnownOrder, RestaurantInfo, TableRef } from '@/lib/services/types';

const GUEST_KEY_STORAGE = 'rm:v1:guest-key';
let memoryKey: string | null = null;

function randomKey(): string {
  const bytes = window.crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * This device's private key (48 hex characters). It lives in localStorage so "my orders" survives closing the tab; if storage is
 * blocked it lasts for the page's lifetime. Whoever holds it can read the orders placed with it, so it never leaves the device
 * except as the argument of the order functions.
 */
export function getGuestKey(): string {
  try {
    let key = window.localStorage.getItem(GUEST_KEY_STORAGE);
    if (!key || key.length < 32) {
      key = randomKey();
      window.localStorage.setItem(GUEST_KEY_STORAGE, key);
    }
    return key;
  } catch {
    memoryKey ??= randomKey();
    return memoryKey;
  }
}


export interface GuestEntry {
  restaurant: RestaurantInfo;
  /** `null` means the guest arrived without a table: takeaway (parcel). */
  table: TableRef | null;
}

export interface GuestDetails {
  name: string;
  /** Digits only, last 10. */
  mobile: string;
}

const entryKey = (slug: string) => `rm:v1:entry:${slug}`;

function read(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    /* blocked storage: the visit still works, it just cannot be resumed */
  }
}

export function saveEntry(entry: GuestEntry) {
  write(entryKey(entry.restaurant.slug), JSON.stringify(entry));
}

export function readEntry(slug: string): GuestEntry | null {
  const raw = read(entryKey(slug));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GuestEntry;
  } catch {
    return null;
  }
}

/** The same value written the same way whatever order its keys came in, so two copies of a restaurant can be compared as text. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/**
 * The remembered restaurant is only a copy taken when the guest scanned the code. When the server says something different now (the owner
 * changed the colour, name, logo, languages or plan since), this stores the new copy and returns the updated entry; the table stays as
 * it was. Returns null when nothing remembered or nothing changed, so the caller has nothing to redraw.
 */
export function refreshEntryRestaurant(slug: string, restaurant: RestaurantInfo): GuestEntry | null {
  const known = readEntry(slug);
  if (!known || stable(known.restaurant) === stable(restaurant)) return null;
  const next: GuestEntry = { ...known, restaurant };
  saveEntry(next);
  return next;
}

export function readGuest(): GuestDetails | null {
  const mobile = read('customer_mobile');
  if (!mobile) return null;
  return { name: read('customer_name') ?? '', mobile };
}

export function saveGuest(details: GuestDetails) {
  write('customer_name', details.name);
  write('customer_mobile', details.mobile);
}

/** Digits only, last 10, so "+91 98765-43210" and "098765 43210" both become 9876543210. */
export function normaliseMobile(input: string): string {
  return input.replace(/\D/g, '').slice(-10);
}

export const isValidMobile = (input: string) => input.replace(/\D/g, '').length >= 10;

/** 9876543210 -> "98765 43210": easier to check by eye, and still Western digits. */
export function formatMobile(digits: string): string {
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

// ── Orders this device placed ─────────────────────────────────────────────────────────────────────────────────────────

const ordersKey = (slug: string) => `rm:v1:orders:${slug}`;

export function readOrders(slug: string): KnownOrder[] {
  try {
    return JSON.parse(read(ordersKey(slug)) ?? '[]') as KnownOrder[];
  } catch {
    return [];
  }
}

export function rememberOrder(slug: string, order: KnownOrder) {
  const rest = readOrders(slug).filter((o) => o.id !== order.id);
  write(ordersKey(slug), JSON.stringify([order, ...rest]));
}

// ── Call-waiter cooldown ──────────────────────────────────────────────────────────────────────────────────────────────

const waiterKey = (slug: string, table: number) => `rm:v1:waiter:${slug}:${table}`;

/** When the guest may call the waiter again, as a timestamp; 0 when they may now. Survives a refresh. */
export function readWaiterUntil(slug: string, table: number): number {
  return Number(read(waiterKey(slug, table)) ?? 0) || 0;
}

export function writeWaiterUntil(slug: string, table: number, until: number) {
  write(waiterKey(slug, table), String(until));
}
