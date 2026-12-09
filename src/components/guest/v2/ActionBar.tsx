'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { MAX_QUANTITY, MIN_QUANTITY } from './DishSheetModel';

// The action row at the foot of the dish drawer's deep panel (docs/menu/guest-v2-spec.md section 3, CONTRACT-F lane F2): the price large at the right, then the
// quantity pill (outlined, minus, the number, plus) at the left and the filled Order pill at the right. It is sticky at the bottom of the scroll area and paints the
// panel's own ground and pattern, so the price and Order are always in view. Everything here reads the menu's variables (`--menu-*`, set on the drawer's paper); the
// pill is cream on the deep colour and the Order pill is the inverse, cream filled with deep text. Pills are plain buttons with the library's state layer.

// EntIcon's `light` prop draws the thin line glyphs (weight 300); its type declaration does not list it yet, so it goes in as a spread.
const THIN = { light: true } as const;

const FOCUS = 'focus-visible:outline-[color:var(--menu-on-deep)]';

const stepButton = `md-state-layer inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-m3-full border-0 bg-transparent p-0 text-[color:var(--menu-on-deep)] disabled:cursor-not-allowed disabled:opacity-[0.38] ${FOCUS}`;

// A disabled pill is M3's 12 percent fill with 38 percent text, mixed from the same cream (the variables hold hex values, so the mix is made in CSS).
const DISABLED_FILL = 'disabled:bg-[color:color-mix(in_srgb,var(--menu-on-deep)_12%,transparent)]';
const DISABLED_TEXT = 'disabled:text-[color:color-mix(in_srgb,var(--menu-on-deep)_38%,transparent)]';

/** What the Order pill is for: the dish's name (for the pill's labels), the quantity, and what the Order pill says and whether it works. */
export interface ActionBarOrder {
  name: string;
  quantity: number;
  /** The plus and the minus say how far to move (+1, -1), not where to: two quick taps must both count, so the receiver steps from its own latest value. */
  onStep: (delta: number) => void;
  /** "Order · ₹860", or just "Order" while it cannot be ordered. */
  addLabel: string;
  canAdd: boolean;
  onAdd: () => void;
  /** The reason the Order pill is off, in words, above it; `testId` says which kind it is (`option-missing`, `option-blocked`). */
  note: { testId: string; text: string } | null;
}

/**
 * `order` absent is the read-only row of a menu nobody can order from: the price and nothing else, no pill and no Order. `priceText` is what the drawer decided
 * ("₹430", "from ₹250"); `eachText` sits under it when more than one portion is chosen ("each"), because the Order pill then holds the total.
 */
export function ActionBar({ priceText, eachText, order }: { priceText: string; eachText?: string | null; order?: ActionBarOrder }) {
  const { t, number } = useLocale();
  return (
    <div
      data-testid="sheet-action-bar"
      data-read-only={order ? 'false' : 'true'}
      // Both this row and the panel anchor the pattern at their bottom right corner, so the lattice runs on across the join when the row is at rest at the panel's foot.
      className="sticky bottom-0 z-sticky mt-auto flex shrink-0 flex-col gap-3 bg-[color:var(--menu-deep)] bg-[image:var(--menu-pattern)] bg-right-bottom px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 text-[color:var(--menu-on-deep)] m3-medium:px-6 m3-medium:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex flex-col items-end">
        <p className="m-0 max-w-full break-words text-end text-m3-headline-large tabular-nums" data-testid="sheet-price">
          <span className="sr-only">{t('guestDishSheet.price')}: </span>
          {priceText}
        </p>
        {eachText ? (
          <p className="m-0 text-end text-m3-label-large text-[color:var(--menu-on-deep-muted)]" data-testid="sheet-each">
            {eachText}
          </p>
        ) : null}
      </div>

      {order ? (
        <>
          {/* The live region is always there, so a reader hears the reason arrive and go; empty, it takes no room (the negative margin takes back its share of the gap). */}
          <div aria-live="polite" className="empty:-mt-3">
            {order.note ? (
              <p className="m-0 break-words text-m3-body-medium text-[color:var(--menu-on-deep)]" data-testid={order.note.testId}>
                {order.note.text}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label={t('guestDishSheet.quantityGroup', { name: order.name })}
              data-testid="sheet-stepper"
              className="inline-flex h-11 shrink-0 items-center rounded-m3-full shadow-[inset_0_0_0_1px_var(--menu-on-deep)]"
            >
              <button
                type="button"
                disabled={order.quantity <= MIN_QUANTITY}
                onClick={() => order.onStep(-1)}
                aria-label={t('menu.decrease', { name: order.name })}
                data-testid="sheet-decrease"
                className={stepButton}
              >
                <EntIcon name="remove" size={24} {...THIN} />
              </button>
              <span className="min-w-10 text-center text-m3-title-medium tabular-nums" aria-live="polite" data-testid="sheet-quantity">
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
                <EntIcon name="add" size={24} {...THIN} />
              </button>
            </div>

            <button
              type="button"
              disabled={!order.canAdd}
              onClick={order.onAdd}
              data-testid="option-add"
              className={`md-state-layer flex min-h-12 min-w-[9.5rem] flex-1 items-center justify-center break-words rounded-m3-full border-0 bg-[color:var(--menu-on-deep)] px-5 py-2 text-center text-m3-title-medium text-[color:var(--menu-deep)] disabled:cursor-not-allowed ${DISABLED_FILL} ${DISABLED_TEXT} ${FOCUS}`}
            >
              {order.addLabel}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
