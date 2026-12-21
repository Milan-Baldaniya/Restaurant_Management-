// The live restaurants' guest side. Every call is a database function that validates its own input and prices orders on the
// server (supabase/migrations/…_guest_rpc.sql); there is no direct table access and no customer header. The kitchen and the back
// office have their own adapters (kitchen.ts, admin.ts).
import { getGuestKey } from '@/lib/guest-session';
import { toRestaurantFromRow, type RestaurantRow } from './restaurant';
import type {
  EntryResult, GuestReviewService, KnownOrder, MenuCategory, MenuService, Offer, Order, OrdersService, PlaceOrderResult, RestaurantInfo, Services, SubmitReviewResult,
  WaiterResult, WaiterService,
} from '../types';
import { parseTableParam } from '@/lib/table-param';
import { liveAdmin } from './admin';
import { keepWhatTheGuestSaw, toGuestMenu, toGuestOffers, toOrder, toPlaceOrderLines, toPlaceOrderPromo } from './guest-mappers';
import { liveKitchen } from './kitchen';
import { callRpc } from './rpc';

export { toRestaurantFromRow as toRestaurant, type RestaurantRow };

const menu: MenuService = {
  async resolveEntry(slug, tableParam, token): Promise<EntryResult> {
    const parsed = parseTableParam(tableParam);
    // A link that names no real table ("?table=abc") still needs the restaurant, to say whose menu it was meant to open.
    if (parsed === 'invalid') {
      const base = await callRpc<EntryResult>('guest_entry', { p_slug: slug, p_table: null, p_token: null });
      return base.status === 'ok' ? { status: 'invalid-table', restaurant: base.restaurant } : base;
    }
    return callRpc<EntryResult>('guest_entry', { p_slug: slug, p_table: parsed === 'none' ? null : parsed, p_token: token || null });
  },

  // Every dish arrives with its options (a stored `default` becomes `isDefault`) and its badges; see guest-mappers.ts.
  getMenu: async (restaurantId): Promise<MenuCategory[]> => toGuestMenu(await callRpc<unknown>('guest_menu', { p_restaurant: restaurantId })),
  // Only the offers that are live now (switched on, inside their window, not used up), each with its kind, buy and get counts, scope, `autoApply` and creation time.
  getOffers: async (restaurantId): Promise<Offer[]> => toGuestOffers(await callRpc<unknown>('guest_offers', { p_restaurant: restaurantId })),
};

// ── Orders ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Orders move slowly (minutes), so a guest's screen asks every few seconds while something is open and rarely once all are done. */
const POLL_ACTIVE_MS = 5000;
const POLL_IDLE_MS = 20000;
const isOpen = (o: Order) => o.status !== 'completed' && o.status !== 'cancelled';

async function fetchOrders(restaurant: RestaurantInfo, known: KnownOrder[]): Promise<Order[]> {
  if (known.length === 0) return [];
  const rows = await callRpc<Order[]>('guest_orders', { p_restaurant: restaurant.id, p_guest_key: getGuestKey(), p_ids: known.map((k) => k.id) });
  return rows.map(toOrder);
}

const orders: OrdersService = {
  async placeOrder(input): Promise<PlaceOrderResult> {
    if (input.lines.length === 0) return { ok: false, reason: 'empty' };
    try {
      const result = await callRpc<{ ok: true; order: Order } | { ok: false; reason: 'empty' | 'unavailable' | 'rejected' }>('place_order', {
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

const waiter: WaiterService = {
  async call(restaurant, table): Promise<WaiterResult> {
    try {
      return await callRpc<WaiterResult>('call_waiter', { p_restaurant: restaurant.id, p_table: table.number });
    } catch {
      return { ok: false, reason: 'network' };
    }
  },
};

// ── Reviews ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// The database checks the table (so only a guest who scanned a real table can rate), the length limits and the one-review-per-device rule.
const reviews: GuestReviewService = {
  async submit(restaurant, input): Promise<SubmitReviewResult> {
    try {
      const result = await callRpc<{ ok: true; id: string } | { ok: false; reason: 'invalid' | 'unavailable' | 'throttled' }>('guest_submit_review', {
        p_restaurant: restaurant.id,
        p_table: input.table.number,
        p_guest_key: getGuestKey(),
        p_rating: input.rating,
        p_comment: input.comment.trim() || null,
        p_name: input.name.trim() || null,
        p_order: input.orderId ?? null,
      });
      return result.ok ? { ok: true, id: result.id } : { ok: false, reason: result.reason };
    } catch {
      return { ok: false, reason: 'network' };
    }
  },

  async markOpenedGoogle(_restaurant, reviewId) {
    try {
      await callRpc('guest_review_opened_google', { p_review: reviewId, p_guest_key: getGuestKey() });
    } catch {
      /* the guest is already on Google; a missed tap record is not worth interrupting them */
    }
  },

  async markPostedGoogle(_restaurant, reviewId) {
    try {
      await callRpc('guest_review_posted_google', { p_review: reviewId, p_guest_key: getGuestKey() });
    } catch {
      /* the answer is a courtesy to the owner; losing it is not worth an error */
    }
  },
};

export const supabaseServices: Services = {
  menu,
  orders,
  waiter,
  reviews,
  kitchen: liveKitchen,
  admin: liveAdmin,
  capabilities: { specialInstructions: true, promoCodes: true, waiterCalls: true, anonymousOrders: true },
};
