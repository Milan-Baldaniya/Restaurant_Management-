'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Dietary } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { TicketShell, TicketTear } from './TicketShell';

export type TicketStatus = 'new' | 'preparing' | 'ready';

export interface TicketLine {
  id: string;
  name: string;
  quantity: number;
  dietary: Dietary | null;
}

export interface KitchenTicketProps {
  /** Already localised, e.g. "Table 5" or "Parcel". */
  tableLabel: string;
  orderNumber: string;
  status: TicketStatus;
  /** Seconds on the clock when the ticket first renders. */
  startSeconds: number;
  /** Keep counting up. Off for static previews and tests. */
  ticking?: boolean;
  lines: TicketLine[];
  /** Special instructions, shown loud because the cook must not miss them. */
  note?: string;
  className?: string;
}

// Status is never colour alone: each pairs an icon and a word with its tonal container (Toast and other KDS
// vendors shift the header tone as a ticket ages; the clock beside it says by how much).
const STATUS = {
  new: { icon: 'receipt_long', key: 'ticket.statusNew', head: 'bg-info-container text-on-info-container' },
  preparing: { icon: 'skillet', key: 'ticket.statusPreparing', head: 'bg-warning-container text-on-warning-container' },
  ready: { icon: 'check_circle', key: 'ticket.statusReady', head: 'bg-success-container text-on-success-container' },
} as const;

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (total: number) => `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;

/** Counts up once a second after mount. Server and first client render show `start`, so hydration matches. */
function useElapsed(start: number, ticking: boolean) {
  const [seconds, setSeconds] = React.useState(start);
  React.useEffect(() => {
    if (!ticking) return;
    const began = Date.now();
    const id = window.setInterval(() => setSeconds(start + Math.floor((Date.now() - began) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [start, ticking]);
  return seconds;
}

export function KitchenTicket({ tableLabel, orderNumber, status, startSeconds, ticking = true, lines, note, className = '' }: KitchenTicketProps) {
  const { t, number } = useLocale();
  const s = STATUS[status];
  const elapsed = useElapsed(startSeconds, ticking);
  const statusText = t(s.key);

  return (
    <TicketShell
      className={className}
      testId="kitchen-ticket"
      data-status={status}
      label={t('ticket.label', { table: tableLabel, order: orderNumber, status: statusText })}
      tone={s.head}
      header={
        <>
          <div className="min-w-0">
            <p className="text-m3-title-large">{tableLabel}</p>
            <p className="font-mono text-m3-label-large tabular-nums">#{orderNumber}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className="flex items-center gap-1 text-m3-label-large font-medium">
              <EntIcon name={s.icon} size={20} />
              <span>{statusText}</span>
            </p>
            <span role="timer" aria-label={t('ticket.elapsed')} className="font-mono text-m3-title-medium tabular-nums">
              {clock(elapsed)}
            </span>
          </div>
        </>
      }
    >
      <ul className="flex flex-col gap-3 px-4 py-4">
        {lines.map((line) => (
          <li key={line.id} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 items-center justify-center">
              {line.dietary ? <DietaryMarker type={line.dietary} /> : null}
            </span>
            <span className="min-w-0 flex-1 text-m3-title-medium">{line.name}</span>
            <span className="font-mono text-m3-title-medium tabular-nums text-on-surface-variant">×{number(line.quantity)}</span>
          </li>
        ))}
      </ul>

      {note ? (
        <TicketTear className="flex items-start gap-2">
          <EntIcon name="sticky_note_2" size={20} color="var(--md-sys-color-warning)" className="mt-0.5" />
          <p className="text-m3-title-small">
            <span className="text-on-surface-variant">{t('ticket.note')}: </span>
            {note}
          </p>
        </TicketTear>
      ) : null}
    </TicketShell>
  );
}
