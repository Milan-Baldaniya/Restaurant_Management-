'use client';

import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { appliedOfferOf } from '@/lib/ordering/cart-pricing';
import type { Order, OrderStatus } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { STATUS_ICON } from './OrderStatusStepper';
import { LineOptions } from './LineOptions';
import { PriceBreakdown } from './PriceBreakdown';
import { TicketShell, TicketTear } from './TicketShell';

export const STATUS_TONE: Record<OrderStatus, string> = {
  pending: 'bg-info-container text-on-info-container',
  accepted: 'bg-warning-container text-on-warning-container',
  preparing: 'bg-warning-container text-on-warning-container',
  ready: 'bg-success-container text-on-success-container',
  completed: 'bg-success-container text-on-success-container',
  cancelled: 'bg-error-container text-on-error-container',
};

export const tableLabelOf = (t: (k: 'ticket.parcel' | 'ticket.table', v?: Record<string, string | number>) => string, order: Pick<Order, 'table'>) =>
  !order.table || order.table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: order.table.number });

/** The order as the kitchen's own slip: the guest sees what the cook will see. */
export function OrderSlip({ order, withTotals = true }: { order: Order; withTotals?: boolean }) {
  const { t, locale, number, time, currency } = useLocale();
  const status = t(`order.status.${order.status}`);
  const table = tableLabelOf(t, order);

  return (
    <TicketShell
      testId="order-slip"
      data-status={order.status}
      label={t('ticket.label', { table, order: order.number, status })}
      tone={STATUS_TONE[order.status]}
      header={
        <>
          <div className="min-w-0">
            <p className="text-m3-title-large">{table}</p>
            <p className="font-mono text-m3-label-large tabular-nums">#{order.number}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className="flex items-center gap-1 text-m3-label-large font-medium">
              <EntIcon name={STATUS_ICON[order.status]} size={20} />
              <span>{status}</span>
            </p>
            <p className="font-mono text-m3-label-large tabular-nums">{time(order.createdAt)}</p>
          </div>
        </>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-3 p-0 px-4 py-4">
        {order.lines.map((line) => (
          <li key={line.itemId} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 items-center justify-center">{line.dietary ? <DietaryMarker type={line.dietary} /> : null}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-m3-title-medium">{resolveLocalizedText(line.name, locale)}</span>
              <LineOptions options={line.options} />
            </span>
            <span className="font-mono text-m3-title-medium tabular-nums text-on-surface-variant">×{number(line.quantity)}</span>
            <span className="w-20 text-right font-mono text-m3-title-medium tabular-nums">{currency(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>

      {order.instructions ? (
        <TicketTear className="flex items-start gap-2">
          <EntIcon name="sticky_note_2" size={20} color="var(--md-sys-color-warning)" className="mt-0.5" />
          <p className="text-m3-title-small">
            <span className="text-on-surface-variant">{t('ticket.note')}: </span>
            {order.instructions}
          </p>
        </TicketTear>
      ) : null}

      {withTotals ? (
        <TicketTear>
          <PriceBreakdown totals={order.totals} offer={appliedOfferOf(order)} placed />
        </TicketTear>
      ) : null}
    </TicketShell>
  );
}
