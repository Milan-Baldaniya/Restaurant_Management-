'use client';

import { useLocale } from '@/i18n';
import { optionsText } from '@/lib/menu/options-text';
import type { OrderLineOption } from '@/lib/services/types';

/**
 * The sizes and extras chosen on an order line, as one quiet line under the dish name ("Large, Extra butter"). Draws nothing for a dish
 * without options. Every screen that lists order lines (cart, slip, receipt, kitchen, back office) uses this one component.
 */
export function LineOptions({ options, className }: { options: readonly OrderLineOption[] | undefined; className?: string }) {
  const { locale } = useLocale();
  const text = optionsText(options, locale);
  if (!text) return null;
  return (
    <span className={className ?? 'block text-m3-body-small text-on-surface-variant'} data-testid="line-options">
      {text}
    </span>
  );
}
