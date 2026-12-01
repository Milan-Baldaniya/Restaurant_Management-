'use client';

import * as React from 'react';
import { getServices, type RestaurantInfo } from '@/lib/services';

const RESTAURANT_PATH = /^\/r\/([^/?#]+)/;

/**
 * A guest who hits a dead link under /r/<slug>/... is still that restaurant's guest. Looks the restaurant up from the URL
 * so the page can speak with its name and logo (GuestShell applies its colour and languages). Returns null for any other URL, for a slug that
 * does not exist and for a switched-off restaurant, and then the page shows no brand at all (never the platform's).
 */
export function useRestaurantFromPath(pathname: string): RestaurantInfo | null {
  const [restaurant, setRestaurant] = React.useState<RestaurantInfo | null>(null);
  React.useEffect(() => {
    const slug = RESTAURANT_PATH.exec(pathname)?.[1];
    if (!slug) {
      setRestaurant(null);
      return;
    }
    let cancelled = false;
    getServices(slug)
      .menu.resolveEntry(slug, null)
      .then((result) => {
        if (!cancelled) setRestaurant(result.status === 'ok' || result.status === 'invalid-table' ? result.restaurant : null);
      })
      .catch(() => {
        if (!cancelled) setRestaurant(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return restaurant;
}
