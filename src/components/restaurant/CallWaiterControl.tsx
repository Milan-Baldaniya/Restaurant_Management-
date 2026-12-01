'use client';

import * as React from 'react';
import { EntButton, EntSnackbar } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { readWaiterUntil, writeWaiterUntil } from '@/lib/guest-session';
import { getServices, type RestaurantInfo, type TableRef } from '@/lib/services';

const COOLDOWN_MS = 45_000;

const mmss = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/**
 * Asks a waiter to come to the table. After a call the button shows a 45 second countdown instead of a second tap, so the
 * staff are not flooded; the wait survives a refresh, and the service refuses a repeat inside it as well. It is only
 * offered at a real table, and only where the restaurant's backend can deliver the call.
 */
export function CallWaiterControl({ restaurant, table }: { restaurant: RestaurantInfo; table: TableRef | null }) {
  const { t } = useLocale();
  const service = getServices(restaurant.slug);
  const [until, setUntil] = React.useState(0);
  const [now, setNow] = React.useState(0);
  const [sending, setSending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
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

  if (!service.capabilities.waiterCalls || !service.waiter || !table || tableNumber === null) return null;

  const remaining = until - now;
  const waiting = remaining > 0;

  const call = async () => {
    setSending(true);
    setFailed(false);
    const result = await service.waiter!.call(restaurant, table);
    setSending(false);
    if (result.ok || result.reason === 'throttled') {
      const next = Date.now() + COOLDOWN_MS;
      writeWaiterUntil(restaurant.slug, tableNumber, next);
      setUntil(next);
      setNow(Date.now());
    } else {
      setFailed(true);
    }
  };

  return (
    <>
      <EntButton
        variant={waiting ? 'text' : 'tonal'}
        icon={waiting ? 'notifications_active' : 'notifications'}
        disabled={waiting || sending}
        loading={sending}
        onClick={call}
        data-testid="call-waiter"
        data-state={waiting ? 'waiting' : 'idle'}
        sx={{ minHeight: (theme: any) => theme.spacing(11), whiteSpace: 'normal' }}
      >
        {waiting ? (
          <span>
            {t('waiter.notified')} · <span className="font-mono tabular-nums" data-testid="waiter-countdown">{mmss(remaining)}</span>
          </span>
        ) : (
          t('waiter.call')
        )}
      </EntButton>
      {/* Screen readers get one sentence when a call starts, not a tick every second. */}
      <span className="sr-only" role="status">
        {waiting ? t('waiter.cooldown', { seconds: 45 }) : ''}
      </span>
      <EntSnackbar open={failed} message={t('waiter.failed')} onClose={() => setFailed(false)} />
    </>
  );
}
