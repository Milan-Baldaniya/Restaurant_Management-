'use client';

import { useLocale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { OrderLineOption } from '@/lib/services/types';

/**
 * The sizes, extras and parts chosen on an order line, as one quiet line under the dish name ("Large, Extra butter"; a combo: "Aloo burger, Chips, Roti x2",
 * a part with a count above one followed by it). Draws nothing for a dish without options. Every screen that lists order lines (cart, slip, receipt, kitchen,
 * back office) uses this one component, so a count is written the same way everywhere.
 */
export function LineOptions({ options, className }: { options: readonly OrderLineOption[] | undefined; className?: string }) {
  const { locale } = useLocale();
  const text = lineOptionsText(options, locale);
  if (!text) return null;
  return (
    <span className={className ?? 'block text-m3-body-small text-on-surface-variant'} data-testid="line-options">
      {text}
    </span>
  );
}
