'use client';

import * as React from 'react';
import { isSeedHex } from '@/design-system/theme';
import { readEntry, refreshEntryRestaurant, saveEntry } from '@/lib/guest-session';
import { cleanQrToken } from '@/lib/qr-token';
import { recordScan } from '@/lib/scan';
import type { MenuCategory, Offer, RestaurantInfo, TableRef } from '@/lib/services/types';
import { APP_DEFAULT_SEED, useAppTheme } from '@/providers/AppThemeProvider';
import { useGuestLocaleSync } from './GuestLocaleFrame';
import { rememberMenuVersion } from './v2/menu-version';

/**
 * What a server-rendered menu page already knows (docs/perf G5), handed to the screens that used to fetch it from the browser: the restaurant, the table, the menu and the
 * offers. `useGuestEntry` and `useMenuBrowse` start from it (no `guest_entry` call, no `guest_menu` / `guest_offers` call before the first paint) and refresh it quietly later.
 *
 * `table` has three states: an object (a table), `null` (takeaway, a link with no table) and `undefined` (not known YET). The server only knows the table when the
 * guest comes through the QR link; on `/r/<slug>/menu` (a reload, a bookmark, the page after the address was tidied) the table is in the browser's session storage, so it is
 * `undefined` until this component has read it, and the top bar draws no table line until then (a "Parcel" that turns into "Table 5" would be a lie).
 */
export interface GuestBootstrapValue {
  restaurant: RestaurantInfo;
  table: TableRef | null | undefined;
  categories: MenuCategory[];
  offers: Offer[];
}

const GuestBootstrapContext = React.createContext<GuestBootstrapValue | null>(null);

/** The server's data for this page, or null on a page the browser loaded the old way (flag off, demo, `?menu=v1`, `?ssr=0`, the cart and the other screens). */
export const useGuestBootstrap = (): GuestBootstrapValue | null => React.useContext(GuestBootstrapContext);

/** False only while the table of a server-rendered page is still unknown. Everywhere else the table is known (a screen that reads it from storage waits for storage). */
export function useTableKnown(): boolean {
  const boot = useGuestBootstrap();
  return !boot || boot.table !== undefined;
}

// A layout effect runs before the browser paints; it does not run on the server (where an effect would only warn).
const useLayoutEffectOnClient = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/** The colour the app will use for this restaurant: its own when valid, else the app default (the same rule as `setSeed`). */
const appSeedOf = (restaurant: RestaurantInfo) => (isSeedHex(restaurant.brandSeed) ? restaurant.brandSeed : APP_DEFAULT_SEED).toUpperCase();

/**
 * Wraps the server-rendered menu. Once, after hydration, it does what the entry page used to do in the browser before it moved the guest on:
 *   - remembers the menu version the address asked for (`?menu=v2`), which the next address does not carry;
 *   - at the QR link (`source` "entry"): saves the restaurant and table for the visit (`saveEntry`), then tidies the address to `/r/<slug>/menu` without a navigation, which
 *     is where the old flow ended up (and what a reload then uses);
 *   - at `/menu` (`source` "menu"): finds the table the guest came in with in session storage; with none stored, the visit is takeaway, which is what the entry page made of a
 *     link with no table.
 * It also lifts the first-paint colour rule (theme-css.ts) once the restaurant's colour is the app's.
 */
export function GuestBootstrap({
  slug,
  source,
  restaurant,
  table,
  categories,
  offers,
  children,
}: {
  slug: string;
  source: 'entry' | 'menu';
  restaurant: RestaurantInfo;
  table: TableRef | null | undefined;
  categories: MenuCategory[];
  offers: Offer[];
  children: React.ReactNode;
}) {
  const { prefs } = useAppTheme();
  useGuestLocaleSync();
  const [knownTable, setKnownTable] = React.useState<TableRef | null | undefined>(table);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    rememberMenuVersion();
    let tidy: ReturnType<typeof setTimeout> | undefined;
    if (source === 'entry') {
      saveEntry({ restaurant, table: table ?? null });
      // A table's QR link was opened: tell the analytics, after the menu is up. The secret is read now, before the address below is tidied.
      recordScan({ slug, restaurantId: restaurant.id, table, token: cleanQrToken(new URLSearchParams(window.location.search).get('t')) });
      // After this commit's other effects, not in it: the language provider (an ancestor, so its effect runs after this one) still has to read `?lang=` from the address.
      tidy = setTimeout(() => {
        try {
          window.history.replaceState(null, '', `/r/${slug}/menu`);
        } catch {
          /* the address stays as it is: the page is the same */
        }
      }, 0);
    } else {
      const stored = readEntry(slug);
      if (stored) {
        refreshEntryRestaurant(slug, restaurant);
        setKnownTable(stored.table ?? null);
      } else {
        saveEntry({ restaurant, table: null });
        setKnownTable(null);
      }
    }
    setReady(true);
    return () => {
      if (tidy !== undefined) clearTimeout(tidy);
    };
    // Once, for the page the server drew: later changes of the restaurant come through useGuestEntry's refresh, not through here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The server's colour rule stays until the page has really taken the restaurant's colour (its own layout effect sets the seed, the theme's applies it); lifting it earlier
  // would show the app's orange for a frame. It is never put back: an owner who changes the colour while a guest looks must be able to change what the guest sees.
  const colourTaken = prefs.seed.toUpperCase() === appSeedOf(restaurant);
  useLayoutEffectOnClient(() => {
    if (ready && colourTaken) document.documentElement.setAttribute('data-guest-seed', '1');
  }, [ready, colourTaken]);
  React.useEffect(() => () => document.documentElement.removeAttribute('data-guest-seed'), []);

  const value = React.useMemo<GuestBootstrapValue>(() => ({ restaurant, table: knownTable, categories, offers }), [restaurant, knownTable, categories, offers]);
  return <GuestBootstrapContext.Provider value={value}>{children}</GuestBootstrapContext.Provider>;
}
