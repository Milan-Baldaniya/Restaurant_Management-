'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { MAX_QUANTITY, MIN_QUANTITY } from './DishSheetModel';

// The deep bar at the foot of the dish sheet (docs/menu/guest-v2-spec.md, section 3 item 8): the price large, the quantity pill and the Add pill. It is the one
// place the sheet is `primary`; the option controls above it stay on light surfaces because radio buttons and checkboxes are drawn in `primary` (decision M-22).
// Pills are plain buttons with the library's state layer: the Ent buttons paint their own container and label, and here the pill is `on-primary` with a
// `primary` label, the inverse of a filled button.

const FOCUS = 'focus-visible:outline-on-primary';

const stepButton = `md-state-layer inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-m3-full border-0 bg-transparent p-0 text-on-primary disabled:cursor-not-allowed disabled:text-on-primary/[0.38] ${FOCUS}`;

/** What the Add pill is for: the dish's name (for the pill's labels), the quantity, and what the Add pill says and whether it works. */
export interface ActionBarOrder {
  name: string;
  quantity: number;
  /** The plus and the minus say how far to move (+1, -1), not where to: two quick taps must both count, so the receiver steps from its own latest value. */
  onStep: (delta: number) => void;
  /** "Add · ₹860", or just "Add" while it cannot be added. */
  addLabel: string;
  canAdd: boolean;
  onAdd: () => void;
  /** The reason the Add pill is off, in words, above it; `testId` says which kind it is (`option-missing`, `option-blocked`). */
  note: { testId: string; text: string } | null;
}

/**
 * `order` absent is the read-only bar of a menu nobody can order from: the price and nothing else, no pill and no Add. `priceText` is what the sheet decided
 * ("₹430", "from ₹250"); `eachText` sits under it when more than one portion is chosen ("each"), because the Add pill then holds the total.
 */
export function ActionBar({ priceText, eachText, order }: { priceText: string; eachText?: string | null; order?: ActionBarOrder }) {
  const { t, number } = useLocale();
  return (
    <div
      data-testid="sheet-action-bar"
      data-read-only={order ? 'false' : 'true'}
      className="shrink-0 rounded-t-m3-xl bg-primary px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 text-on-primary"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="m-0 break-words font-mono text-m3-headline-medium tabular-nums" data-testid="sheet-price">
            <span className="sr-only">{t('guestDishSheet.price')}: </span>
            {priceText}
          </p>
          {eachText ? (
            <p className="m-0 text-m3-label-large" data-testid="sheet-each">
              {eachText}
            </p>
          ) : null}
        </div>
        {order ? (
          <div role="group" aria-label={t('guestDishSheet.quantityGroup', { name: order.name })} data-testid="sheet-stepper" className="inline-flex shrink-0 items-center rounded-m3-full border border-on-primary">
            <button
              type="button"
              disabled={order.quantity <= MIN_QUANTITY}
              onClick={() => order.onStep(-1)}
              aria-label={t('menu.decrease', { name: order.name })}
              data-testid="sheet-decrease"
              className={stepButton}
            >
              <EntIcon name="remove" size={24} />
            </button>
            <span className="min-w-10 text-center font-mono text-m3-title-medium tabular-nums" aria-live="polite" data-testid="sheet-quantity">
              {number(order.quantity)}
            </span>
            <button
              type="button"
              disabled={order.quantity >= MAX_QUANTITY}
              onClick={() => order.onStep(1)}
              aria-label={t('menu.increase', { name: order.name })}
              data-testid="sheet-increase"
              className={stepButton}
            >
              <EntIcon name="add" size={24} />
            </button>
          </div>
        ) : null}
      </div>

      {order ? (
        <>
          {/* The live region is always there, so a reader hears the reason arrive and go. */}
          <div aria-live="polite" className={order.note ? 'mt-3' : ''}>
            {order.note ? (
              <p className="m-0 break-words text-m3-body-medium" data-testid={order.note.testId}>
                {order.note.text}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            disabled={!order.canAdd}
            onClick={order.onAdd}
            data-testid="option-add"
            className={`md-state-layer mt-3 flex min-h-14 w-full items-center justify-center rounded-m3-full border-0 bg-on-primary px-6 py-2 text-center text-m3-title-medium text-primary disabled:cursor-not-allowed disabled:bg-on-primary/[0.12] disabled:text-on-primary/[0.38] ${FOCUS}`}
          >
            {order.addLabel}
          </button>
        </>
      ) : null}
    </div>
  );
}
