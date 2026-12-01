'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { GuestEntry } from '@/lib/guest-session';
import { useGuestEntry } from './useGuestEntry';

/**
 * `useGuestEntry` for the screens that only exist when a restaurant takes orders (cart, my orders, the confirmation). A guest
 * of a Free-plan restaurant has no such screens, so a link or a back button that lands on one is sent to the menu, and the page
 * gets `null` (it shows the splash for that moment) so it never fetches or draws anything for an order it cannot have.
 */
export function useOrderingEntry(options?: Parameters<typeof useGuestEntry>[0]): GuestEntry | null {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const entry = useGuestEntry(options);
  const menuOnly = !!entry && entry.restaurant.features?.ordering === false;

  React.useEffect(() => {
    if (menuOnly) router.replace(`/r/${slug}/menu`);
  }, [menuOnly, router, slug]);

  return menuOnly ? null : entry;
}
