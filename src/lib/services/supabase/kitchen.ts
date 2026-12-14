// The kitchen display for live restaurants. One database call returns everything the screen shows (active orders, recent history,
// open waiter calls). After that the screen is kept fresh by Realtime: any change to this restaurant's orders or waiter calls
// triggers a re-read, within a fraction of a second. Row-level security applies to the subscription, so a kitchen only ever hears
// about its own restaurant. A slow poll covers a dropped connection, and speeds up when Realtime is down.
//
// Times (accepted, closed) are written by the database server, never by the browser, so two kitchen screens agree.
//
// That is `legacyKitchen`, and it is what runs today. With FLAGS.KDS_INCREMENTAL on (docs/perf/PROGRESS.md K2) `incrementalKitchen` runs instead: the board is
// kept by applying each Realtime change to it (kitchen-state.ts) instead of re-reading everything after every change.
import { FLAGS } from '@/lib/flags';
import { supabase } from '@/lib/supabase/client';
import type { KitchenHistoryService, KitchenService, KitchenSnapshot, Order, OrderStatus } from '../types';
import { toOrder } from './guest-mappers';
import {
  EventLog, applyHistory, applyOrderRow, applyOrders, applyWaiterCall, emptyBoard, readOrderRow, readWaiterRow, reconcileActive, removeOrders, removeWaiterCalls, rowId, toSnapshot,
  type Board,
} from './kitchen-state';
import { callRpc, ServiceError } from './rpc';

const HEALTHY_POLL_MS = 20000;
const DEGRADED_POLL_MS = 5000;
const DEBOUNCE_MS = 250;

// Every open screen, so a change made on this device shows at once instead of waiting for the round trip through Realtime.
const watchers = new Set<() => void>();
const refreshAll = () => watchers.forEach((refresh) => refresh());

const legacyKitchen: KitchenService = {
  watch(restaurant, onChange) {
    let stopped = false;
    let inFlight = false;
    let again = false;
    let realtimeUp = false;
    let lastSignature = '';
    let last: KitchenSnapshot | null = null;
    let poll: number | undefined;
    let debounce: number | undefined;

    const load = async () => {
      if (stopped) return;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      try {
        const raw = await callRpc<KitchenSnapshot>('kitchen_snapshot', { p_restaurant: restaurant.id });
        if (stopped) return;
        // Every order line carries its chosen options (`[]` when none) and every order its applied offer (null when none), whatever version of the database function answered.
        const next: KitchenSnapshot = { ...raw, active: raw.active.map(toOrder), history: raw.history.map(toOrder) };
        // An unchanged snapshot is handed over as the same object, so the screen does not redraw for nothing.
        const signature = JSON.stringify(next);
        if (signature !== lastSignature || !last) {
          lastSignature = signature;
          last = next;
        }
        onChange(last);
      } catch {
        // No snapshot is sent for a failed read: the screen notices the silence and says it is offline. The next tick retries.
      } finally {
        inFlight = false;
        if (again && !stopped) {
          again = false;
          void load();
        }
      }
    };

    const soon = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => void load(), DEBOUNCE_MS);
    };

    const startPolling = () => {
      window.clearInterval(poll);
      poll = window.setInterval(() => void load(), realtimeUp ? HEALTHY_POLL_MS : DEGRADED_POLL_MS);
    };

    const channel = supabase
      .channel(`kitchen:${restaurant.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` }, soon)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'waiter_calls', filter: `restaurant_id=eq.${restaurant.id}` }, soon)
      .subscribe((status) => {
        const up = status === 'SUBSCRIBED';
        if (up !== realtimeUp) {
          realtimeUp = up;
          startPolling();
        }
        // A (re)connection may have missed changes while it was down.
        if (up) soon();
      });

    const onVisible = () => {
      if (document.visibilityState === 'visible') soon();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', soon);

    watchers.add(soon);
    startPolling();
    void load();

    return () => {
      stopped = true;
      watchers.delete(soon);
      window.clearInterval(poll);
      window.clearTimeout(debounce);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', soon);
      void supabase.removeChannel(channel);
    };
  },

  async setStatus(restaurant, orderId, status: OrderStatus) {
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', orderId).eq('restaurant_id', restaurant.id).select('id');
    // The database refuses a step backwards, a closed order and anything outside this restaurant, with a short stable message.
    if (error) throw new ServiceError(error.message, error.code ?? null);
    if (!data?.length) throw new ServiceError('forbidden', '42501');
    refreshAll();
  },

  async setHold(restaurant, orderId, onHold) {
    const { data, error } = await supabase.from('orders').update({ on_hold: onHold }).eq('id', orderId).eq('restaurant_id', restaurant.id).select('id');
    if (error) throw new ServiceError(error.message, error.code ?? null);
    if (!data?.length) throw new ServiceError('forbidden', '42501');
    refreshAll();
  },

  async toggleChecked(_restaurant, orderId, itemId) {
    await callRpc('kitchen_toggle_checked', { p_order: orderId, p_line: itemId });
    refreshAll();
  },

  async acknowledgeWaiter(_restaurant, callId) {
    await callRpc('kitchen_ack_waiter', { p_call: callId });
    refreshAll();
  },
};

// ── The incremental kitchen (FLAGS.KDS_INCREMENTAL) ────────────────────────────────────────────────────────────────────────────────────────────
// What the screen does instead of re-reading everything after every change:
//   * the first read has no closed orders (`kitchen_snapshot(p_history := 0)`); the History view asks for them when it opens (`kitchen_history`);
//   * a waiter-call row from Realtime is applied as it is, no read;
//   * an order row for an order the board knows patches its few fields (status, hold, times, prep ticks); an order the board does not know, or whose table
//     changed, is read alone (`kitchen_orders`, batched for ~100 ms), because Realtime does not carry the dishes or the table number;
//   * what this screen does itself (a status step, a hold, a prep tick, an acknowledged call) is applied from the answer, and the echo that follows from
//     Realtime changes nothing;
//   * an answer is never applied over an event that came after the question was asked (EventLog);
//   * a safety net, because Realtime can lose the first changes after it subscribes (docs/perf/DIAGNOSTICS.md K0): the server's own "Subscribed to
//     PostgreSQL" message, not the client's SUBSCRIBED, is the signal that events flow, and a full read of the OPEN orders runs right then, every 60 seconds
//     while Realtime is healthy, every 5 seconds while it is not, and when the tab comes back or the network returns.
// Nothing here logs a payload: an `orders` row carries the guest's name and mobile number.
const RECONCILE_HEALTHY_MS = 60_000;
const RECONCILE_DEGRADED_MS = 5_000;
const FETCH_BATCH_MS = 100;
/** If the server's "subscribed" message has not come this long after SUBSCRIBED, a full read runs anyway. */
const READY_FALLBACK_MS = 4_000;
/** The screen calls itself offline after 20 s without news (KdsHeader), so a quiet but healthy board is confirmed this often with a tiny read. */
const HEARTBEAT_CHECK_MS = 4_000;
const HEARTBEAT_AFTER_MS = 8_000;
const HISTORY_RETRY_MS = 3_000;
const MAX_IDS = 50;
/** The columns an `orders` row must give for the board to patch an order; what the answer to our own update selects. */
const ROW_COLUMNS = 'id, status, on_hold, accepted_at, closed_at, prep_checked, table_id';

/** What an action of this screen tells the live board of the same restaurant. */
interface Controller {
  ownRow(raw: unknown): void;
  ownOrder(order: Order): void;
  ownAck(callId: string): void;
  loadHistory(): Promise<void>;
}
const controllers = new Map<string, Set<Controller>>();
const tell = (restaurantId: string, act: (controller: Controller) => void) => controllers.get(restaurantId)?.forEach(act);

type Change = { eventType?: string; new?: unknown; old?: unknown };

function watchIncremental(restaurant: { id: string }, onChange: (snapshot: KitchenSnapshot) => void): () => void {
  let stopped = false;
  let board: Board = emptyBoard();
  let loaded = false;
  let snapshot: KitchenSnapshot = toSnapshot(board);
  let realtimeUp = false;
  let ready = false;
  let reconciling = false;
  let reconcileAgain = false;
  let lastContact = Date.now();
  let lastBeat = 0;
  let historyWanted = false;
  let historyInFlight: Promise<void> | null = null;
  const log = new EventLog();
  const wanted = new Set<string>();
  let batchTimer: number | undefined;
  let reconcileTimer: number | undefined;
  let readyTimer: number | undefined;
  let heartbeatTimer: number | undefined;
  let historyTimer: number | undefined;
  let soonTimer: number | undefined;

  const publish = () => {
    if (stopped || !loaded) return;
    snapshot = toSnapshot(board);
    onChange(snapshot);
  };

  /** Something answered, so the service is reachable. The same snapshot is handed over again now and then: the screen renews its "live" clock and does not redraw. */
  const touch = () => {
    const now = Date.now();
    lastContact = now;
    if (loaded && !stopped && now - lastBeat > 4_000) {
      lastBeat = now;
      onChange(snapshot);
    }
  };

  const set = (next: Board) => {
    if (next === board) return;
    board = next;
    publish();
  };

  const soon = (ms = 0) => {
    window.clearTimeout(soonTimer);
    soonTimer = window.setTimeout(() => void reconcile(), ms);
  };

  const flush = async () => {
    batchTimer = undefined;
    if (stopped || wanted.size === 0) return;
    const ids = Array.from(wanted);
    wanted.clear();
    for (let i = 0; i < ids.length; i += MAX_IDS) await fetchOrders(ids.slice(i, i + MAX_IDS));
  };

  const want = (id: string) => {
    wanted.add(id);
    if (batchTimer === undefined) batchTimer = window.setTimeout(() => void flush(), FETCH_BATCH_MS);
  };

  async function fetchOrders(chunk: string[]) {
    const since = log.now();
    try {
      const raw = await callRpc<Order[]>('kitchen_orders', { p_restaurant: restaurant.id, p_ids: chunk });
      if (stopped) return;
      const newer = log.after(since);
      const orders = raw.map(toOrder);
      const found = new Set(orders.map((o) => o.id));
      // An order the database does not have (it was deleted) goes; one something newer happened to is left to that event.
      const missing = chunk.filter((id) => !found.has(id) && !newer.has(id));
      set(removeOrders(applyOrders(board, orders.filter((o) => !newer.has(o.id))), missing));
      touch();
    } catch {
      // The full read puts the board right.
      soon(1_500);
    }
  }

  function refreshHistory(): Promise<void> {
    if (historyInFlight) return historyInFlight;
    const since = log.now();
    historyInFlight = (async () => {
      try {
        const raw = await callRpc<Order[]>('kitchen_history', { p_restaurant: restaurant.id, p_limit: 200 });
        if (stopped) return;
        set(applyHistory(board, raw.map(toOrder), log.after(since)));
        touch();
      } catch {
        // The History view keeps waiting; try again shortly.
        if (!stopped && historyWanted && !board.historyLoaded) historyTimer = window.setTimeout(() => void refreshHistory(), HISTORY_RETRY_MS);
      } finally {
        historyInFlight = null;
      }
    })();
    return historyInFlight;
  }

  async function reconcile() {
    if (stopped) return;
    if (reconciling) {
      reconcileAgain = true;
      return;
    }
    reconciling = true;
    const since = log.now();
    try {
      const raw = await callRpc<KitchenSnapshot>('kitchen_snapshot', { p_restaurant: restaurant.id, p_history: 0 });
      if (stopped) return;
      const result = reconcileActive(board, { active: raw.active.map(toOrder), waiterCalls: raw.waiterCalls }, log.after(since));
      const first = !loaded;
      loaded = true;
      const changed = result.board !== board;
      set(result.board);
      if (first && !changed) publish();
      touch();
      // Orders that closed while no event told us: the closed list is read again if the History view has it.
      if (result.gone.length > 0 && board.historyLoaded) void refreshHistory();
      if (historyWanted && !board.historyLoaded) void refreshHistory();
    } catch {
      // No snapshot is sent for a failed read: the screen notices the silence and says it is offline. The next tick retries.
    } finally {
      reconciling = false;
      if (reconcileAgain && !stopped) {
        reconcileAgain = false;
        void reconcile();
      }
    }
  }

  const startTimers = () => {
    window.clearInterval(reconcileTimer);
    reconcileTimer = window.setInterval(() => void reconcile(), realtimeUp && ready ? RECONCILE_HEALTHY_MS : RECONCILE_DEGRADED_MS);
  };

  const becameReady = () => {
    window.clearTimeout(readyTimer);
    if (ready || stopped) return;
    ready = true;
    startTimers();
    // Changes made before the server was listening are not delivered: read everything once now.
    void reconcile();
  };

  const onOrder = (payload: Change) => {
    if (stopped) return;
    if (payload.eventType === 'DELETE') {
      // Only the primary key is relied on.
      const id = rowId(payload.old);
      if (id) {
        log.note(id);
        set(removeOrders(board, [id]));
      } else soon(500);
      touch();
      return;
    }
    const id = rowId(payload.new);
    if (!id) {
      soon(500);
      return;
    }
    log.note(id);
    const row = readOrderRow(payload.new);
    if (!row) want(id);
    else {
      const result = applyOrderRow(board, row);
      set(result.board);
      if (result.fetch) want(id);
    }
    touch();
  };

  const onWaiter = (payload: Change) => {
    if (stopped) return;
    if (payload.eventType === 'DELETE') {
      const id = rowId(payload.old);
      if (id) {
        log.note(id);
        set(removeWaiterCalls(board, [id]));
      } else soon(500);
      touch();
      return;
    }
    const call = readWaiterRow(payload.new);
    if (!call) {
      soon(500);
      return;
    }
    log.note(call.id);
    set(applyWaiterCall(board, call));
    touch();
  };

  const channel = supabase
    .channel(`kitchen:${restaurant.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${restaurant.id}` }, onOrder)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'waiter_calls', filter: `restaurant_id=eq.${restaurant.id}` }, onWaiter)
    .on('system', {}, (payload: { message?: string; status?: string }) => {
      if (payload?.status !== 'error' && /subscribed to postgresql/i.test(String(payload?.message ?? ''))) becameReady();
    })
    .subscribe((status) => {
      // Removing the channel reports CLOSED once more: nothing is started again after the screen has gone.
      if (stopped) return;
      if (status === 'SUBSCRIBED') {
        realtimeUp = true;
        ready = false;
        window.clearTimeout(readyTimer);
        readyTimer = window.setTimeout(becameReady, READY_FALLBACK_MS);
      } else {
        realtimeUp = false;
        ready = false;
        window.clearTimeout(readyTimer);
        // Without Realtime the board is read in full every few seconds, and at once.
        soon(0);
      }
      startTimers();
    });

  const onVisible = () => {
    if (document.visibilityState === 'visible') soon(0);
  };
  const onOnline = () => soon(0);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);

  // A board with nothing to say still has to show that it can be reached: a tiny read now and then (it answers an empty list), when nothing else has.
  heartbeatTimer = window.setInterval(() => {
    if (stopped || !loaded || Date.now() - lastContact < HEARTBEAT_AFTER_MS) return;
    void callRpc('kitchen_orders', { p_restaurant: restaurant.id, p_ids: [] }).then(
      () => {
        if (!stopped) touch();
      },
      () => undefined,
    );
  }, HEARTBEAT_CHECK_MS);

  const controller: Controller = {
    ownRow(raw) {
      const id = rowId(raw);
      if (!id) return;
      log.note(id);
      const row = readOrderRow(raw);
      if (!row) want(id);
      else {
        const result = applyOrderRow(board, row);
        set(result.board);
        if (result.fetch) want(id);
      }
      touch();
    },
    ownOrder(order) {
      log.note(order.id);
      set(applyOrders(board, [order]));
      touch();
    },
    ownAck(callId) {
      log.note(callId);
      set(removeWaiterCalls(board, [callId]));
      touch();
    },
    loadHistory() {
      historyWanted = true;
      return board.historyLoaded ? Promise.resolve() : refreshHistory();
    },
  };
  const mine = controllers.get(restaurant.id) ?? new Set<Controller>();
  mine.add(controller);
  controllers.set(restaurant.id, mine);

  startTimers();
  void reconcile();

  return () => {
    stopped = true;
    mine.delete(controller);
    if (mine.size === 0) controllers.delete(restaurant.id);
    for (const timer of [batchTimer, readyTimer, soonTimer, historyTimer]) window.clearTimeout(timer);
    window.clearInterval(reconcileTimer);
    window.clearInterval(heartbeatTimer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onOnline);
    void supabase.removeChannel(channel);
  };
}

const incrementalKitchen: KitchenService & KitchenHistoryService = {
  watch: (restaurant, onChange) => watchIncremental(restaurant, onChange),

  async setStatus(restaurant, orderId, status: OrderStatus) {
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', orderId).eq('restaurant_id', restaurant.id).select(ROW_COLUMNS);
    // The database refuses a step backwards, a closed order and anything outside this restaurant, with a short stable message.
    if (error) throw new ServiceError(error.message, error.code ?? null);
    if (!data?.length) throw new ServiceError('forbidden', '42501');
    tell(restaurant.id, (controller) => controller.ownRow(data[0]));
  },

  async setHold(restaurant, orderId, onHold) {
    const { data, error } = await supabase.from('orders').update({ on_hold: onHold }).eq('id', orderId).eq('restaurant_id', restaurant.id).select(ROW_COLUMNS);
    if (error) throw new ServiceError(error.message, error.code ?? null);
    if (!data?.length) throw new ServiceError('forbidden', '42501');
    tell(restaurant.id, (controller) => controller.ownRow(data[0]));
  },

  // The answer is the whole order with its new ticks.
  async toggleChecked(restaurant, orderId, itemId) {
    const raw = await callRpc<Order>('kitchen_toggle_checked', { p_order: orderId, p_line: itemId });
    const order = toOrder(raw);
    tell(restaurant.id, (controller) => controller.ownOrder(order));
  },

  async acknowledgeWaiter(restaurant, callId) {
    await callRpc('kitchen_ack_waiter', { p_call: callId });
    tell(restaurant.id, (controller) => controller.ownAck(callId));
  },

  async loadHistory(restaurant) {
    await Promise.all(Array.from(controllers.get(restaurant.id) ?? [], (controller) => controller.loadHistory()));
  },
};

/** The kitchen's service. With FLAGS.KDS_INCREMENTAL off (the default) this is exactly the one-read-after-every-change service described at the top. */
export const liveKitchen: KitchenService & Partial<KitchenHistoryService> = FLAGS.KDS_INCREMENTAL ? incrementalKitchen : legacyKitchen;
