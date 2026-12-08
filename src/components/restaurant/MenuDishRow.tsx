'use client';

import * as React from 'react';
import Image from 'next/image';
import { EntButton, EntDialog, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale } from '@/i18n';
import { badgesToShow } from '@/lib/menu/options';
import { canOrder } from '@/lib/ordering/cart-lines';
import type { Dietary, MenuItem } from '@/lib/services/types';
import { DietaryMarker } from './DietaryMarker';
import { ComboIncludes, CustomisableHint, DishBadges, isCustomisable, OptionsSummary, useDishPrice } from './DishOptionsInfo';
import { DishMeta } from './DishMeta';

const DIET_LABEL: Record<Dietary, 'menu.vegShort' | 'menu.nonVegShort' | 'menu.eggShort'> = {
  veg: 'menu.vegShort',
  non_veg: 'menu.nonVegShort',
  egg: 'menu.eggShort',
};

/**
 * One dish as a line of a printed menu: the facts on the left, a square photo on the right when the restaurant gave one, a hairline
 * between dishes. The text comes first because it is what a guest scans (a menu cannot promise a photo for every dish, so the photo is
 * the secondary thing and sits at the right); a dish without a photo simply has no photo slot and uses the full width, rather than
 * carrying a grey placeholder that would say nothing. A photo is a button: it opens the dish large, with its description and price.
 *
 * `action` is what a guest can do with the dish where one can order (an Add button or a quantity stepper), at the right end of the price
 * line. The dietary marker, the tags ("popular", "best seller"...) and the "sold out" note are each a shape or icon plus a word, never colour alone.
 *
 * A dish with sizes or extras shows "from ₹120" when a size decides the price, and where it can be ordered a "Customisable" note (its Add button
 * opens the sheet where the guest chooses). `showOptions` is for a menu that cannot be ordered from (the Free plan): the sizes and extras are
 * listed, read-only, in the row and in the photo dialog. A combo says what it includes in one quiet line under its name. A dish is "sold out" when it is, or
 * when a part it cannot do without is (a combo whose only chips are gone): either way it has no Add button.
 */
export function MenuDishRow({
  item,
  testIdPrefix = 'dish',
  action = null,
  photoOpens = true,
  compact = false,
  nameAsHeading = true,
  showOptions = false,
}: {
  item: MenuItem;
  testIdPrefix?: string;
  action?: React.ReactNode;
  /** False draws the photo without making it a button (no dialog): for the demo phone on the home page. */
  photoOpens?: boolean;
  /** Phone sizing whatever the window's width is (the demo phone sits inside a wide page): 104px photo, 16px sides. */
  compact?: boolean;
  /** False sets the dish's name as plain text, not an h3: for the demo phone, which sits in a page with an outline of its own (the row is still named by its article). */
  nameAsHeading?: boolean;
  /** Lists the dish's sizes and extras as plain text: for a menu nobody can order from. */
  showOptions?: boolean;
}) {
  const { t, locale } = useLocale();
  const Name = nameAsHeading ? 'h3' : 'p';
  const [photoOpen, setPhotoOpen] = React.useState(false);
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const soldOut = !canOrder(item);
  const popular = item.isPopular && !soldOut;
  const hasBadges = badgesToShow(item.badges ?? [], popular).length > 0;
  const price = useDishPrice(item);
  const customisable = isCustomisable(item);

  const marker = item.dietary ? (
    <span className="inline-flex items-center gap-1">
      <DietaryMarker type={item.dietary} size={20} />
      <span className="text-m3-label-large text-on-surface-variant">{t(DIET_LABEL[item.dietary])}</span>
    </span>
  ) : null;

  return (
    <article data-testid={`${testIdPrefix}-${item.id}`} aria-label={name} className={`flex items-start gap-4 px-4 py-4 ${compact ? '' : 'm3-medium:px-6'}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {item.dietary || hasBadges ? (
          <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1">
            {marker}
            <DishBadges item={item} />
          </div>
        ) : null}

        <div className="flex flex-col gap-1">
          <Name className="m-0 text-m3-title-medium">{name}</Name>
          {description ? <p className="m-0 line-clamp-3 text-m3-body-medium text-on-surface-variant">{description}</p> : null}
          <ComboIncludes item={item} />
        </div>

        {showOptions && customisable ? <OptionsSummary item={item} testId={`${testIdPrefix}-options-${item.id}`} /> : null}

        <DishMeta item={item} />

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="m-0 font-mono text-m3-title-medium tabular-nums" data-testid="dish-price">
              {price.text}
            </p>
            {action && customisable && !soldOut ? <CustomisableHint /> : null}
            {/* A sold-out dish keeps its full contrast: the note says it, in an icon and a word, and its photo loses its colour. */}
            {soldOut ? (
              <span className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-0.5 text-m3-label-large text-on-surface">
                <EntIcon name="block" size={16} />
                {t('menu.soldOut')}
              </span>
            ) : null}
          </div>
          {action}
        </div>
      </div>

      {item.imageUrl && !photoOpens ? (
        <div className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-m3-md bg-surface-container-high" data-testid={`${testIdPrefix}-photo-${item.id}`}>
          <Image src={item.imageUrl} alt="" fill unoptimized sizes="104px" className={`object-cover ${soldOut ? 'grayscale' : ''}`} />
        </div>
      ) : null}

      {item.imageUrl && photoOpens ? (
        <>
          {/* 104px (120 from a tablet up): a fixed square, so the row does not move when the photo arrives. */}
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            aria-haspopup="dialog"
            aria-label={t('guestPortal.viewPhoto', { name })}
            data-testid={`${testIdPrefix}-photo-${item.id}`}
            className={`md-state-layer relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-m3-md border-0 bg-surface-container-high p-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${compact ? '' : 'm3-medium:h-[120px] m3-medium:w-[120px]'}`}
          >
            <Image src={item.imageUrl} alt="" fill unoptimized sizes="120px" className={`object-cover ${soldOut ? 'grayscale' : ''}`} />
          </button>
          <EntDialog
            open={photoOpen}
            onClose={() => setPhotoOpen(false)}
            title={name}
            data-testid={`${testIdPrefix}-photo-dialog`}
            actions={
              <EntButton variant="text" onClick={() => setPhotoOpen(false)} sx={{ minHeight: (theme: any) => theme.spacing(11) }} data-testid="photo-close">
                {t('common.close')}
              </EntButton>
            }
          >
            <div className="flex flex-col gap-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-m3-lg bg-surface-container-high">
                <Image src={item.imageUrl} alt={name} fill unoptimized sizes="(min-width: 600px) 520px, 100vw" className={`object-cover ${soldOut ? 'grayscale' : ''}`} />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {marker}
                <p className="m-0 font-mono text-m3-title-medium tabular-nums text-on-surface">{price.text}</p>
              </div>
              {description ? <p className="m-0 text-m3-body-large text-on-surface">{description}</p> : null}
              <ComboIncludes item={item} className="m-0 break-words text-m3-body-large text-on-surface-variant" />
              {showOptions && customisable ? <OptionsSummary item={item} testId={`${testIdPrefix}-photo-options-${item.id}`} /> : null}
            </div>
          </EntDialog>
        </>
      ) : null}
    </article>
  );
}
