'use client';

import { resolveLocalizedText, useLocale } from '@/i18n';
import type { OrderLine } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { QuantityStepper } from './QuantityStepper';

/** The dishes in the order, each with its own stepper and its line total. */
export function CartLines({ lines, onSetQuantity }: { lines: OrderLine[]; onSetQuantity: (itemId: string, quantity: number) => void }) {
  const { locale, currency } = useLocale();
  return (
    <ul className="m-0 flex list-none flex-col p-0" data-testid="cart-lines">
      {lines.map((line) => {
        const name = resolveLocalizedText(line.name, locale);
        return (
          <li key={line.itemId} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-outline-variant py-3 first:border-t-0 first:pt-0" data-testid={`line-${line.itemId}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center">{line.dietary ? <DietaryMarker type={line.dietary} /> : null}</span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-m3-title-medium">{name}</p>
              <p className="m-0 font-mono text-m3-body-medium tabular-nums text-on-surface-variant">{currency(line.price)}</p>
            </div>
            <QuantityStepper name={name} quantity={line.quantity} onChange={(q) => onSetQuantity(line.itemId, q)} />
            <p className="m-0 w-20 text-right font-mono text-m3-title-medium tabular-nums">{currency(line.price * line.quantity)}</p>
          </li>
        );
      })}
    </ul>
  );
}
