import type { Locale } from './types';

// Digits stay Western (0-9) in every language: staff and guests read the same prices, table numbers and times, and
// tabular figures stay aligned. The `-u-nu-latn` extension pins the numbering system while the locale still shapes
// grouping (lakh/crore) and month and day names.
const INTL_TAG: Record<Locale, string> = {
  en: 'en-IN-u-nu-latn',
  hi: 'hi-IN-u-nu-latn',
  gu: 'gu-IN-u-nu-latn',
};

// An Intl formatter is expensive to build (it loads locale data) and cheap to use, and a screen formats dozens of prices: one per
// (language, currency, fraction digits) is built once and kept. The output is what a fresh formatter gives, byte for byte
// (tests/unit/i18n-format.test.mjs compares them).
const currencyFormats = new Map<string, Intl.NumberFormat>();
const numberFormats = new Map<Locale, Intl.NumberFormat>();

function memo<K, V>(cache: Map<K, V>, key: K, make: () => V): V {
  let value = cache.get(key);
  if (value === undefined) {
    value = make();
    cache.set(key, value);
  }
  return value;
}

export function formatCurrency(amount: number, locale: Locale, currency = 'INR'): string {
  const whole = Number.isInteger(amount);
  return memo(
    currencyFormats,
    `${locale}|${currency}|${whole ? 0 : 2}`,
    () =>
      new Intl.NumberFormat(INTL_TAG[locale], {
        style: 'currency',
        currency,
        minimumFractionDigits: whole ? 0 : 2,
        maximumFractionDigits: 2,
      }),
  ).format(amount);
}

export function formatNumber(value: number, locale: Locale): string {
  return memo(numberFormats, locale, () => new Intl.NumberFormat(INTL_TAG[locale])).format(value);
}

// Date and time formatters are NOT kept: without an explicit time zone an Intl.DateTimeFormat freezes the host's zone when it is built, and a
// phone that travels (or a laptop whose zone is changed) must show the new zone's clock on the next call, as before.
export function formatTime(date: Date | string | number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_TAG[locale], { hour: 'numeric', minute: '2-digit' }).format(new Date(date));
}

export function formatDate(date: Date | string | number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_TAG[locale], { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date));
}

/** Postgres timestamps arrive without a zone from some queries; treat a bare timestamp as UTC. */
export function parseTimestamp(value: string): Date {
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(value) ? value : `${value}Z`);
}
