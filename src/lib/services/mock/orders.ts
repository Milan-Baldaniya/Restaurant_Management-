// Demo orders and waiter calls, stored in the shared demo database (see db.ts). Until the kitchen acts on an order the demo
// walks it along on a timer by its age, so a guest can watch it move without a kitchen on the other end; once a kitchen
// (the /kitchen screen, possibly in another tab) has touched it, its status is whatever the kitchen set.
import { isLinked, optionsWithLinks, qtyOf } from '@/lib/menu/links';
import { lineKey } from '@/lib/menu/options';
import type { BasketLine } from '@/lib/ordering/offers';
import { resolveOptions } from '@/lib/ordering/price-basket';
import type { KnownOrder, MenuCategory, Order, OrderLine, OrderStatus, OrderTotals, OrdersService, PlaceOrderInput, PlaceOrderResult, WaiterService } from '../types';
import { DEMO_SLUG, demoTable } from './demo-data';
import { SEED_LAST_NUMBER, readDb, subscribeDb, updateDb, type StoredOrder } from './db';
import { appliedOffer, countRedemption, priceWithOffers } from './offers';

/** Seconds since the order was placed at which an unattended order moves on. It then stays "ready". */
const STAGES: [number, OrderStatus][] = [
  [5, 'pending'],
  [12, 'accepted'],
  [40, 'preparing'],
];
const WAITER_COOLDOWN_MS = 45_000;
/** The live function's limits (`place_order`): at most 60 lines, at most 32 chosen options on one of them, 1 to 99 of the same dish and choices. */
const MAX_LINES = 60;
const MAX_CHOICES_PER_LINE = 32;
const MAX_QUANTITY = 99;

export type PricedLines = { ok: true; lines: OrderLine[] } | { ok: false; reason: 'unavailable' | 'rejected' };

/**
 * Prices a cart from the demo menu the way the live function `place_order` does (docs/menu/offer-rules-spec.md, Part 1), and never trusts what the
 * cart says about names, prices or choices: only the dish id, the chosen choice ids and the quantity are read.
 *  - The same dish with the same chosen set is ONE line (quantities add); the same dish with another set is another line. Lines keep the order in which
 *    they first appeared.
 *  - A dish that is not on the menu, is sold out, or is kept off the menu (`isListed === false`: it can be a combo part, never ordered on its own): `unavailable`.
 *    A quantity (of the merged line) outside 1 to 99, or not a whole number: `rejected`.
 *  - Then `resolveOptions`, on the options with their combo links RESOLVED against the menu's own dishes (`optionsWithLinks`, the twin of the SQL
 *    `app.options_with_links`): an unknown choice or too many in a group is `rejected` (tampering); a sold-out choice, a linked dish that is sold out or gone, or an
 *    empty required group is `unavailable` (a cart the owner's edit has made stale). The first line that fails decides.
 * Each result line has `itemId = lineKey` (what the kitchen's checklist is keyed by), the dish's own name, dietary marker and photo, the unit price including
 * the options, and the snapshot of the chosen options. A chosen linked choice is snapshotted with the names the dish has NOW in every language (not the cached
 * ones) and with `itemId` and `qty`, as the live function writes it; an order placed before the dish is renamed keeps the old name.
 */
export function priceLines(menu: readonly MenuCategory[], lines: readonly OrderLine[]): PricedLines {
  if (lines.length > MAX_LINES) return { ok: false, reason: 'rejected' };
  const dishes = new Map(menu.flatMap((category) => category.items).map((dish) => [dish.id, dish] as const));

  const merged = new Map<string, { dishId: string; choiceIds: string[]; quantity: number }>();
  for (const line of lines) {
    const choiceIds = [...new Set((line.options ?? []).map((option) => option.choiceId))].sort();
    if (!Number.isInteger(line.quantity) || choiceIds.length > MAX_CHOICES_PER_LINE) return { ok: false, reason: 'rejected' };
    const dishId = line.menuItemId ?? line.itemId;
    const key = JSON.stringify([dishId, choiceIds]);
    const seen = merged.get(key);
    if (seen) seen.quantity += line.quantity;
    else merged.set(key, { dishId, choiceIds, quantity: line.quantity });
  }

  const priced: OrderLine[] = [];
  for (const { dishId, choiceIds, quantity } of merged.values()) {
    const dish = dishes.get(dishId);
    if (!dish || !dish.isAvailable || dish.isListed === false) return { ok: false, reason: 'unavailable' };
    if (quantity < 1 || quantity > MAX_QUANTITY) return { ok: false, reason: 'rejected' };
    const options = optionsWithLinks(dish.options ?? [], (id) => dishes.get(id));
    const resolved = resolveOptions({ ...dish, options }, choiceIds);
    if (!resolved.ok) return resolved;
    const parts = new Map(options.flatMap((group) => group.choices).filter(isLinked).map((choice) => [choice.id, choice] as const));
    priced.push({
      itemId: lineKey(dish.id, resolved.options.map((option) => option.choiceId)),
      menuItemId: dish.id,
      name: dish.name,
      price: resolved.unit,
      quantity,
      dietary: dish.dietary,
      imageUrl: dish.imageUrl,
      options: resolved.options.map((option) => {
        const part = parts.get(option.choiceId);
        return part ? { ...option, choiceName: { ...part.name }, itemId: part.itemId as string, qty: qtyOf(part) } : option;
      }),
    });
  }
  return { ok: true, lines: priced };
}

/** The priced lines as the offer rules read them: the same lines plus the category of each dish (a category offer counts by it; it is not stored on the order). */
export function basketOf(menu: readonly MenuCategory[], lines: readonly OrderLine[]): BasketLine[] {
  const category = new Map(menu.flatMap((c) => c.items).map((dish) => [dish.id, dish.categoryId] as const));
  return lines.map((line) => ({ itemId: line.itemId, menuItemId: line.menuItemId, categoryId: category.get(line.menuItemId ?? line.itemId), price: line.price, quantity: line.quantity }));
}

export function orderNow(stored: StoredOrder, now = Date.now()): Order {
  if (stored.kitchenManaged) return stored.order;
  const age = (now - new Date(stored.order.createdAt).getTime()) / 1000;
  const status = STAGES.find(([until]) => age < until)?.[1] ?? 'ready';
  return status === stored.order.status ? stored.order : { ...stored.order, status };
}

export const mockOrders: OrdersService = {
  async placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    if (input.lines.length === 0) return { ok: false, reason: 'empty' };
    const dbSnapshot = readDb();
    const replay = dbSnapshot.orders.find((s) => s.key === input.idempotencyKey);
    if (replay) return { ok: true, order: orderNow(replay) };
    if (input.table !== null) {
      const tableRow = dbSnapshot.tables.find((t) => t.number === input.table!.number);
      if (!tableRow || !tableRow.isActive) return { ok: false, reason: 'rejected' };
    }

    // Re-priced from the menu: what the cart showed is never what is charged.
    const priced = priceLines(dbSnapshot.menu, input.lines);
    if (!priced.ok) return { ok: false, reason: priced.reason };
    const lines = priced.lines;

    // The offer is chosen here, as `place_order` chooses it (docs/menu/offer-rules-spec.md, Part 2): the automatic offers that are live plus the code the guest
    // typed, which is looked up in the STORED offers (the copy the cart carries is never trusted). One offer applies, the largest discount; a typed code that is
    // not applicable refuses the whole order; one that merely loses to a better automatic offer is not used. The totals are the cart's own `priceBasket`.
    const outcome = priceWithOffers(dbSnapshot.offers, basketOf(dbSnapshot.menu, lines), input.restaurant.taxRateBps, input.offer?.code);
    if (!outcome.ok) return { ok: false, reason: 'rejected' };
    const { pricing, winner } = outcome;
    const totals: OrderTotals = { subtotal: pricing.subtotal, discount: pricing.discount, tax: pricing.tax, total: pricing.total, taxRateBps: pricing.taxRateBps };
    let placed!: Order;
    updateDb((db) => {
      const highest = db.orders.reduce((max, s) => Math.max(max, Number(s.order.number) || 0), SEED_LAST_NUMBER);
      placed = {
        id: `demo-order-${highest + 1}-${Date.now().toString(36)}`,
        number: String(highest + 1),
        status: 'pending',
        createdAt: new Date().toISOString(),
        table: input.table,
        lines,
        totals,
        paymentMethod: input.paymentMethod,
        instructions: input.instructions.trim(),
        // The winner's code even when it applied by itself, as the live order keeps it; `offer` says whether the guest typed it.
        promoCode: winner ? winner.code : null,
        offer: winner ? appliedOffer(winner, pricing.auto) : null,
        acceptedAt: null,
        closedAt: null,
        onHold: false,
        prepChecked: [],
      };
      db.orders.push({ order: placed, key: input.idempotencyKey, kitchenManaged: false });
      // Only the winner is counted as redeemed, in the same write as the order.
      if (winner) db.offers = countRedemption(db.offers, winner.code);
    });
    return { ok: true, order: placed };
  },

  async getOrder(_restaurant, known) {
    const found = readDb().orders.find((s) => s.order.id === known.id);
    return found ? orderNow(found) : null;
  },

  async listOrders(_restaurant, known) {
    const wanted = new Set(known.map((k) => k.id));
    return readDb()
      .orders.filter((s) => wanted.has(s.order.id))
      .map((s) => orderNow(s))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  watchOrders(restaurant, known, onChange) {
    const tick = () => void mockOrders.listOrders(restaurant, known).then(onChange);
    tick();
    // The timer also advances unattended orders; the subscription catches kitchen changes made in another tab at once.
    const id = window.setInterval(tick, 1500);
    const off = subscribeDb(tick);
    return () => {
      window.clearInterval(id);
      off();
    };
  },
};

export const mockWaiter: WaiterService = {
  async call(_restaurant, table) {
    // The same table cannot be called twice within the cooldown, whatever the screen says.
    const db = readDb();
    const tableRow = db.tables.find((t) => t.number === table.number);
    if (!tableRow || !tableRow.isActive) return { ok: false, reason: 'network' };
    const last = db.waiterCalls.filter((c) => c.tableNumber === table.number).pop();
    if (last && Date.now() - new Date(last.createdAt).getTime() < WAITER_COOLDOWN_MS) return { ok: false, reason: 'throttled' };
    updateDb((d) => {
      d.waiterCalls.push({ id: `call-${Date.now().toString(36)}`, tableNumber: table.number, createdAt: new Date().toISOString(), acknowledgedAt: null });
    });
    return { ok: true };
  },
};

export { DEMO_SLUG, demoTable };
export type { KnownOrder };
