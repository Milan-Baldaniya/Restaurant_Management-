// Which language a visitor reads, decided from plain strings (src/i18n/locale-detect.ts, src/i18n/server.ts): the same rule on the server (a
// request) and in the browser (the provider): ?lang=, then the saved choice, then the browser's primary language, then English; a language the
// restaurant does not offer is skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { localeFromCookie, localeFromAcceptLanguage, pickLocale, localeCookie, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } = await import('../../src/i18n/locale-detect.ts');
const { resolveLocaleFromRequest } = await import('../../src/i18n/server.ts');

test('the cookie is read out of a header, or as a bare value', () => {
  assert.equal(localeFromCookie('a=1; rm-locale=hi; b=2'), 'hi');
  assert.equal(localeFromCookie('rm-locale=gu'), 'gu');
  assert.equal(localeFromCookie('hi'), 'hi');
  assert.equal(localeFromCookie('rm-locale=fr'), null);
  assert.equal(localeFromCookie('other=hi'), null);
  assert.equal(localeFromCookie(''), null);
  assert.equal(localeFromCookie(null), null);
  assert.equal(localeFromCookie('xrm-locale=hi'), null, 'a different cookie that ends in the same name is not ours');
});

test('Accept-Language: the highest q wins, ties keep the order written, only the first subtag counts', () => {
  assert.equal(localeFromAcceptLanguage('hi-IN,hi;q=0.9,en;q=0.8'), 'hi');
  assert.equal(localeFromAcceptLanguage('en;q=0.5, gu;q=0.9'), 'gu');
  assert.equal(localeFromAcceptLanguage('en-US,en;q=0.9'), 'en');
  assert.equal(localeFromAcceptLanguage('*, hi;q=0.1'), 'hi');
  assert.equal(localeFromAcceptLanguage('hi;q=0, en'), 'en', 'q=0 means "not acceptable"');
  assert.equal(localeFromAcceptLanguage(''), null);
  assert.equal(localeFromAcceptLanguage(null), null);
  assert.equal(localeFromAcceptLanguage('GU-in'), 'gu');
});

test('pickLocale: first shipped, offered language; English otherwise', () => {
  assert.equal(pickLocale(['xx', null, 'hi', 'gu']), 'hi');
  assert.equal(pickLocale(['hi', 'gu'], ['en', 'gu']), 'gu', 'a language the restaurant does not offer is skipped');
  assert.equal(pickLocale([undefined, null]), 'en');
  assert.equal(pickLocale(['ta'], ['en', 'hi']), 'en');
});

test('resolveLocaleFromRequest: ?lang= beats the cookie, the cookie beats Accept-Language', () => {
  assert.equal(resolveLocaleFromRequest({ lang: 'gu', cookie: 'rm-locale=hi', acceptLanguage: 'en' }), 'gu');
  assert.equal(resolveLocaleFromRequest({ cookie: 'rm-locale=hi', acceptLanguage: 'gu' }), 'hi');
  assert.equal(resolveLocaleFromRequest({ acceptLanguage: 'gu-IN,en;q=0.5' }), 'gu');
  assert.equal(resolveLocaleFromRequest({}), 'en');
  assert.equal(resolveLocaleFromRequest({ acceptLanguage: 'ta-IN' }), 'en', 'the browser\'s first language is the only one tried, as navigator.language is');
  assert.equal(resolveLocaleFromRequest({ cookie: 'rm-locale=hi', allowed: ['en', 'gu'] }), 'en');
  assert.equal(resolveLocaleFromRequest({ lang: 'hi', cookie: 'rm-locale=gu', allowed: ['en', 'gu'] }), 'gu', 'a ?lang= the restaurant does not offer falls through to the next');
});

test('the cookie string: a year, whole site, Lax; Secure only on https', () => {
  assert.equal(LOCALE_COOKIE, 'rm-locale');
  assert.equal(LOCALE_COOKIE_MAX_AGE, 31536000);
  assert.equal(localeCookie('hi'), 'rm-locale=hi; Max-Age=31536000; Path=/; SameSite=Lax');
  assert.equal(localeCookie('gu', true), 'rm-locale=gu; Max-Age=31536000; Path=/; SameSite=Lax; Secure');
  // What the cookie writes, the reader reads.
  assert.equal(localeFromCookie(localeCookie('gu').split(';')[0]), 'gu');
});
