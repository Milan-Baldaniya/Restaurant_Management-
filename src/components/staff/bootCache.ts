// The stale-while-revalidate copy of what a staff screen needs to start (speed program S4, flag STAFF_BOOT_CACHE): the person's restaurants,
// each with its public facts (RestaurantInfo, time zone) and its modules, and the person's role in each. It is what the single boot query
// returns, kept in this browser so the next start can draw the shell at once while the query asks again.
//
// It holds NO secret: no token, no password, no customer data, only what the back office already shows in its top bar and sidebar. It lives
// at `rm:v1:staff-boot:<userId>` for seven days, is replaced by every successful boot query, is dropped when the query finds the person
// belongs to no restaurant, and is removed on sign-out (every user's copy, so a shared device keeps nothing). The demo accounts never use it.
import type { ModuleConfig, RestaurantInfo, StaffRole } from '@/lib/services/types';

const PREFIX = 'rm:v1:staff-boot:';
export const BOOT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const VERSION = 1;

/** One restaurant the person works for, as the boot query returns it. */
export interface BootRestaurant {
  restaurantId: string;
  slug: string;
  name: string;
  role: StaffRole;
  restaurant: RestaurantInfo;
  timezone: string;
  /** In sidebar order. */
  modules: ModuleConfig[];
}

interface Stored {
  v: number;
  savedAt: number;
  rows: BootRestaurant[];
}

export interface BootCopy {
  rows: BootRestaurant[];
  savedAt: number;
}

const ROLES: readonly string[] = ['owner', 'manager', 'kitchen', 'waiter'];

function shapeOk(rows: unknown): rows is BootRestaurant[] {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.every(
      (r) =>
        r &&
        typeof r.restaurantId === 'string' &&
        typeof r.slug === 'string' &&
        typeof r.name === 'string' &&
        ROLES.includes(r.role) &&
        r.restaurant &&
        typeof r.restaurant.id === 'string' &&
        typeof r.restaurant.slug === 'string' &&
        typeof r.timezone === 'string' &&
        Array.isArray(r.modules),
    )
  );
}

/** The saved copy for this person, or null (none, too old, from another version, or corrupt). A bad copy is removed. */
export function readBootCopy(userId: string, now: number = Date.now()): BootCopy | null {
  try {
    const raw = window.localStorage.getItem(PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (parsed?.v !== VERSION || typeof parsed.savedAt !== 'number' || now - parsed.savedAt > BOOT_TTL_MS || parsed.savedAt > now + 60_000 || !shapeOk(parsed.rows)) {
      window.localStorage.removeItem(PREFIX + userId);
      return null;
    }
    return { rows: parsed.rows, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

export function writeBootCopy(userId: string, rows: BootRestaurant[], now: number = Date.now()): void {
  try {
    const stored: Stored = { v: VERSION, savedAt: now, rows };
    window.localStorage.setItem(PREFIX + userId, JSON.stringify(stored));
  } catch {
    /* blocked or full storage: the next start simply has no copy */
  }
}

/** Removes this person's copy, or every person's when no id is given (sign-out). */
export function clearBootCopy(userId?: string): void {
  try {
    if (userId) return window.localStorage.removeItem(PREFIX + userId);
    for (const key of Object.keys(window.localStorage)) if (key.startsWith(PREFIX)) window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}
