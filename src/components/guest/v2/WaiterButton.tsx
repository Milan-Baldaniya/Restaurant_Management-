'use client';

import * as React from 'react';
import { EntSnackbar } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { readWaiterUntil, writeWaiterUntil } from '@/lib/guest-session';
import { getServices, type RestaurantInfo, type TableRef } from '@/lib/services';

// The same call, with the same 45 second wait, as `CallWaiterControl` (the current menu's button); only the face differs: a row of the top bar's "more" menu. Keep the
// two in step.
const COOLDOWN_MS = 45_000;

/** Minutes and seconds left of a wait: "0:41". */
export const mmss = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export interface WaiterCall {
  /** False where there is nothing to call: no real table (takeaway), or a backend that cannot deliver the call. The menu then shows no row for it. */
  available: boolean;
  /** A call was made less than 45 seconds ago: the row is off and counts down. */
  waiting: boolean;
  sending: boolean;
  /** Milliseconds left of the wait. */
  remaining: number;
  call: () => Promise<void>;
  told: boolean;
  failed: boolean;
  dismissTold: () => void;
  dismissFailed: () => void;
}

/**
 * Asks a waiter to come to the table (the "Call waiter" row of the more menu). After a call the row is off for 45 seconds, so the staff are not flooded; the wait survives
 * a refresh and the service refuses a repeat inside it as well. Only at a real table, and only where the restaurant's backend can deliver the call. Render
 * `WaiterNotices` next to the menu: the menu closes when the row is pressed, and what the call did is told outside it.
 */
export function useWaiterCall(restaurant: RestaurantInfo, table: TableRef | null): WaiterCall {
  const service = getServices(restaurant.slug);
  const [until, setUntil] = React.useState(0);
  const [now, setNow] = React.useState(0);
  const [sending, setSending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [told, setTold] = React.useState(false);
  const tableNumber = table && !table.isParcel ? table.number : null;

  // Pick up a wait that is already running (a refresh must not hand out a free second call).
  React.useEffect(() => {
    if (tableNumber === null) return;
    setUntil(readWaiterUntil(restaurant.slug, tableNumber));
    setNow(Date.now());
  }, [restaurant.slug, tableNumber]);

  React.useEffect(() => {
    if (until <= Date.now()) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [until]);

  const available = Boolean(service.capabilities.waiterCalls && service.waiter && table && tableNumber !== null);
  const remaining = until - now;

  const call = async () => {
    if (!available || !service.waiter || !table || tableNumber === null) return;
    setSending(true);
    setFailed(false);
    const result = await service.waiter.call(restaurant, table);
    setSending(false);
    if (result.ok || result.reason === 'throttled') {
      const next = Date.now() + COOLDOWN_MS;
      writeWaiterUntil(restaurant.slug, tableNumber, next);
      setUntil(next);
      setNow(Date.now());
      setTold(true);
    } else {
      setFailed(true);
    }
  };

  return { available, waiting: remaining > 0, sending, remaining, call, told, failed, dismissTold: () => setTold(false), dismissFailed: () => setFailed(false) };
}

/** What a call says outside the menu: one sentence for screen readers when a wait starts (not a tick every second), and a snackbar for the result. */
export function WaiterNotices({ waiter }: { waiter: WaiterCall }) {
  const { t } = useLocale();
  if (!waiter.available) return null;
  return (
    <>
      <span className="sr-only" role="status">
        {waiter.waiting ? t('waiter.cooldown', { seconds: 45 }) : ''}
      </span>
      <EntSnackbar open={waiter.told} message={t('waiter.notified')} onClose={waiter.dismissTold} />
      <EntSnackbar open={waiter.failed} message={t('waiter.failed')} onClose={waiter.dismissFailed} />
    </>
  );
}
