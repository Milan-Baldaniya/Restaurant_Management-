'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/i18n';
import { FLAGS } from '@/lib/flags';
import { thumbOf } from '@/lib/media/thumb';
import type { GuestEntry } from '@/lib/guest-session';
import { useTableKnown } from '../GuestBootstrap';
import { ICON_BUTTON, PAGE_X } from './layout';
import { GuestImg } from './GuestImg';
import { MoreMenu } from './MoreMenu';
import { ThinIcon } from './ThinIcon';

/** The restaurant's round logo mark, 48 px: its logo picture, else its first letter on the menu's deep colour. Decorative: the name is written beside it. */
function RoundLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() ?? '';
  if (logoUrl && FLAGS.GUEST_THUMBS && thumbOf(logoUrl)) {
    // Speed program G3: the same logo from its small file (srcset keeps the original for dense screens); same box, same classes.
    return <GuestImg src={logoUrl} alt="" width={48} height={48} sizes="48px" data-testid="restaurant-logo" className="h-12 w-12 shrink-0 rounded-full bg-[var(--menu-ground-raised)] p-1 object-contain" />;
  }
  return logoUrl ? (
    // Not optimised because logos live in the restaurant's own storage.
    <Image src={logoUrl} alt="" width={48} height={48} unoptimized data-testid="restaurant-logo" className="h-12 w-12 shrink-0 rounded-full bg-[var(--menu-ground-raised)] p-1 object-contain" />
  ) : (
    <span
      aria-hidden="true"
      data-testid="restaurant-logo"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--menu-deep)] bg-[image:var(--menu-pattern)] font-[family-name:var(--md-ref-typeface-brand)] text-m3-title-large text-[color:var(--menu-on-deep)]"
    >
      {initial}
    </span>
  );
}

/**
 * The bar at the top of the menu (docs/menu/guest-v2-spec.md; 56 px high, not sticky): the restaurant's name at the left in the brand's serif face (two lines at most, it
 * wraps, it never cuts to one), its round logo in the middle, and at the right search, the cart (where the restaurant takes orders: a link to the cart with a red badge
 * that counts the dishes) and the three-dot menu that holds the language, the theme, Call waiter and My orders. The table the guest sits at (or "Parcel") is the small line
 * under the name. A Free restaurant's bar has the name, the logo, search and the menu: it has no table, no cart, no waiter and no orders.
 *
 * The icons are thin line icons in the ink colour, each in a 44 px button; the group at the right is pulled out by the icon's own padding, so the glyphs line up with the
 * right edge of the grid below. The side columns are equal while the logo stays in the middle; a name that needs more room than that simply wraps.
 */
export function TopBar({
  entry,
  ordering,
  widthClass,
  cartCount,
  cartHref,
  searchOpen,
  searchPanelId,
  onToggleSearch,
  searchToggleRef,
  onRateUs,
}: {
  entry: GuestEntry;
  ordering: boolean;
  /** The class of the page's column (its maximum width and centring). */
  widthClass: string;
  cartCount: number;
  cartHref: string;
  searchOpen: boolean;
  /** The id of the search row the toggle opens. */
  searchPanelId: string;
  onToggleSearch: () => void;
  searchToggleRef: React.Ref<HTMLButtonElement>;
  /** Opens the rating sheet from the three-dot menu. Missing: the restaurant has no reviews, or the guest did not scan a table. */
  onRateUs?: () => void;
}) {
  const { t, number } = useLocale();
  const { restaurant, table } = entry;
  // No table in the link means takeaway: the same reading as the current menu's table badge. On a page the server drew at /menu the table is not known until the browser has
  // read it from storage: the line keeps its height and says nothing meanwhile (a "Parcel" that becomes "Table 5" would be wrong for a moment).
  const tableKnown = useTableKnown();
  const tableLine = !tableKnown ? '\u00a0' : !table || table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: table.number });
  const cartLabel = cartCount > 0 ? `${t('guestMenuV2.cart')}, ${cartCount === 1 ? t('cart.itemOne') : t('cart.itemMany', { count: cartCount })}` : t('guestMenuV2.cart');

  return (
    <header data-testid="menu-top-bar">
      <div className={`${widthClass} ${PAGE_X} grid min-h-14 grid-cols-[1fr_auto_1fr] items-center gap-2 py-1`}>
        <div className="min-w-0" data-testid="restaurant-brand">
          <h1 className="m-0 line-clamp-3 break-words font-[family-name:var(--md-ref-typeface-brand)] text-m3-title-medium text-[color:var(--menu-ink)]">{restaurant.name}</h1>
          {ordering ? (
            <p className="m-0 line-clamp-1 text-m3-body-small text-[color:var(--menu-ink-muted)]" data-testid="table-badge">
              {tableLine}
            </p>
          ) : null}
        </div>

        <RoundLogo name={restaurant.name} logoUrl={restaurant.logoUrl} />

        <div className="-me-2.5 flex items-center justify-self-end">
          <button
            ref={searchToggleRef}
            type="button"
            data-testid="search-toggle"
            aria-label={t('menu.searchLabel')}
            title={t('menu.searchLabel')}
            aria-expanded={searchOpen}
            aria-controls={searchOpen ? searchPanelId : undefined}
            onClick={onToggleSearch}
            className={ICON_BUTTON}
          >
            <ThinIcon name={searchOpen ? 'close' : 'search'} size={24} />
          </button>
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
          <MoreMenu restaurant={restaurant} table={table} ordering={ordering} onRateUs={onRateUs} />
        </div>
      </div>
    </header>
  );
}
