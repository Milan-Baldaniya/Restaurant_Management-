'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Order } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { LineOptions } from '@/components/restaurant/LineOptions';
import { tableLabelOf } from '@/components/restaurant/OrderSlip';
import { STATUS_ICON } from '@/components/restaurant/OrderStatusStepper';
import { TicketShell, TicketTear } from '@/components/restaurant/TicketShell';
import { AGE_STYLE, NEXT_STEP, formatClock, prepProgress } from './kds-utils';
import { useAgeTone, useNow } from './useNow';

const px = (steps: number) => (theme: any) => theme.spacing(steps);

/** The loud block: a cook must not miss "no onion" or an allergy, so it is larger than the dish names above it. */
export function InstructionsBlock({ text, className = '' }: { text: string; className?: string }) {
  const { t } = useLocale();
  return (
    <div className={`flex items-start gap-3 rounded-m3-md bg-warning-container p-3 text-on-warning-container ${className}`} data-testid="kds-instructions">
      <EntIcon name="sticky_note_2" size={24} />
      <div className="min-w-0">
        <p className="m-0 text-m3-label-large font-medium">{t('kds.ticket.instructions')}</p>
        <p className="m-0 break-words text-m3-title-large font-medium">{text}</p>
      </div>
    </div>
  );
}

/** Icon, word and tonal container together: the status is never colour alone. */
export function StatusPill({ order }: { order: Order }) {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-high px-2 py-1 text-m3-label-large font-medium text-on-surface" data-testid="kds-status" data-status={order.status}>
      <EntIcon name={STATUS_ICON[order.status]} size={20} />
      {t(`kds.status.${order.status}`)}
    </span>
  );
}

export function HoldBadge() {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-1 rounded-m3-sm bg-tertiary-container px-2 py-1 text-m3-label-large font-medium text-on-tertiary-container" data-testid="kds-hold">
      <EntIcon name="pause_circle" size={20} />
      {t('kds.ticket.onHold')}
    </span>
  );
}

/**
 * The running clock of an order ("07:42"). It is the only part of a ticket that changes every second, so it is its own small
 * component: the ticket around it is not redrawn by the tick.
 */
export function TicketClock({ createdAt, className, testId }: { createdAt: string; className: string; testId?: string }) {
  const { t } = useLocale();
  const now = useNow();
  return (
    <span role="timer" aria-label={t('kds.ticket.elapsed')} className={className} data-testid={testId}>
      {formatClock(now - new Date(createdAt).getTime())}
    </span>
  );
}

interface Props {
  order: Order;
  busy: boolean;
  onAdvance: (order: Order) => void;
  onOpen: (order: Order) => void;
}

/**
 * One order as the signature torn-edge ticket. The header tone follows the order's age (the word and icon beside the
 * clock say the same thing), the dishes are the largest text, a note is louder than the dishes, and the one button a cook
 * needs next sits at the bottom, 56px tall.
 */
function TicketCard({ order, busy, onAdvance, onOpen }: Props) {
  const { t, locale, number } = useLocale();
  // The tone, not the time: this card is redrawn when its age crosses 10 or 20 minutes, and the clock inside it ticks on its own.
  const tone = useAgeTone(order.createdAt);

  const table = tableLabelOf(t, order);
  const age = AGE_STYLE[tone];
  const ageWord = t(age.labelKey);
  const status = t(`kds.status.${order.status}`);
  const next = NEXT_STEP[order.status];

  const { done, total } = prepProgress(order);
  const context = { table, number: order.number };

  return (
    <TicketShell
      testId="kds-ticket"
      data-order={order.id}
      data-number={order.number}
      data-status={order.status}
      data-age={tone}
      label={t('kds.ticket.label', { ...context, status })}
      tone={age.tone}
      header={
        <>
          <div className="min-w-0">
            <p className="m-0 break-words text-m3-title-large">{table}</p>
            <p className="m-0 font-mono text-m3-label-large tabular-nums">#{order.number}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className="m-0 flex items-center gap-1 text-m3-label-large font-medium" data-testid="kds-age">
              <EntIcon name={age.icon} size={20} />
              <span>{ageWord}</span>
            </p>
            <TicketClock createdAt={order.createdAt} className="font-mono text-m3-title-large tabular-nums" testId="kds-timer" />
          </div>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <StatusPill order={order} />
        {order.onHold ? <HoldBadge /> : null}
      </div>

      <ul className="m-0 flex list-none flex-col gap-3 px-4 py-4">
        {order.lines.map((line) => (
          <li key={line.itemId} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">{line.dietary ? <DietaryMarker type={line.dietary} /> : null}</span>
            {/* The chosen options sit under the dish name and wrap in full: a cook must be able to read every one of them. */}
            <div className="min-w-0 flex-1">
              <span className="block break-words text-m3-title-medium">{resolveLocalizedText(line.name, locale)}</span>
              <LineOptions options={line.options} className="block break-words text-m3-body-large text-on-surface" />
            </div>
            <span className="font-mono text-m3-title-medium font-medium tabular-nums">×{number(line.quantity)}</span>
          </li>
        ))}
      </ul>

      <p className="m-0 flex items-center gap-1 px-4 pb-3 text-m3-label-large text-on-surface-variant" data-testid="kds-progress">
        <EntIcon name="checklist" size={20} />
        {t('kds.ticket.checked', { done: number(done), total: number(total) })}
      </p>

      {order.instructions ? (
        <TicketTear>
          <InstructionsBlock text={order.instructions} />
        </TicketTear>
      ) : null}

      <TicketTear className="flex flex-wrap items-stretch gap-2">
        <EntButton
          variant="outlined"
          icon="info"
          onClick={() => onOpen(order)}
          aria-label={t('kds.action.forOrder', { ...context, action: t('kds.action.details') })}
          data-testid="kds-details"
          sx={{ height: 'auto', minHeight: px(11), whiteSpace: 'normal', textAlign: 'center' }}
        >
          {t('kds.action.details')}
        </EntButton>
        {next ? (
          <EntButton
            size="medium"
            icon={STATUS_ICON[next.to]}
            loading={busy}
            onClick={() => onAdvance(order)}
            aria-label={t('kds.action.forOrder', { ...context, action: t(next.labelKey) })}
            data-testid="kds-primary"
            sx={{ flex: '1 1 9rem', height: 'auto', minHeight: px(14), whiteSpace: 'normal', textAlign: 'center' }}
          >
            {t(next.labelKey)}
          </EntButton>
        ) : null}
      </TicketTear>
    </TicketShell>
  );
}

/** Memoised: a ticket is redrawn only when its own order (or busy flag) changes, never because another ticket did or a second passed. */
export const KdsTicketCard = React.memo(TicketCard);
