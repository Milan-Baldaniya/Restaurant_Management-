import type { Locale } from './types';

// Digits stay Western (0-9) in every language: staff and guests read the same prices, table numbers and times, and
// tabular figures stay aligned. The `-u-nu-latn` extension pins the numbering system while the locale still shapes
// grouping (lakh/crore) and month and day names.
const INTL_TAG: Record<Locale, string> = {
  en: 'en-IN-u-nu-latn',
  hi: 'hi-IN-u-nu-latn',
  gu: 'gu-IN-u-nu-latn',
};

export function formatCurrency(amount: number, locale: Locale, currency = 'INR'): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(INTL_TAG[locale], {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_TAG[locale]).format(value);
}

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
