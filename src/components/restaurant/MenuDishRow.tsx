'use client';

import Image from 'next/image';
import { EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { DishMeta } from './DishMeta';

const DIET_LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

/**
 * One dish as a line on a printed menu: the facts on the left, a small photo on the right when there is one, a hairline between
 * dishes instead of a box around each. Read-only by design (the free plan's menu has nothing to add to). The dietary marker, the
 * "popular" and "sold out" notes are each a shape or icon plus a word, never colour alone.
 */
export function MenuDishRow({ item, testIdPrefix = 'dish' }: { item: MenuItem; testIdPrefix?: string }) {
  const { t, locale, currency } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const popular = item.isPopular && item.isAvailable;

  return (
    <article data-testid={`${testIdPrefix}-${item.id}`} aria-label={name} className="flex items-start gap-4 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {item.dietary || popular ? (
          <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1">
            {item.dietary ? (
              <span className="inline-flex items-center gap-1">
                <DietaryMarker type={item.dietary} size={20} />
                <span className="text-m3-label-large text-on-surface-variant">{t(DIET_LABEL[item.dietary])}</span>
              </span>
            ) : null}
            {popular ? (
              <span className="inline-flex items-center gap-1 rounded-m3-sm bg-secondary-container px-2 py-0.5 text-m3-label-large text-on-secondary-container">
                <EntIcon name="star" size={16} fill={1} />
                {t('menu.popular')}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-m3-title-medium">{name}</h3>
          {description ? <p className="m-0 line-clamp-3 text-m3-body-medium text-on-surface-variant">{description}</p> : null}
        </div>

        <DishMeta item={item} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="m-0 font-mono text-m3-title-medium tabular-nums">{currency(item.price)}</p>
          {/* A sold-out dish keeps its full contrast: the note says it, in an icon and a word, and its photo loses its colour. */}
          {!item.isAvailable ? (
            <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-0.5 text-m3-label-large text-on-surface">
              <EntIcon name="block" size={16} />
              {t('menu.soldOut')}
            </span>
          ) : null}
        </div>
      </div>

      {item.imageUrl ? (
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-m3-md bg-surface-container-high m3-medium:h-28 m3-medium:w-28">
          <Image src={item.imageUrl} alt="" fill unoptimized sizes="112px" className={`object-cover ${item.isAvailable ? '' : 'grayscale'}`} />
        </div>
      ) : null}
    </article>
  );
}
