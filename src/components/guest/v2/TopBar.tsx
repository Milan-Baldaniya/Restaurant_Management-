'use client';

import * as React from 'react';
import Link from 'next/link';
import { useLocale } from '@/i18n';
import { FLAGS } from '@/lib/flags';
import type { GuestEntry } from '@/lib/guest-session';
import { useTableKnown } from '../GuestBootstrap';
import { FOCUS_RING, ICON_BUTTON, PAGE_X } from './layout';
import { GuestImg } from './GuestImg';
import { MoreMenu } from './MoreMenu';
import { ThinIcon } from './ThinIcon';

/** The hairline the menu draws round its own controls (the search field has it too): the ink at 30%. */
const HAIRLINE = 'border border-solid border-[color:color-mix(in_srgb,var(--menu-ink)_30%,transparent)]';

/**
 * The restaurant's sign: its logo, as large as the bar allows, on a plate of the menu's raised ground so a logo drawn for a light page (or a transparent one) reads in the dark
 * theme too. Logos are of every shape (a wordmark 5:1, a badge 1.2:1, a tall one), so the plate has a fixed height and takes the logo's own width (it hugs the logo, up to the
 * width of the page): the logo is fitted, never cropped, never stretched, and a small logo is not lost in a big empty box. Until the picture arrives the plate keeps a minimum width.
 * A restaurant with no logo (or one that does not load) is written out instead: its name in the brand's serif on the menu's deep colour. The name is also the page's one
 * heading: written on the plate when there is no logo, and read aloud (not drawn) when the logo carries it.
 */
function BrandPlate({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [failed, setFailed] = React.useState(false);
  const showLogo = Boolean(logoUrl) && !failed;
  const plate = 'inline-flex max-w-[calc(100vw-3rem)] items-center justify-center overflow-hidden rounded-m3-xl m3-medium:max-w-[26rem]';

  if (showLogo && logoUrl) {
    return (
      <div data-testid="restaurant-brand" className={`${plate} h-20 min-w-[8rem] bg-[var(--menu-ground-raised)] px-4 ${HAIRLINE} m3-medium:h-24 m3-medium:px-5`}>
        <h1 className="sr-only">{name}</h1>
        {/* The small file of the same logo (640 px wide) serves a 2x screen at this size; the original is the fall-back. Decorative: the heading carries the name. */}
        <GuestImg
          src={logoUrl}
          alt=""
          priority
          thumb={FLAGS.GUEST_THUMBS ? undefined : false}
          sizes="(min-width: 600px) 320px, 240px"
          data-testid="restaurant-logo"
          className="h-16 w-auto max-w-full object-contain m3-medium:h-20"
          onFailed={() => setFailed(true)}
        />
      </div>
    );
  }
  return (
    <div
      data-testid="restaurant-logo"
      className={`${plate} min-h-14 bg-[var(--menu-deep)] bg-[image:var(--menu-pattern)] px-5 py-3 text-[color:var(--menu-on-deep)] m3-medium:min-h-20`}
    >
      <h1 data-testid="restaurant-brand" className="m-0 line-clamp-2 min-w-0 break-words text-center font-[family-name:var(--md-ref-typeface-brand)] text-m3-title-large m3-medium:text-m3-headline-small">
        {name}
      </h1>
    </div>
  );
}

/**
 * The bar at the top of the menu (docs/menu/guest-v2-spec.md; not sticky). Two rows on a phone, one from 600 px:
 *
 *   toolbar:  the table the guest sits at (or "Parcel"), then "Rate us", the cart and the three-dot menu
 *   sign:     the restaurant's logo, large (BrandPlate); no name written beside it
 *
 * "Rate us" is a labelled button: a bare star was not understood. The cart (where the restaurant takes orders) is a link with a red badge that counts the dishes; the three-dot
 * menu holds the language, the theme, Call waiter and My orders. A Free restaurant has no table, no cart and no orders: its toolbar is "Rate us" and the menu. The table line
 * keeps its place while the table of a server-drawn page is still unknown, so nothing moves when it arrives.
 *
 * Reading order is the document's order (the sign with the heading first, then the controls); on a phone the toolbar is drawn above the sign, so the controls stay at the top
 * edge where the thumb expects them. The row of icons is pulled out by the icon's own padding so the glyphs line up with the right edge of the page below.
 */
export function TopBar({
  entry,
  ordering,
  widthClass,
  cartCount,
  cartHref,
  onRateUs,
  rated = null,
}: {
  entry: GuestEntry;
  ordering: boolean;
  /** The class of the page's column (its maximum width and centring). */
  widthClass: string;
  cartCount: number;
  cartHref: string;
  /** Opens the rating sheet from the "Rate us" button. Missing: the restaurant has no reviews on. */
  onRateUs?: () => void;
  /** The stars this device already gave (1 to 5): the button then says so, and still opens the sheet to change it. */
  rated?: number | null;
}) {
  const { t, number } = useLocale();
  const { restaurant, table } = entry;
  // No table in the link means takeaway. On a page the server drew at /menu the table is not known until the browser has read it from storage: the chip keeps its place and
  // says nothing meanwhile (a "Parcel" that becomes "Table 5" would be wrong for a moment).
  const tableKnown = useTableKnown();
  const tableLine = !table || table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: table.number });
  const cartLabel = cartCount > 0 ? `${t('guestMenuV2.cart')}, ${cartCount === 1 ? t('cart.itemOne') : t('cart.itemMany', { count: cartCount })}` : t('guestMenuV2.cart');

  return (
    <header data-testid="menu-top-bar">
      <div className={`${widthClass} ${PAGE_X} flex flex-col gap-2 pb-3 pt-1 m3-medium:flex-row m3-medium:items-center m3-medium:justify-between m3-medium:gap-6 m3-medium:py-4`}>
        <div className="order-2 m3-medium:order-1 m3-medium:min-w-0">
          <BrandPlate name={restaurant.name} logoUrl={restaurant.logoUrl} />
        </div>

        <div className="order-1 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 m3-medium:order-2 m3-medium:shrink-0 m3-medium:flex-nowrap">
          {ordering ? (
            <p
              className={`m-0 inline-block h-9 max-w-full truncate rounded-full bg-[var(--menu-ground-raised)] px-3 text-m3-label-large leading-9 text-[color:var(--menu-ink)] ${tableKnown ? '' : 'invisible'}`}
              data-testid="table-badge"
            >
              {tableKnown ? tableLine : ' '}
            </p>
          ) : (
            <span aria-hidden="true" />
          )}

          <div className="-me-2.5 ms-auto flex items-center gap-1 m3-medium:ms-0">
            {onRateUs ? (
              <button
                type="button"
                data-testid="review-button"
                onClick={onRateUs}
                className={`md-state-layer me-1.5 inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--menu-ground-raised)] ps-3 pe-4 text-m3-label-large text-[color:var(--menu-ink)] ${HAIRLINE} ${FOCUS_RING}`}
              >
                <ThinIcon name="star" size={22} />
                {rated ? t('guestReview.header.rated', { count: rated }) : t('guestReview.header.rate')}
              </button>
            ) : null}
            {ordering ? (
              <Link href={cartHref} data-testid="cart-button" aria-label={cartLabel} title={cartLabel} className={ICON_BUTTON}>
                <ThinIcon name="shopping_cart" size={24} />
                {cartCount > 0 ? (
                  <span
                    data-testid="cart-badge"
                    aria-hidden="true"
                    className="absolute end-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-error px-1 text-m3-label-small tabular-nums text-on-error"
                  >
                    {number(cartCount)}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <MoreMenu restaurant={restaurant} table={table} ordering={ordering} />
          </div>
        </div>
      </div>
    </header>
  );
}
