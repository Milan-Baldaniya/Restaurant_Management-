'use client';

import { resolveLocalizedText, useLocale } from '@/i18n';
import type { AppliedOffer, OrderTotals } from '@/lib/services/types';

/**
 * Subtotal, discount, GST and total, in that order, so nothing the guest pays is hidden. Figures are tabular and in Western
 * digits in every language; the discount is also a word ("Discount"), not just a minus sign or a colour.
 *
 * With `offer` the discount line says where it comes from: an offer that applied by itself reads "Offer applied: <the owner's title>" (its code is never
 * shown, the guest never typed it), and a code the guest typed reads "Discount · Code X". `placed` is for a bill that is already an order ("Offer: <title>").
 * A bill with no `offer` (the kitchen's, an order from before offers were recorded without a code) keeps the plain word "Discount".
 */
export function PriceBreakdown({ totals, offer = null, placed = false, className = '' }: { totals: OrderTotals; offer?: AppliedOffer | null; placed?: boolean; className?: string }) {
  const { t, locale, currency, number } = useLocale();
  const rate = number(totals.taxRateBps / 100);
  const row = 'flex items-baseline justify-between gap-4';

  const title = offer?.auto ? resolveLocalizedText(offer.title, locale) : '';
  const discountLabel = !offer
    ? t('cart.discount')
    : offer.auto
      ? title
        ? t(placed ? 'guestPortal.offerPlaced' : 'guestPortal.offerApplied', { title })
        : t('cart.discount')
      : `${t('cart.discount')} · ${t('menu.offerCode', { code: offer.code })}`;

  return (
    <dl className={`m-0 flex flex-col gap-2 ${className}`} data-testid="price-breakdown">
      <div className={row}>
        <dt className="text-m3-body-large text-on-surface-variant">{t('cart.subtotal')}</dt>
        <dd className="m-0 font-mono text-m3-body-large tabular-nums" data-testid="subtotal">{currency(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 ? (
        <div className={row} data-testid={offer?.auto ? 'offer-applied' : offer ? 'offer-code' : undefined}>
          <dt className="min-w-0 break-words text-m3-body-large text-on-surface-variant">{discountLabel}</dt>
          <dd className="m-0 shrink-0 font-mono text-m3-body-large tabular-nums text-success" data-testid="discount">−{currency(totals.discount)}</dd>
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
