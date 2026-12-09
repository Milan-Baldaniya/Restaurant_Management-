'use client';

import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { canOrder, comboSummary } from '@/lib/ordering/cart-lines';
import type { MenuItem } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { ComboIncludes, optionsOf, useDishPrice } from '@/components/restaurant/DishOptionsInfo';
import { QuantityStepper } from '@/components/restaurant/QuantityStepper';
import { canQuickAdd, cardTag } from './menu-model';
import { PlateImage } from './PlateImage';

/** What a card can do where guests order. A Free menu passes null: its cards only show the dish. */
export interface CardOrdering {
  /** How many of the dish are in the order, over all its lines. */
  quantityOf: (menuItemId: string) => number;
  /** The round "+": adds the dish at once, or opens its sheet when it has a required choice or is a combo (`canQuickAdd`). */
  add: (item: MenuItem) => void;
  /** The pill's minus and plus: the total quantity the guest asked for. */
  change: (item: MenuItem, quantity: number) => void;
}

/** The round "+" of a card: 44 px, tonal, the dish's name in its accessible name. A dish that opens its sheet says so (assistive technology is told a dialog opens). */
function QuickAdd({ name, onAdd, opensSheet }: { name: string; onAdd: () => void; opensSheet: boolean }) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      onClick={onAdd}
      data-testid="add"
      aria-label={t('menu.addLabel', { name })}
      aria-haspopup={opensSheet ? 'dialog' : undefined}
      className="md-state-layer pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0 bg-secondary-container p-0 text-on-secondary-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      <EntIcon name="add" size={24} />
    </button>
  );
}

/**
 * One dish of the new menu: a tile in the restaurant's `primary` with the plate on it, and under the tile the name, the description and the way to order it.
 *
 * The tile's top row has the veg / non-veg mark in a small `surface` chip, the dish's first tag beside it and the price at the right ("from ₹250" when a required size
 * decides it); under it the plate, a circle (`PlateImage`: the picture, or the category's icon on `primary-container` when there is none). Under the tile: the name
 * (two lines, kept as tall as two so the cards of a row line up), and one row of 48 px (the pill's height) that holds the description (two lines) with the round "+" at its right, or, once the
 * dish is in the order, the quantity pill in the same place (the plus stays under the guest's thumb; the description gives way). A combo says what it includes where the
 * description would be.
 *
 * The whole card is one button that opens the dish's sheet (`${prefix}-photo-<id>`, an empty button laid over the card; the "+" and the pill sit above it), so the
 * name and the tile open it just as the plate does and screen readers meet one control, not three. A sold-out dish (or one a part of which is sold out) has a neutral tile,
 * a grey plate with "Sold out" on it and nothing to press but the card; its text keeps full contrast. `ordering` null is a menu nobody can order from.
 */
export function DishCard({
  item,
  prefix,
  categoryIcon,
  priority,
  ordering,
  onOpen,
}: {
  item: MenuItem;
  /** `dish` in a category, `popular` in the Popular section (the same dish is on the page twice, and test ids must stay unique). */
  prefix: 'dish' | 'popular';
  categoryIcon: string;
  /** The first plates on the screen load at once. */
  priority: boolean;
  ordering: CardOrdering | null;
  onOpen: (item: MenuItem) => void;
}) {
  const { t, locale } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const soldOut = !canOrder(item);
  const price = useDishPrice(item);
  const tag = soldOut ? null : cardTag(item);
  const summary = comboSummary({ options: optionsOf(item) });
  const includes = summary !== null && summary.included.length + summary.choose.length > 0;
  const quantity = ordering ? ordering.quantityOf(item.id) : 0;
  const quick = canQuickAdd(item);
  const canAdd = ordering !== null && !soldOut;

  return (
    <article data-testid={`${prefix}-${item.id}`} aria-label={name} className="relative isolate flex min-w-0 flex-col gap-2 text-on-surface">
      {/* The whole card is this one button, first in the order a keyboard meets it; the "+" and the pill (z-10) sit above it. The card is its own stacking context (`isolate`), so these z-indexes never lift a card over the sticky band. */}
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-haspopup="dialog"
        aria-label={t('guestMenuV2.viewDish', { name })}
        data-testid={`${prefix}-photo-${item.id}`}
        className="md-state-layer !absolute inset-0 z-[1] rounded-m3-md border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
      />
      <div data-testid={`${prefix}-tile-${item.id}`} className={`rounded-m3-md p-3 ${soldOut ? 'bg-surface-container-highest text-on-surface' : 'bg-primary text-on-primary'}`}>
        <div className="flex min-h-7 items-center gap-2">
          {item.dietary ? (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-m3-sm bg-surface">
              <DietaryMarker type={item.dietary} size={20} />
            </span>
          ) : null}
          <p className="m-0 ms-auto shrink-0 text-end text-m3-title-medium tabular-nums" data-testid="dish-price">
            {price.text}
          </p>
        </div>
        <div className="relative mt-2">
          <PlateImage
            src={item.imageUrl}
            icon={categoryIcon}
            sizes="(min-width: 1024px) 200px, (min-width: 600px) 220px, 160px"
            priority={priority}
            dimmed={soldOut}
            className={soldOut ? '!bg-surface-container !text-on-surface-variant' : ''}
          />
          {soldOut ? (
            <span className="absolute inset-0 flex items-center justify-center p-2" data-testid={`${prefix}-sold-out-${item.id}`}>
              <span className="rounded-m3-sm bg-surface px-3 py-1 text-center text-m3-label-large text-on-surface">{t('menu.soldOut')}</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* The tag is a line of its own above the name: on a phone the tile has no room for a tag beside the diet mark and the price, and a tag cut to "Chef's..." says nothing. */}
      {tag ? (
        <p data-testid={`badge-${tag.badge}`} className="m-0 -mb-1 break-words text-m3-label-medium text-primary">
          {t(tag.key)}
        </p>
      ) : null}
      <h3 className="m-0 line-clamp-2 min-h-[calc(2*var(--md-sys-typescale-title-medium-line-height))] break-words text-m3-title-medium">{name}</h3>

      {/* The row is as tall as the buttons whatever it holds, so adding a dish moves nothing. Taps on its words fall through to the card's button beneath it; only the "+" and the pill take a tap themselves. */}
      <div className={`pointer-events-none relative z-10 flex items-start gap-2 ${ordering ? 'min-h-12' : ''}`}>
        {canAdd && quantity > 0 ? (
          <div className="pointer-events-auto ms-auto">
            <QuantityStepper name={name} quantity={quantity} onChange={(q) => ordering.change(item, q)} plusOpensSheet={!quick} />
          </div>
        ) : (
          <>
            {includes ? (
              <ComboIncludes item={item} className="m-0 min-w-0 flex-1 line-clamp-2 break-words text-m3-body-small text-on-surface-variant" />
            ) : (
              <p className="m-0 min-w-0 flex-1 line-clamp-2 break-words text-m3-body-small text-on-surface-variant">{description}</p>
            )}
            {canAdd ? <QuickAdd name={name} onAdd={() => ordering.add(item)} opensSheet={!quick} /> : null}
          </>
        )}
      </div>
    </article>
  );
}
