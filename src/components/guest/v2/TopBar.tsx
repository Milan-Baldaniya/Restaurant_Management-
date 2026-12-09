'use client';

import Link from 'next/link';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { GuestEntry } from '@/lib/guest-session';
import { RestaurantMark } from '@/components/restaurant/RestaurantBrand';
import { MoreMenu } from './MoreMenu';
import { WaiterButton } from './WaiterButton';

/**
 * The slim bar at the top of the menu (56 px, not sticky): the restaurant's logo and name at the left, one line (the name may cut), with the table under it in
 * `body-small`; at the right, where the restaurant takes orders, the bell that calls the waiter and the guest's orders, then the menu of languages and theme.
 * A Free restaurant's menu has the name and the menu button only: it has no table, no waiter and no orders.
 */
export function TopBar({ entry, ordering, widthClass }: { entry: GuestEntry; ordering: boolean; widthClass: string }) {
  const { t } = useLocale();
  const { restaurant, table } = entry;
  // No table in the link means takeaway: the same reading as the current menu's table badge.
  const tableLine = !table || table.isParcel ? t('ticket.parcel') : t('ticket.table', { n: table.number });

  return (
    <header className="bg-surface" data-testid="menu-top-bar">
      <div className={`${widthClass} flex min-h-14 items-center gap-1 px-4 py-1 m3-medium:px-6`}>
        <div className="flex min-w-0 flex-1 items-center gap-3" data-testid="restaurant-brand">
          <RestaurantMark name={restaurant.name} logoUrl={restaurant.logoUrl} />
          <div className="flex min-w-0 flex-col">
            <h1 className="m-0 line-clamp-1 break-words text-m3-title-medium font-medium">{restaurant.name}</h1>
            {ordering ? (
              <p className="m-0 line-clamp-1 text-m3-body-small text-on-surface-variant" data-testid="table-badge">
                {tableLine}
              </p>
            ) : null}
          </div>
        </div>
        {ordering ? (
          <>
            <WaiterButton restaurant={restaurant} table={table} />
            <Link
              href={`/r/${restaurant.slug}/orders`}
              data-testid="my-orders-link"
              aria-label={t('menu.myOrders')}
              className="md-state-layer inline-flex h-11 w-11 items-center justify-center rounded-m3-full text-on-surface-variant no-underline hover:text-on-surface hover:no-underline"
            >
              <EntIcon name="receipt_long" size={24} />
            </Link>
          </>
        ) : null}
        <MoreMenu />
      </div>
    </header>
  );
}
