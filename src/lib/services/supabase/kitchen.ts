// The kitchen display for live restaurants. One database call returns everything the screen shows (active orders, recent history,
// open waiter calls). After that the screen is kept fresh by Realtime: any change to this restaurant's orders or waiter calls
// triggers a re-read, within a fraction of a second. Row-level security applies to the subscription, so a kitchen only ever hears
// about its own restaurant. A slow poll covers a dropped connection, and speeds up when Realtime is down.
//
// Times (accepted, closed) are written by the database server, never by the browser, so two kitchen screens agree.
import { supabase } from '@/lib/supabase/client';
import type { KitchenService, KitchenSnapshot, OrderStatus } from '../types';
import { toOrder } from './guest-mappers';
import { callRpc, ServiceError } from './rpc';

const HEALTHY_POLL_MS = 20000;
const DEGRADED_POLL_MS = 5000;
const DEBOUNCE_MS = 250;

// Every open screen, so a change made on this device shows at once instead of waiting for the round trip through Realtime.
const watchers = new Set<() => void>();
const refreshAll = () => watchers.forEach((refresh) => refresh());

export const liveKitchen: KitchenService = {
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
