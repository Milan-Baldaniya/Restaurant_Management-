'use client';

import { resolveLocalizedText, useLocale } from '@/i18n';
import { lineOptionsText } from '@/lib/ordering/cart-lines';
import type { OrderLine } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { LineOptions } from './LineOptions';
import { QuantityStepper } from './QuantityStepper';

/**
 * The dishes in the order, each with its own stepper and its line total. A line is one dish with one set of choices: a Half and a Full of the
 * same dish are two lines, each with its own quantity (`onSetQuantity` gets the line's id, which is the dish id for a dish without options).
 */
export function CartLines({ lines, onSetQuantity }: { lines: OrderLine[]; onSetQuantity: (lineId: string, quantity: number) => void }) {
  const { locale, currency } = useLocale();
  return (
    <ul className="m-0 flex list-none flex-col p-0" data-testid="cart-lines">
      {lines.map((line) => {
        const name = resolveLocalizedText(line.name, locale);
        // The stepper's buttons name the line they change, so two lines of one dish are not both "Increase quantity of Thali".
        const choices = lineOptionsText(line.options, locale);
        const label = choices ? `${name} (${choices})` : name;
        return (
          <li key={line.itemId} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-outline-variant py-3 first:border-t-0 first:pt-0" data-testid={`line-${line.itemId}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center">{line.dietary ? <DietaryMarker type={line.dietary} /> : null}</span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-m3-title-medium">{name}</p>
              <LineOptions options={line.options} />
              <p className="m-0 font-mono text-m3-body-medium tabular-nums text-on-surface-variant">{currency(line.price)}</p>
            </div>
            <QuantityStepper name={label} quantity={line.quantity} onChange={(q) => onSetQuantity(line.itemId, q)} />
            <p className="m-0 w-20 text-right font-mono text-m3-title-medium tabular-nums">{currency(line.price * line.quantity)}</p>
          </li>
        );
      })}
    </ul>
  );
}
