import type { EntryResult, MenuService, Services } from '../types';
import { DEMO_MENU_SLUG, DEMO_SLUG, demoTable, isDemoSlug } from './demo-data';
import { readDb } from './db';
import { mockAdmin } from './admin';
import { guestMenu } from './guest-menu';
import { mockKitchen } from './kitchen';
import { guestOffers } from './offers';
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
  // What `guest_menu` sends: dishes kept off the menu are left out and every linked part of a combo is resolved against the demo's own dishes (guest-menu.ts).
  async getMenu() {
    return guestMenu(readDb().menu);
  },
  // What `guest_offers` sends: only offers that are switched on, inside their window and not used up (the back office sees all of them), each with its kind,
  // buy and get counts, scope, `autoApply` and creation time, and none of the owner-only fields.
  async getOffers() {
    return guestOffers(readDb().offers);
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
