'use client';

import * as React from 'react';
import { LOCALES, useLocale, type Locale } from '@/i18n';
import type { RestaurantInfo } from '@/lib/services/types';
import { APP_DEFAULT_SEED, useAppTheme } from '@/providers/AppThemeProvider';

// A layout effect runs before the browser paints, so a screen never shows a frame in the previous restaurant's colour: leaving a
// restaurant puts the app default back and entering one puts its colour on, both before the next paint. The server has nothing to paint.
const useLayoutEffectOnClient = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/**
 * While a restaurant's screen is shown (guest portal, kitchen display, back office), the app speaks in that restaurant's voice: its
 * brand colour, its currency and only the languages it offers. The colour comes from the restaurant itself (the database), never from
 * the browser, so every screen of every device agrees; a restaurant that picked none gets the app default. All of it goes back to the
 * app defaults when the screen goes away, so nothing leaks into another page or another restaurant.
 *
 * Each part follows its own value, so a change to the colour alone (an admin re-brands while a guest is looking) does not reset the
 * language or currency, and the effects only run when something really changed.
 */
export function useRestaurantTheming(restaurant: RestaurantInfo | null) {
  const { setAllowedLocales, setCurrencyCode } = useLocale();
  const { setSeed } = useAppTheme();

  const seed = restaurant ? (restaurant.brandSeed ?? APP_DEFAULT_SEED) : null;
  const currency = restaurant?.currency ?? null;
  const localesKey = restaurant ? restaurant.enabledLocales.join(',') : null;

  useLayoutEffectOnClient(() => {
    if (seed === null) return;
    setSeed(seed);
    return () => setSeed(APP_DEFAULT_SEED);
  }, [seed, setSeed]);

  React.useEffect(() => {
    if (currency === null) return;
    setCurrencyCode(currency);
    return () => setCurrencyCode('INR');
  }, [currency, setCurrencyCode]);

  React.useEffect(() => {
    if (localesKey === null) return;
    setAllowedLocales(localesKey.split(',') as Locale[]);
    return () => setAllowedLocales(LOCALES);
  }, [localesKey, setAllowedLocales]);
}
