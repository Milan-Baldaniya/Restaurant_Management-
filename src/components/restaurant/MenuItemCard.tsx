'use client';

import Image from 'next/image';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { badgesToShow } from '@/lib/menu/options';
import { canOrder } from '@/lib/ordering/cart-lines';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { ComboIncludes, CustomisableHint, DishBadges, isCustomisable, useDishPrice } from './DishOptionsInfo';
import { DishMeta } from './DishMeta';
import { AddButton, QuantityStepper } from './QuantityStepper';

const DIET_LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

/**
 * One dish. No photo means no image area at all (a grey placeholder on every card would be filler); a photo gets a 4:3 slot.
 * The dietary marker is a shape plus a word, never colour alone.
 *
 * A dish with options (sizes, extras) is never added at once: `onAdd` and the stepper's plus are expected to open the option sheet, so the card says
 * so (the buttons announce a dialog) and shows "Customisable", with "from ₹X" when a size decides the price. `quantity` is the total over all its lines.
 * A combo says what it includes in one quiet line; a dish is "sold out" when it is, or when a part it cannot do without is (no Add button either way).
 */
export function MenuItemCard({
  item,
  quantity,
  onAdd,
  onSetQuantity,
  testIdPrefix = 'dish',
}: {
  item: MenuItem;
  quantity: number;
  onAdd: () => void;
  onSetQuantity: (quantity: number) => void;
  testIdPrefix?: string;
}) {
  const { t, locale } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const customisable = isCustomisable(item);
  const price = useDishPrice(item);
  const soldOut = !canOrder(item);
  const hasBadges = badgesToShow(item.badges ?? [], item.isPopular && !soldOut).length > 0;

  return (
    <article
      data-testid={`${testIdPrefix}-${item.id}`}
      aria-label={name}
      className="flex flex-col overflow-hidden rounded-m3-lg border border-outline-variant bg-surface-container-low"
    >
      {item.imageUrl ? (
        <div className="relative aspect-[4/3] w-full bg-surface-container-high">
          <Image src={item.imageUrl} alt="" fill unoptimized className="object-cover" sizes="(min-width: 1200px) 28rem, 100vw" />
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex min-h-6 items-center gap-2">
          {item.dietary ? (
            <>
              <DietaryMarker type={item.dietary} size={20} />
              <span className="text-m3-label-medium text-on-surface-variant">{t(DIET_LABEL[item.dietary])}</span>
            </>
          ) : null}
          {hasBadges ? (
            <span className="ml-auto flex flex-wrap items-center justify-end gap-1">
              <DishBadges item={item} variant="card" />
            </span>
          ) : null}
        </div>

        {/* A sold-out dish is marked by its badge and by having no button. Dimming the whole card would take its text below the
            contrast minimum, so it keeps full contrast instead. */}
        <h3 className="m-0 line-clamp-2 text-m3-title-medium">{name}</h3>
        {description ? <p className="m-0 line-clamp-2 text-m3-body-medium text-on-surface-variant">{description}</p> : null}
        <ComboIncludes item={item} />
        <DishMeta item={item} />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="m-0 font-mono text-m3-title-medium tabular-nums" data-testid="dish-price">
              {price.text}
            </p>
            {customisable && !soldOut ? <CustomisableHint /> : null}
          </div>
          {soldOut ? (
            <span className="rounded-m3-sm bg-error-container px-3 py-2 text-m3-label-large text-on-error-container">{t('menu.soldOut')}</span>
          ) : quantity > 0 ? (
            <QuantityStepper name={name} quantity={quantity} onChange={onSetQuantity} plusOpensSheet={customisable} />
          ) : (
            <AddButton name={name} onAdd={onAdd} opensSheet={customisable} />
          )}
        </div>
      </div>
    </article>
  );
}
