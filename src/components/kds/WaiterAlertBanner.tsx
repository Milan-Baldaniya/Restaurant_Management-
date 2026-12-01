'use client';

import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { WaiterCall } from '@/lib/services/types';
import { useNow } from './useNow';

/**
 * Calls from the tables, oldest first, above the board on every screen size. A call is a bell, the table and how long ago,
 * with its own Acknowledge button; nothing is conveyed by colour alone. The region stays in the page while it is empty so
 * a screen reader announces a call the moment one arrives. The "minutes ago" is a timer, which is silent, so the list is
 * not read out again every minute.
 */
export function WaiterAlertBanner({ calls, onAcknowledge }: { calls: WaiterCall[]; onAcknowledge: (call: WaiterCall) => void }) {
  const { t, number } = useLocale();
  const now = useNow();

  return (
    <div role="alert" data-testid="waiter-alerts" data-count={calls.length} className={calls.length ? 'mx-auto w-full max-w-screen-2xl px-4 py-3 m3-medium:px-6' : undefined}>
      {calls.length > 0 ? (
        <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
          {calls.map((call) => {
            const minutes = Math.floor(Math.max(0, now - new Date(call.createdAt).getTime()) / 60_000);
            const ago = minutes < 1 ? t('kds.waiter.justNow') : t('kds.waiter.minutesAgo', { n: number(minutes) });
            const table = t('ticket.table', { n: call.tableNumber });
            return (
              <li
                key={call.id}
                data-testid="waiter-call"
                className="flex min-w-0 flex-1 basis-72 items-center gap-3 rounded-m3-lg bg-primary-container p-3 text-on-primary-container"
              >
                <EntIcon name="notifications_active" size={24} />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-m3-label-large">{t('kds.waiter.label')}</p>
                  <p className="m-0 text-m3-title-medium font-medium">
                    {table} · <span role="timer">{ago}</span>
                  </p>
                </div>
                <EntButton
                  onClick={() => onAcknowledge(call)}
                  aria-label={t('kds.waiter.acknowledgeFor', { table })}
                  data-testid="waiter-ack"
                  sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(11), whiteSpace: 'normal', textAlign: 'center' }}
                >
                  {t('kds.waiter.acknowledge')}
                </EntButton>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
