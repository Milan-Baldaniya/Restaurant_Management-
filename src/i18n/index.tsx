'use client';

import * as React from 'react';
// Registers the namespaces every page needs (English now, hi and gu on demand). The part of the app a page belongs to registers the rest:
// its layout imports `@/i18n/surfaces/<surface>` (docs/perf/contracts/i18n-api.md).
import './surfaces/base';
import { DEFAULT_LOCALE, LOCALES, type Locale } from './types';
import type { Messages } from './messages/types';
import { detectBrowserLocale, mirrorSavedChoiceToCookie, saveLocaleChoice } from './browser';
import { getRegistryVersion, isLocaleReady, subscribeRegistry, translate, wantLocale, type Seed } from './registry';
import { formatCurrency, formatDate, formatNumber, formatTime } from './format';

export * from './types';
export * from './format';

type Join<P extends string, K extends string> = P extends '' ? K : `${P}.${K}`;
type Leaves<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? Join<P, K> : Leaves<T[K], Join<P, K>>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;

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

/** The list of languages with English always in it, in the order given. */
const withEnglish = (list: readonly Locale[]): readonly Locale[] => (list.includes(DEFAULT_LOCALE) ? list : [DEFAULT_LOCALE, ...list]);

export interface LocaleProviderProps {
  children: React.ReactNode;
  /** What a server-rendered page already knows, so the first render (server and client) is in the visitor's language and currency. */
  initial?: { locale: Locale; allowedLocales?: Locale[]; currency?: string };
  /** A dictionary for one language, as props: flat keys ('menu.add') to strings. See docs/perf/contracts/i18n-api.md. */
  messages?: { locale: Locale; dictionary: Record<string, string> };
}

/** How many nested providers (a server-rendered page's own, with `initial`) are mounted: the outer one then leaves <html lang> alone. */
let nestedProviders = 0;

export function LocaleProvider({ children, initial, messages }: LocaleProviderProps) {
  const parent = React.useContext(LocaleContext);
  const nested = parent !== null;
  const [allowed, setAllowed] = React.useState<readonly Locale[]>(initial?.allowedLocales ? withEnglish(initial.allowedLocales) : LOCALES);
  const [currencyCode, setCurrencyCode] = React.useState(initial?.currency ?? 'INR');
  // Without `initial` the first render is English on server and client so the markup matches; the guest's language is applied after mount.
  const [locale, setLocaleState] = React.useState<Locale>(initial?.locale ?? DEFAULT_LOCALE);
  // Words that finish loading after the first render (a language's chunk) bump this, so every `t` re-reads the dictionary.
  const registryVersion = React.useSyncExternalStore(subscribeRegistry, getRegistryVersion, () => 0);
  const seed: Seed | undefined = messages;

  // The language the visitor asked for last, and the one shown. A language is shown once its words are loaded (until then the page keeps the
  // language it has, which is English at first load: the same picture as before the dictionary was split).
  const asked = React.useRef<Locale>(locale);
  const shown = React.useRef<Locale>(locale);
  shown.current = locale;
  const show = React.useCallback((next: Locale) => {
    asked.current = next;
    if (next === shown.current) return;
    if (isLocaleReady(next)) {
      setLocaleState(next);
      return;
    }
    void wantLocale(next).then(() => {
      if (asked.current === next) setLocaleState(next);
    });
  }, []);

  React.useEffect(() => {
    mirrorSavedChoiceToCookie();
    show(detectBrowserLocale(allowed));
    // Only on mount: later changes come from setLocale or from the restaurant narrowing `allowed`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A restaurant that doesn't offer the active language drops the guest back to English.
  React.useEffect(() => {
    if (!allowed.includes(locale)) show(DEFAULT_LOCALE);
  }, [allowed, locale, show]);

  // A page's own provider (nested) owns <html lang>; the outer one steps aside while it is mounted and takes over again when it leaves.
  const parentLocale = React.useRef<Locale | null>(null);
  parentLocale.current = parent?.locale ?? null;
  React.useEffect(() => {
    if (!nested) return;
    nestedProviders += 1;
    return () => {
      nestedProviders -= 1;
      if (nestedProviders === 0 && parentLocale.current) document.documentElement.lang = parentLocale.current;
    };
  }, [nested]);
  // <html lang> drives the script-aware typography in tokens/scripts.css.
  React.useEffect(() => {
    if (!nested && nestedProviders > 0) return;
    document.documentElement.lang = locale;
  }, [locale, nested]);

  const setLocale = React.useCallback(
    (next: Locale) => {
      saveLocaleChoice(next);
      show(next);
    },
    [show],
  );

  const setAllowedLocales = React.useCallback((list: readonly Locale[]) => {
    const next = withEnglish(list);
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
      t: (key, vars) => translate(locale, key, vars, seed),
      currency: (amount, code) => formatCurrency(amount, locale, code ?? currencyCode),
      number: (v) => formatNumber(v, locale),
      time: (d) => formatTime(d, locale),
      date: (d) => formatDate(d, locale),
    }),
    // `registryVersion` is not read in the body: a change of it is the reason to build a new `t`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, allowed, currencyCode, setLocale, setAllowedLocales, seed, registryVersion],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * Shows a part of a page in another language than the rest of it (a demo phone in Gujarati on a page read in English). Everything
 * inside reads `useLocale()` as if the visitor had chosen `locale`; nothing is saved and the page's own language is untouched. The
 * wrapper carries `lang`, which the script-aware typography (tokens/scripts.css) follows.
 */
export function LocaleScope({ locale, className, children }: { locale: Locale; className?: string; children: React.ReactNode }) {
  const parent = useLocale();
  const registryVersion = React.useSyncExternalStore(subscribeRegistry, getRegistryVersion, () => 0);
  React.useEffect(() => {
    void wantLocale(locale);
  }, [locale]);
  const value = React.useMemo<LocaleContextValue>(
    () => ({
      ...parent,
      locale,
      t: (key, vars) => translate(locale, key, vars),
      currency: (amount, code) => formatCurrency(amount, locale, code ?? 'INR'),
      number: (v) => formatNumber(v, locale),
      time: (d) => formatTime(d, locale),
      date: (d) => formatDate(d, locale),
    }),
    // `registryVersion`: see LocaleProvider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parent, locale, registryVersion],
  );
  return (
    <LocaleContext.Provider value={value}>
      <div lang={locale} className={className}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}
