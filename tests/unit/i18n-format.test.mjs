// Number and currency formatting is memoised per (language, currency, fraction digits) (src/i18n/format.ts). The words on screen must not change:
// every case below is formatted by the OLD code path (a fresh Intl.NumberFormat per call, copied here) and by the new functions, and compared.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { formatCurrency, formatNumber, formatTime, formatDate } = await import('../../src/i18n/format.ts');

const INTL_TAG = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };
const oldCurrency = (amount, locale, currency = 'INR') => {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat(INTL_TAG[locale], { style: 'currency', currency, minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(amount);
};
const oldNumber = (value, locale) => new Intl.NumberFormat(INTL_TAG[locale]).format(value);

const LOCALES = ['en', 'hi', 'gu'];
const CURRENCIES = ['INR', 'USD', 'EUR', 'AED'];
const AMOUNTS = [0, 1, 7, 70, 99.5, 120.25, 240, 999.999, 1000, 12345.6, 100000, 1234567.89, 9999999, 0.1 + 0.2, -45, -45.5];

test('currency: every language x currency x amount equals a fresh formatter, on first and repeated calls', () => {
  for (const locale of LOCALES) {
    for (const currency of CURRENCIES) {
      for (const amount of AMOUNTS) {
        const want = oldCurrency(amount, locale, currency);
        assert.equal(formatCurrency(amount, locale, currency), want, `${locale} ${currency} ${amount} (first)`);
        assert.equal(formatCurrency(amount, locale, currency), want, `${locale} ${currency} ${amount} (repeat)`);
      }
    }
  }
});

test('currency: the default currency is rupees', () => {
  for (const locale of LOCALES) for (const amount of AMOUNTS) assert.equal(formatCurrency(amount, locale), oldCurrency(amount, locale, 'INR'));
});

test('currency: whole and fractional amounts of one currency keep their own fraction digits (no cross-talk through the kept formatter)', () => {
  assert.equal(formatCurrency(240, 'en'), oldCurrency(240, 'en'));
  assert.equal(formatCurrency(240.5, 'en'), oldCurrency(240.5, 'en'));
  assert.equal(formatCurrency(240, 'en'), oldCurrency(240, 'en'));
  assert.ok(!formatCurrency(240, 'en').includes('.'));
  assert.ok(formatCurrency(240.5, 'en').endsWith('.50'));
});

test('number: every language equals a fresh formatter, Western digits and lakh grouping kept', () => {
  for (const locale of LOCALES) for (const value of [0, 5, 1234, 100000, 1234567.891, -9876543]) assert.equal(formatNumber(value, locale), oldNumber(value, locale));
  assert.equal(formatNumber(1234567, 'hi'), '12,34,567');
});

test('time and date still follow the host: unchanged functions', () => {
  const at = new Date('2026-12-14T09:05:00Z');
  for (const locale of LOCALES) {
    assert.equal(formatTime(at, locale), new Intl.DateTimeFormat(INTL_TAG[locale], { hour: 'numeric', minute: '2-digit' }).format(at));
    assert.equal(formatDate(at, locale), new Intl.DateTimeFormat(INTL_TAG[locale], { day: 'numeric', month: 'short', year: 'numeric' }).format(at));
  }
});

test('memo: one formatter is built per (language, currency, fraction digits), however many prices are formatted', () => {
  const Original = Intl.NumberFormat;
  let built = 0;
  // A counting stand-in: `new` returns the real formatter.
  Intl.NumberFormat = function CountingNumberFormat(...args) {
    built += 1;
    return new Original(...args);
  };
  try {
    // A currency no earlier test used (GBP), so the first call must build.
    for (let i = 0; i < 200; i++) formatCurrency(i, 'gu', 'GBP'); // whole amounts
    assert.equal(built, 1, 'whole amounts share one formatter');
    for (let i = 0; i < 200; i++) formatCurrency(i + 0.5, 'gu', 'GBP'); // fractional amounts
    assert.equal(built, 2, 'fractional amounts share a second one');
    for (let i = 0; i < 50; i++) formatCurrency(i, 'hi', 'GBP');
    assert.equal(built, 3, 'another language gets its own');
  } finally {
    Intl.NumberFormat = Original;
  }
});
