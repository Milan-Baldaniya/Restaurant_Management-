'use client';

import * as React from 'react';
import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { GuestEntry } from '@/lib/guest-session';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { RestaurantBrand } from '@/components/restaurant/RestaurantBrand';
import { ThemeToggle } from '@/components/restaurant/ThemeToggle';
import { useRestaurantTheming } from './useRestaurantTheming';

/** "Table 5" or "Parcel", as a quiet label with an icon. */
export function TableBadge({ table }: { table: GuestEntry['table'] }) {
  const { t } = useLocale();
  const parcel = !table || table.isParcel;
  return (
    <span
      data-testid="table-badge"
      className="inline-flex min-h-9 items-center gap-1 rounded-m3-full bg-secondary-container px-3 text-m3-label-large text-on-secondary-container"
    >
      <EntIcon name={parcel ? 'takeout_dining' : 'table_restaurant'} size={20} />
      {parcel ? t('ticket.parcel') : t('ticket.table', { n: table!.number })}
    </span>
  );
}

/**
 * Frame for the ordering screens (menu, cart, orders, success). A sticky bar with the restaurant's own logo and name, a link
 * to the guest's orders and the theme; the language switcher, which takes room, scrolls away with the page. No platform
 * branding and no sign-in: guests are not staff.
 */
export function OrderingShell({
  entry,
  children,
  headerExtra,
  reserveBottom = false,
}: {
  entry: GuestEntry;
  children: React.ReactNode;
  /** Extras next to the brand from the expanded window size up (840px), e.g. the table badge and the call-waiter button. Below that they do not fit beside the language switcher, so the page puts them in its own body. */
  headerExtra?: React.ReactNode;
  /** Leave room for a fixed bar at the bottom of the screen. */
  reserveBottom?: boolean;
}) {
  const { t } = useLocale();
  const { restaurant } = entry;
  useRestaurantTheming(restaurant);

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface">
      <a
        href="#main"
        className="absolute left-4 top-2 z-snackbar -translate-y-20 rounded-m3-sm bg-inverse-surface px-4 py-3 text-m3-label-large text-inverse-on-surface focus:translate-y-0"
      >
        {t('common.skipToContent')}
      </a>

      <header className="sticky top-0 z-app-bar border-b border-outline-variant bg-surface">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 px-4 py-2 m3-medium:px-6">
          <div className="min-w-0 flex-1 m3-expanded:flex-none">
            <RestaurantBrand name={restaurant.name} logoUrl={restaurant.logoUrl} />
          </div>
          <div className="hidden min-w-0 flex-1 items-center gap-3 m3-expanded:flex">{headerExtra}</div>
          <div className="hidden m3-medium:block">
            <LanguageSwitcher />
          </div>
          <Link
            href={`/r/${restaurant.slug}/orders`}
            data-testid="my-orders-link"
            aria-label={t('menu.myOrders')}
            className="md-state-layer inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-m3-full text-on-surface-variant no-underline hover:text-on-surface hover:no-underline m3-medium:px-3"
          >
            <EntIcon name="receipt_long" size={24} />
            <span className="hidden text-m3-label-large m3-medium:inline">{t('menu.myOrders')}</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="px-4 pt-3 m3-medium:hidden">
        <LanguageSwitcher fullWidth />
      </div>

      <main id="main" className={`mx-auto w-full max-w-7xl flex-1 px-4 pt-4 m3-medium:px-6 ${reserveBottom ? 'pb-28' : 'pb-12'}`}>
        {children}
      </main>
    </div>
  );
}
