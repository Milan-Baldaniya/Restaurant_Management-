'use client';

import Image from 'next/image';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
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
  const { t, locale, currency } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);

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
          {item.isPopular && item.isAvailable ? (
            <span className="ml-auto rounded-m3-sm bg-tertiary-container px-2 py-0.5 text-m3-label-medium text-on-tertiary-container">
              {t('menu.popular')}
            </span>
          ) : null}
        </div>

        {/* A sold-out dish is marked by its badge and by having no button. Dimming the whole card would take its text below the
            contrast minimum, so it keeps full contrast instead. */}
        <h3 className="m-0 line-clamp-2 text-m3-title-medium">{name}</h3>
        {description ? <p className="m-0 line-clamp-2 text-m3-body-medium text-on-surface-variant">{description}</p> : null}
        <DishMeta item={item} />

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="m-0 font-mono text-m3-title-medium tabular-nums">{currency(item.price)}</p>
          {!item.isAvailable ? (
            <span className="rounded-m3-sm bg-error-container px-3 py-2 text-m3-label-large text-on-error-container">{t('menu.soldOut')}</span>
          ) : quantity > 0 ? (
            <QuantityStepper name={name} quantity={quantity} onChange={onSetQuantity} />
          ) : (
            <AddButton name={name} onAdd={onAdd} />
          )}
        </div>
      </div>
    </article>
  );
}
