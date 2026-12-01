'use client';

import { useLocale } from '@/i18n';
import type { OrderTotals } from '@/lib/services/types';

/**
 * Subtotal, discount, GST and total, in that order, so nothing the guest pays is hidden. Figures are tabular and in Western
 * digits in every language; the discount is also a word ("Discount"), not just a minus sign or a colour.
 */
export function PriceBreakdown({ totals, className = '' }: { totals: OrderTotals; className?: string }) {
  const { t, currency, number } = useLocale();
  const rate = number(totals.taxRateBps / 100);
  const row = 'flex items-baseline justify-between gap-4';

  return (
    <dl className={`m-0 flex flex-col gap-2 ${className}`} data-testid="price-breakdown">
      <div className={row}>
        <dt className="text-m3-body-large text-on-surface-variant">{t('cart.subtotal')}</dt>
        <dd className="m-0 font-mono text-m3-body-large tabular-nums" data-testid="subtotal">{currency(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 ? (
        <div className={row}>
          <dt className="text-m3-body-large text-on-surface-variant">{t('cart.discount')}</dt>
          <dd className="m-0 font-mono text-m3-body-large tabular-nums text-success" data-testid="discount">−{currency(totals.discount)}</dd>
        </div>
      ) : null}
      <div className={row}>
        <dt className="text-m3-body-large text-on-surface-variant">{t('cart.tax', { rate })}</dt>
        <dd className="m-0 font-mono text-m3-body-large tabular-nums" data-testid="tax">{currency(totals.tax)}</dd>
      </div>
      <div className={`${row} mt-1 border-t border-outline-variant pt-3`}>
        <dt className="text-m3-title-medium font-medium">{t('cart.total')}</dt>
        <dd className="m-0 font-mono text-m3-title-large tabular-nums" data-testid="total">{currency(totals.total)}</dd>
      </div>
    </dl>
  );
}
