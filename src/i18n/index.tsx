'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import en, { type Messages } from './messages/en';
import hi from './messages/hi';
import gu from './messages/gu';
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from './types';
import { formatCurrency, formatDate, formatNumber, formatTime } from './format';

export * from './types';
export * from './format';

const DICTIONARIES: Record<Locale, Messages> = { en, hi, gu };
const STORAGE_KEY = 'rm:v1:locale';

type Join<P extends string, K extends string> = P extends '' ? K : `${P}.${K}`;
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? Join<P, K> : Leaves<T[K], Join<P, K>>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;

function lookup(dict: Messages, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

interface LocaleContextValue {
  locale: Locale;
  /** Languages the current restaurant offers. English is always included. */
  allowed: readonly Locale[];
  setLocale: (l: Locale) => void;
  setAllowedLocales: (l: readonly Locale[]) => void;
  /** The currency `currency()` uses when no code is given: the current restaurant's (INR until one is shown). */
  setCurrencyCode: (code: string) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  currency: (amount: number, code?: string) => string;
  number: (value: number) => string;
  time: (date: Date | string | number) => string;
  date: (date: Date | string | number) => string;
}

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function useLocale(): LocaleContextValue {
  const ctx = React.useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside <LocaleProvider>');
  return ctx;
}

function detectInitial(allowed: readonly Locale[]): Locale {
  const fromQuery = new URLSearchParams(window.location.search).get('lang');
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    /* blocked storage */
  }
  const fromBrowser = navigator.language?.slice(0, 2);
  const pick = [fromQuery, stored, fromBrowser].find((c) => isLocale(c) && allowed.includes(c));
  return (pick as Locale | undefined) ?? DEFAULT_LOCALE;
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [allowed, setAllowed] = React.useState<readonly Locale[]>(LOCALES);
  const [currencyCode, setCurrencyCode] = React.useState('INR');
  // First render is English on server and client so the markup matches; the guest's language is applied after mount.
  const [locale, setLocaleState] = React.useState<Locale>(DEFAULT_LOCALE);

  React.useEffect(() => {
    setLocaleState(detectInitial(allowed));
    // Only on mount: later changes come from setLocale or from the restaurant narrowing `allowed`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A restaurant that doesn't offer the active language drops the guest back to English.
  React.useEffect(() => {
    if (!allowed.includes(locale)) setLocaleState(DEFAULT_LOCALE);
  }, [allowed, locale]);

  // <html lang> drives the script-aware typography in tokens/scripts.css. /design-system manages its own.
  React.useEffect(() => {
    if (pathname?.startsWith('/design-system')) return;
    document.documentElement.lang = locale;
  }, [locale, pathname]);

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* the choice just won't persist */
    }
  }, []);

  const setAllowedLocales = React.useCallback((list: readonly Locale[]) => {
    const next = list.includes(DEFAULT_LOCALE) ? list : [DEFAULT_LOCALE, ...list];
    // Same languages in the same order: keep the current array so nothing re-renders.
    setAllowed((prev) => (prev.length === next.length && prev.every((l, i) => l === next[i]) ? prev : next));
  }, []);

  const value = React.useMemo<LocaleContextValue>(
    () => ({
      locale,
      allowed,
      setLocale,
      setAllowedLocales,
      setCurrencyCode,
      t: (key, vars) => {
        const raw = lookup(DICTIONARIES[locale], key) ?? lookup(en, key) ?? key;
        return vars ? raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : raw;
      },
      currency: (amount, code) => formatCurrency(amount, locale, code ?? currencyCode),
      number: (v) => formatNumber(v, locale),
      time: (d) => formatTime(d, locale),
      date: (d) => formatDate(d, locale),
    }),
    [locale, allowed, currencyCode, setLocale, setAllowedLocales],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
