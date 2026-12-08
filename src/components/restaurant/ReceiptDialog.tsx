'use client';

import { EntButton, EntDialog } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { appliedOfferOf } from '@/lib/ordering/cart-pricing';
import type { Order, RestaurantInfo } from '@/lib/services/types';
import { LineOptions } from './LineOptions';
import { tableLabelOf } from './OrderSlip';
import { PriceBreakdown } from './PriceBreakdown';

/**
 * The receipt: restaurant, table, order number, time, every line, the GST breakdown and how the guest is paying. "Print" prints
 * just this (see src/styles/print.css); on a phone the browser's print dialog also offers "Save as PDF".
 */
export function ReceiptDialog({ open, onClose, order, restaurant }: { open: boolean; onClose: () => void; order: Order; restaurant: RestaurantInfo }) {
  const { t, locale, number, date, time, currency } = useLocale();

  return (
    <EntDialog
      open={open}
      onClose={onClose}
      icon="receipt_long"
      title={t('order.receiptTitle')}
      actions={
        <div className="no-print flex flex-wrap justify-end gap-2">
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
            {t('common.close')}
          </EntButton>
          <EntButton variant="filled" icon="print" onClick={() => window.print()} data-testid="receipt-print" sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
            {t('order.print')}
          </EntButton>
        </div>
      }
    >
      <div className="print-receipt flex flex-col gap-4" data-testid="receipt">
        <header>
          <p className="m-0 text-m3-title-large">{restaurant.name}</p>
          <p className="m-0 text-m3-body-medium text-on-surface-variant">
            {tableLabelOf(t, order)} · {t('order.number', { number: order.number })}
          </p>
          <p className="m-0 font-mono text-m3-body-medium tabular-nums text-on-surface-variant">
            {date(order.createdAt)} · {time(order.createdAt)}
          </p>
        </header>

        <ul className="m-0 flex list-none flex-col gap-2 border-y border-dashed border-outline-variant p-0 py-3">
          {order.lines.map((line) => (
            <li key={line.itemId} className="flex items-baseline gap-3 text-m3-body-large">
              <span className="min-w-0 flex-1">
                {resolveLocalizedText(line.name, locale)} <span className="font-mono tabular-nums text-on-surface-variant">×{number(line.quantity)}</span>
                <LineOptions options={line.options} />
              </span>
              <span className="font-mono tabular-nums">{currency(line.price * line.quantity)}</span>
            </li>
          ))}
        </ul>

        <PriceBreakdown totals={order.totals} offer={appliedOfferOf(order)} placed />

        <p className="m-0 text-m3-body-medium text-on-surface-variant">
          {t('order.payment')}: {order.paymentMethod === 'upi' ? t('cart.upi') : t('cart.cash')}
        </p>
      </div>
    </EntDialog>
  );
}
