import type { EntryResult, MenuService, Services } from '../types';
import { DEMO_MENU_SLUG, DEMO_SLUG, demoTable, isDemoSlug } from './demo-data';
import { readDb } from './db';
import { mockAdmin } from './admin';
import { mockKitchen } from './kitchen';
import { mockOrders, mockWaiter } from './orders';
import { getDemoRestaurant } from './restaurant';

/** `?table=` is a table number, the word "parcel", or absent. Anything else is not a table. */
export function parseTableParam(param: string | null): number | 'none' | 'invalid' {
  if (param === null || param === '') return 'none';
  if (param.toLowerCase() === 'parcel') return 0;
  return /^\d{1,3}$/.test(param) ? Number(param) : 'invalid';
}

const menu: MenuService = {
  async resolveEntry(slug, tableParam, token): Promise<EntryResult> {
    if (!isDemoSlug(slug)) return { status: 'not-found' };
    const restaurant = getDemoRestaurant(slug);
    const parsed = parseTableParam(tableParam);
    if (parsed === 'none') return { status: 'ok', restaurant, table: null };
    const db = readDb();
    // A table is valid when it exists and its admin has not switched it off. A printed code whose secret was rotated is refused
    // (the link carries it as `&t=`), and so is a link with no secret when the restaurant requires one.
    const known = parsed === 'invalid' ? undefined : db.tables.find((t) => t.number === parsed);
    if (!known || !known.isActive) return { status: 'invalid-table', restaurant };
    if (token ? token !== known.qrToken : db.settings.requireTableToken) return { status: 'invalid-table', restaurant };
    return { status: 'ok', restaurant, table: demoTable(known.number) };
  },
  // Only available dishes' offers that are switched on are shown to a guest; the back office sees all of them.
  async getMenu() {
    return readDb().menu;
  },
  async getOffers() {
    const now = Date.now();
    return readDb().offers.filter(
      (o) =>
        o.isActive !== false &&
        (!o.startsAt || Date.parse(o.startsAt) <= now) &&
        (!o.endsAt || Date.parse(o.endsAt) > now) &&
        (o.maxRedemptions == null || (o.redeemedCount ?? 0) < o.maxRedemptions),
    );
  },
};

export const mockServices: Services = {
  menu,
  orders: mockOrders,
  waiter: mockWaiter,
  kitchen: mockKitchen,
  admin: mockAdmin,
  capabilities: { specialInstructions: true, promoCodes: true, waiterCalls: true, anonymousOrders: true },
};
export { DEMO_MENU_SLUG, DEMO_SLUG, isDemoSlug };
