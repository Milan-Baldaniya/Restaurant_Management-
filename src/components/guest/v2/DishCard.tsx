'use client';

import { resolveLocalizedText, useLocale } from '@/i18n';
import { canOrder, comboSummary } from '@/lib/ordering/cart-lines';
import type { MenuItem } from '@/lib/services/types';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { ComboIncludes, optionsOf, useDishPrice } from '@/components/restaurant/DishOptionsInfo';
import { FOCUS_RING } from './layout';
import { cardTag } from './menu-model';
import { PlateImage } from './PlateImage';
import { ThinIcon } from './ThinIcon';

/** The tile width from which the status word is drawn beside the mark and the price: a short price ("₹260"), a four-digit one ("₹1,250"), a "from" price ("from ₹250"). */
const WORD_FROM = { short: '@[134px]/tile:not-sr-only', mid: '@[148px]/tile:not-sr-only', long: '@[166px]/tile:not-sr-only' } as const;

/**
 * One dish of the new menu, built to the reference (docs/menu/guest-v2-spec.md, section 1): a deep tile with a faint pattern and the plate on it, and under the tile,
 * on the cream, the name, two lines of description and a small arrow. There is nothing to press on the card but the card: no "+", no pill, no quantity (the dish
 * is ordered in its drawer).
 *
 * The tile is 148 : 173 whatever the column count. Its top row (8 px from the top, 12 px from the sides, 28 px high) holds the status word ("Available" or "Sold out")
 * with the veg / non-veg mark in a small cream chip beside it, and the price at the right ("from ₹250" when a required size decides it). The plate is a square 8 px from
 * the sides and 12 px from the bottom (89 percent of the tile), so it overlaps the top row's lower edge as in the reference; the row is drawn above it. A sold-out
 * dish keeps its deep tile, its plate goes grey and the status word says "Sold out". When the tile is too narrow for the word beside the mark and the price (a phone's
 * two columns with a "from" price), the word stays for screen readers and gives up its place on the screen (the widths are in `WORD_FROM`); the sold-out grey plate says it as well.
 *
 * The whole card is one button that opens the dish (`${prefix}-photo-<id>`, an empty button laid over the card), so the name, the description and the tile open it just
 * as the plate does and screen readers meet one control, not three. Its focus ring is drawn round the card. A combo says what it includes where the description would be.
 */
export function DishCard({
  item,
  prefix = 'dish',
  categoryIcon,
  priority,
  onOpen,
  quietPopular = false,
}: {
  item: MenuItem;
  /** The test id prefix of the card (`dish`). */
  prefix?: string;
  categoryIcon: string;
  /** The first plates on the screen load at once. */
  priority: boolean;
  onOpen: (item: MenuItem) => void;
  /** On the Popular page: leave out the "Popular" line. */
  quietPopular?: boolean;
}) {
  const { t, locale } = useLocale();
  const name = resolveLocalizedText(item.name, locale);
  const description = resolveLocalizedText(item.description, locale);
  const soldOut = !canOrder(item);
  const price = useDishPrice(item);
  const shownTag = soldOut ? null : cardTag(item);
  // On the Popular page every dish is popular: the line would say it again and again.
  const tag = quietPopular && shownTag?.badge === 'popular' ? null : shownTag;
  const summary = comboSummary({ options: optionsOf(item) });
  const includes = summary !== null && summary.included.length + summary.choose.length > 0;

  // The word shows from this tile width up, by how wide the price is (the row is 24 px narrower than the tile: the word, the mark and the price must fit side by side).
  const wordFrom = price.text.length <= 4 ? WORD_FROM.short : price.text.length <= 6 ? WORD_FROM.mid : WORD_FROM.long;

  return (
    <article data-testid={`${prefix}-${item.id}`} aria-label={name} className="relative isolate flex h-full min-w-0 flex-col text-[color:var(--menu-ink)]">
      {/* The whole card is this one button (z-1, over everything below it). The card is its own stacking context (`isolate`), so this z-index never lifts it over the sticky band. */}
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-haspopup="dialog"
        aria-label={t('guestMenuV2.viewDish', { name })}
        data-testid={`${prefix}-photo-${item.id}`}
        className={`md-state-layer !absolute inset-0 z-[1] cursor-pointer rounded-m3-sm border-0 bg-transparent p-0 text-[color:var(--menu-ink)] ${FOCUS_RING}`}
      />

      <div
        data-testid={`${prefix}-tile-${item.id}`}
        className="@container/tile relative aspect-[148/173] w-full overflow-hidden rounded-m3-sm bg-[var(--menu-deep)] bg-[image:var(--menu-pattern)]"
      >
        <div className="absolute inset-x-2 bottom-3 aspect-square">
          <PlateImage
            src={item.imageUrl}
            icon={categoryIcon}
            sizes="(min-width: 840px) 240px, (min-width: 600px) 210px, 160px"
            priority={priority}
            dimmed={soldOut}
          />
        </div>
        {/* After the plate in the markup, so it is drawn above it where they overlap; the card's button is above both. */}
        <div className="absolute inset-x-3 top-2 flex h-7 items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <span
              data-testid={soldOut ? `${prefix}-sold-out-${item.id}` : `${prefix}-available-${item.id}`}
              className={`sr-only ${wordFrom} text-m3-label-medium text-[color:var(--menu-on-deep)]`}
            >
              {soldOut ? t('menu.soldOut') : t('guestMenuV2.available')}
            </span>
            {item.dietary ? (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-m3-xs bg-[var(--menu-ground)]">
                <DietaryMarker type={item.dietary} size={16} />
              </span>
            ) : null}
          </div>
          <p className="m-0 shrink-0 text-end text-m3-title-small font-semibold tabular-nums text-[color:var(--menu-on-deep)]" data-testid="dish-price">
            {price.text}
          </p>
        </div>
      </div>

      {/* Under the tile, 10 px below it: the tag (a quiet line), the name, the description and the arrow. */}
      <div className="mt-2.5 flex min-w-0 flex-1 flex-col">
        {tag ? (
          <p data-testid={`badge-${tag.badge}`} className="m-0 line-clamp-1 break-words text-m3-label-medium text-[color:var(--menu-accent)]">
            {t(tag.key)}
          </p>
        ) : null}
        <h3 className="m-0 line-clamp-2 break-words text-m3-title-large text-[color:var(--menu-ink)]">{name}</h3>
        <div className="mt-1 flex items-end gap-2">
          {includes ? (
            <ComboIncludes item={item} className="m-0 min-h-8 min-w-0 flex-1 line-clamp-2 break-words text-m3-body-small text-[color:var(--menu-ink-muted)]" />
          ) : (
            <p className="m-0 min-h-8 min-w-0 flex-1 line-clamp-2 break-words text-m3-body-small text-[color:var(--menu-ink-muted)]">{description}</p>
          )}
          <ThinIcon name="arrow_forward" size={20} color="var(--menu-accent)" className="mb-0.5" data-testid="card-arrow" />
        </div>
      </div>
    </article>
  );
}
