// The kitchen display's service for the demo restaurant, over the shared demo database (see db.ts). Guest orders placed in
// another tab arrive through the database subscription; unattended orders advance on a timer, so the snapshot is also
// rebuilt every second. Once the kitchen acts on an order its status is whatever the kitchen set.
import type { KitchenService, KitchenSnapshot, Order } from '../types';
import { readDb, subscribeDb, updateDb } from './db';
import { orderNow } from './orders';

const isClosed = (o: Order) => o.status === 'completed' || o.status === 'cancelled';
const oldestFirst = (a: { createdAt: string }, b: { createdAt: string }) => Date.parse(a.createdAt) - Date.parse(b.createdAt);

function buildSnapshot(): KitchenSnapshot {
  const db = readDb();
  const now = Date.now();
  const orders = db.orders.map((stored) => orderNow(stored, now));
  return {
    active: orders.filter((o) => !isClosed(o)).sort(oldestFirst),
    history: orders.filter(isClosed).sort((a, b) => oldestFirst(b, a)),
    waiterCalls: db.waiterCalls.filter((c) => !c.acknowledgedAt).sort(oldestFirst),
  };
}

const find = (db: ReturnType<typeof readDb>, orderId: string) => db.orders.find((s) => s.order.id === orderId);

export const mockKitchen: KitchenService = {
  watch(_restaurant, onChange) {
    // Reading the database makes new objects every time, so an unchanged snapshot is handed over as the same object and the
    // screen does not re-render once a second for nothing.
    let lastSignature = '';
    let last: KitchenSnapshot | null = null;
    const emit = () => {
      const next = buildSnapshot();
      const signature = JSON.stringify(next);
      if (signature !== lastSignature || !last) {
        lastSignature = signature;
        last = next;
      }
      onChange(last);
    };
    emit();
    const timer = window.setInterval(emit, 1000);
    const off = subscribeDb(emit);
    return () => {
      window.clearInterval(timer);
      off();
    };
  },

  async setStatus(_restaurant, orderId, status) {
    updateDb((db) => {
      const stored = find(db, orderId);
      if (!stored) return;
      const at = new Date().toISOString();
      stored.kitchenManaged = true;
      stored.order.status = status;
      if (status !== 'pending' && !stored.order.acceptedAt) stored.order.acceptedAt = at;
      if (status === 'completed' || status === 'cancelled') stored.order.closedAt = at;
    });
  },

  async setHold(_restaurant, orderId, onHold) {
    updateDb((db) => {
      const stored = find(db, orderId);
      if (stored) stored.order.onHold = onHold;
    });
  },

  // `itemId` is the order LINE's id: in the demo that is the line key (the dish id, plus the chosen choice ids when it has options), so two lines of
  // the same dish with different choices are two checklist rows. Lines carry their `options` through to the snapshot untouched.
  async toggleChecked(_restaurant, orderId, itemId) {
    updateDb((db) => {
      const stored = find(db, orderId);
      if (!stored) return;
      const checked = stored.order.prepChecked ?? [];
      stored.order.prepChecked = checked.includes(itemId) ? checked.filter((id) => id !== itemId) : [...checked, itemId];
    });
  },

  async acknowledgeWaiter(_restaurant, callId) {
    updateDb((db) => {
      const call = db.waiterCalls.find((c) => c.id === callId);
      if (call && !call.acknowledgedAt) call.acknowledgedAt = new Date().toISOString();
    });
  },
};
