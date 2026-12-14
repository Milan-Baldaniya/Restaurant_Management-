// The guest menu's services: ONLY menu, orders and waiter (the guest part of `Services`), so the guest bundle does not carry the kitchen and back-office adapters
// (admin.ts, kitchen.ts) or @supabase/supabase-js (about 70 KB gzip). Demo restaurants delegate to the lazy demo facade (never ./mock); live restaurants call the same
// anonymous database functions as supabase/index.ts, over plain fetch (guest-rpc.ts). The method bodies below are copies of supabase/index.ts with callRpc replaced by
// guestRpc; keep the two in step. Nothing here may import @/lib/supabase/client, admin.ts or kitchen.ts (tests/unit/guest-services-closure.test.mjs).
import { getGuestKey } from '@/lib/guest-session';
import { isDemoSlug } from '@/lib/demo/slugs';
import { parseTableParam } from '@/lib/table-param';
import { demoServices } from './demo-facade';
import { guestRpc } from './guest-rpc';
import { keepWhatTheGuestSaw, toGuestMenu, toGuestOffers, toOrder, toPlaceOrderLines, toPlaceOrderPromo } from './supabase/guest-mappers';
import type {
  EntryResult, KnownOrder, MenuCategory, MenuService, Offer, Order, OrdersService, PlaceOrderResult, RestaurantInfo, Services, WaiterResult, WaiterService,
} from './types';

export type GuestServices = Pick<Services, 'menu' | 'orders' | 'waiter'>;

const liveMenu: MenuService = {
  async resolveEntry(slug, tableParam, token): Promise<EntryResult> {
    const parsed = parseTableParam(tableParam);
    // A link that names no real table ("?table=abc") still needs the restaurant, to say whose menu it was meant to open.
    if (parsed === 'invalid') {
      const base = await guestRpc<EntryResult>('guest_entry', { p_slug: slug, p_table: null, p_token: null });
      return base.status === 'ok' ? { status: 'invalid-table', restaurant: base.restaurant } : base;
    }
    return guestRpc<EntryResult>('guest_entry', { p_slug: slug, p_table: parsed === 'none' ? null : parsed, p_token: token || null });
  },

  // Every dish arrives with its options (a stored `default` becomes `isDefault`) and its badges; see guest-mappers.ts.
  getMenu: async (restaurantId): Promise<MenuCategory[]> => toGuestMenu(await guestRpc<unknown>('guest_menu', { p_restaurant: restaurantId })),
  // Only the offers that are live now (switched on, inside their window, not used up), each with its kind, buy and get counts, scope, `autoApply` and creation time.
  getOffers: async (restaurantId): Promise<Offer[]> => toGuestOffers(await guestRpc<unknown>('guest_offers', { p_restaurant: restaurantId })),
};

// ── Orders ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Orders move slowly (minutes), so a guest's screen asks every few seconds while something is open and rarely once all are done. */
const POLL_ACTIVE_MS = 5000;
const POLL_IDLE_MS = 20000;
const isOpen = (o: Order) => o.status !== 'completed' && o.status !== 'cancelled';

async function fetchOrders(restaurant: RestaurantInfo, known: KnownOrder[]): Promise<Order[]> {
  if (known.length === 0) return [];
  const rows = await guestRpc<Order[]>('guest_orders', { p_restaurant: restaurant.id, p_guest_key: getGuestKey(), p_ids: known.map((k) => k.id) });
  return rows.map(toOrder);
}

const liveOrders: OrdersService = {
  async placeOrder(input): Promise<PlaceOrderResult> {
    if (input.lines.length === 0) return { ok: false, reason: 'empty' };
    try {
      const result = await guestRpc<{ ok: true; order: Order } | { ok: false; reason: 'empty' | 'unavailable' | 'rejected' }>('place_order', {
        p_restaurant: input.restaurant.id,
        p_table: input.table?.number ?? null,
        // Only the DISH id (not the cart's line key), the count and the chosen choice ids are sent. The server looks every price up itself and ignores anything else.
        p_lines: toPlaceOrderLines(input.lines),
        p_instructions: input.instructions,
        // The code the guest TYPED, or null. The automatic offers are chosen by the server; the cart never sends one, and a typed code that is not applicable refuses the order.
        p_promo: toPlaceOrderPromo(input.offer),
        p_payment: input.paymentMethod,
        p_guest_name: input.guest?.name ?? null,
        p_guest_mobile: input.guest?.mobile ?? null,
        p_idempotency: input.idempotencyKey,
        p_guest_key: getGuestKey(),
      });
      if (!result.ok) return { ok: false, reason: result.reason };
      // The server's order is the truth (its totals, its number, its line prices); keep only the images and dietary markers the guest saw if it has none.
      return { ok: true, order: keepWhatTheGuestSaw(result.order, input.lines) };
    } catch {
      return { ok: false, reason: 'network' };
    }
  },

  async getOrder(restaurant, known) {
    const [found] = await fetchOrders(restaurant, [known]);
    return found ?? null;
  },

  listOrders: fetchOrders,

  // One timer per subscription, owned here so pages never run their own. It slows down when nothing is open and sleeps while the
  // tab is hidden. (Guests are anonymous, so Realtime, which needs a signed-in role, is for the kitchen only.)
  watchOrders(restaurant, known, onChange) {
    let stopped = false;
    let timer: number | undefined;
    let delay = POLL_ACTIVE_MS;

    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === 'hidden') return schedule();
      try {
        const next = await fetchOrders(restaurant, known);
        if (stopped) return;
        delay = next.some(isOpen) ? POLL_ACTIVE_MS : POLL_IDLE_MS;
        onChange(next);
      } catch {
        /* a failed poll is retried on the next tick */
      }
      schedule();
    };
    const schedule = () => {
      if (!stopped) timer = window.setTimeout(tick, delay);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        window.clearTimeout(timer);
        void tick();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    void tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },
};

const liveWaiter: WaiterService = {
  async call(restaurant, table): Promise<WaiterResult> {
    try {
      return await guestRpc<WaiterResult>('call_waiter', { p_restaurant: restaurant.id, p_table: table.number });
    } catch {
      return { ok: false, reason: 'network' };
    }
  },
};

const LIVE_GUEST: GuestServices = { menu: liveMenu, orders: liveOrders, waiter: liveWaiter };
const LIVE_CAPABILITIES: Services['capabilities'] = { specialInstructions: true, promoCodes: true, waiterCalls: true, anonymousOrders: true };

/** The guest services of a restaurant: the lazy in-memory demo for the demo slugs, the live database functions for every other. Synchronous and stable. */
export function getGuestServices(slug: string): GuestServices {
  return isDemoSlug(slug) ? demoServices : LIVE_GUEST;
}

/** What the restaurant's backend can do (the same constants as the capabilities of the live and demo adapters). */
export const guestCapabilities = (slug: string): Services['capabilities'] => (isDemoSlug(slug) ? demoServices.capabilities : LIVE_CAPABILITIES);

/** Same answer as guestDetailsRequired in ./index.ts, without importing the live adapters. */
export const guestDetailsRequired = (slug: string): boolean => !guestCapabilities(slug).anonymousOrders;
