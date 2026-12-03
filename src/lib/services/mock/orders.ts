// Demo orders and waiter calls, stored in the shared demo database (see db.ts). Until the kitchen acts on an order the demo
// walks it along on a timer by its age, so a guest can watch it move without a kitchen on the other end; once a kitchen
// (the /kitchen screen, possibly in another tab) has touched it, its status is whatever the kitchen set.
import { computeTotals } from '@/lib/pricing';
import type { KnownOrder, Order, OrderStatus, OrdersService, PlaceOrderInput, PlaceOrderResult, WaiterService } from '../types';
import { DEMO_SLUG, demoTable } from './demo-data';
import { SEED_LAST_NUMBER, readDb, subscribeDb, updateDb, type StoredOrder } from './db';

/** Seconds since the order was placed at which an unattended order moves on. It then stays "ready". */
const STAGES: [number, OrderStatus][] = [
  [5, 'pending'],
  [12, 'accepted'],
  [40, 'preparing'],
];
const WAITER_COOLDOWN_MS = 45_000;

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

    const totals = computeTotals(input.lines, input.restaurant.taxRateBps, input.offer);
    let placed!: Order;
    updateDb((db) => {
      const highest = db.orders.reduce((max, s) => Math.max(max, Number(s.order.number) || 0), SEED_LAST_NUMBER);
      placed = {
        id: `demo-order-${highest + 1}-${Date.now().toString(36)}`,
        number: String(highest + 1),
        status: 'pending',
        createdAt: new Date().toISOString(),
        table: input.table,
        lines: input.lines,
        totals,
        paymentMethod: input.paymentMethod,
        instructions: input.instructions.trim(),
        promoCode: input.offer && totals.discount > 0 ? input.offer.code : null,
        acceptedAt: null,
        closedAt: null,
        onHold: false,
        prepChecked: [],
      };
      db.orders.push({ order: placed, key: input.idempotencyKey, kitchenManaged: false });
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
