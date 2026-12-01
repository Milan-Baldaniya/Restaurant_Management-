// Money on a tax invoice is always written with its paise ("₹21.00", never "₹21"), so a column of amounts lines up and nothing looks
// rounded. `currency()` drops the decimals of a whole amount, which suits a menu and not a ledger; this is the same formatter
// (same locale tags, Western digits, lakh grouping) with the decimals fixed.
import * as React from 'react';
import { useLocale } from '@/i18n';
import type { Locale } from '@/i18n/types';

const TAG: Record<Locale, string> = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };
const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, locale: Locale, currency = 'INR'): string {
  const key = `${locale}|${currency}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(TAG[locale], { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    formatters.set(key, formatter);
  }
  return formatter.format(amount);
}

/** The money formatter for the restaurant's own currency. */
export function useMoney(currency: string) {
  const { locale } = useLocale();
  return React.useCallback((amount: number) => formatMoney(amount, locale, currency), [locale, currency]);
}
