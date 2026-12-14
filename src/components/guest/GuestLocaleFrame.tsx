'use client';

import * as React from 'react';
import { LOCALES, isLocale, useLocale, type Locale } from '@/i18n';

// The server-drawn guest menu has its own LocaleProvider (src/lib/guest/render.tsx: the language the server drew it in is the language of its first render), nested inside the
// app's root one. The root one is what every OTHER guest screen (cart, orders) reads, and it only works out its language once, when the app starts. So a guest who switches
// language on the menu and then opens the cart would find the cart in the old language. This frame sits outside the menu's provider, keeps the root's controls, and
// `useGuestLocaleSync` (called by GuestBootstrap, inside the menu's provider) hands the guest's choice up to it.
// (If the i18n provider ever shares a choice between providers by itself, this file and its one call can go.)

const STORAGE_KEY = 'rm:v1:locale';

interface Root {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}
const RootLocaleContext = React.createContext<Root | null>(null);

/** Outside the menu's own LocaleProvider: remembers the root provider's language and its setter. */
export function GuestLocaleFrame({ children }: { children: React.ReactNode }) {
  const { locale, setLocale } = useLocale();
  const value = React.useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <RootLocaleContext.Provider value={value}>{children}</RootLocaleContext.Provider>;
}

/**
 * Inside the menu's provider: when its language changes to what the guest saved (the language switcher saves it; the browser's own detection does not, unless it found the
 * saved one), the root provider is told as well. A language that is only what this restaurant allows (not what the guest saved) is never written anywhere.
 */
export function useGuestLocaleSync(): void {
  const root = React.useContext(RootLocaleContext);
  const { locale } = useLocale();
  React.useEffect(() => {
    if (!root || root.locale === locale) return;
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return;
    }
    if (saved === locale && isLocale(saved) && LOCALES.includes(saved)) root.setLocale(locale);
  }, [root, locale]);
}
