// What the browser knows about the visitor's language. Client only (every function checks for `window`); the server decides with
// ./locale-detect.ts from the request instead.
import { localeCookie, localeFromCookie, pickLocale } from './locale-detect';
import { DEFAULT_LOCALE, LOCALES, type Locale } from './types';

/** localStorage key of the saved choice (unchanged since the first release). */
export const LOCALE_STORAGE_KEY = 'rm:v1:locale';

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null; // blocked storage
  }
}

/** `?lang=`, then the saved choice, then the browser's language, among the languages on offer; English otherwise. */
export function detectBrowserLocale(allowed: readonly Locale[] = LOCALES): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  const fromQuery = new URLSearchParams(window.location.search).get('lang');
  return pickLocale([fromQuery, readSaved(), navigator.language?.slice(0, 2)], allowed);
}

/** Saves the choice where the next visit (and the server) can read it. */
export function saveLocaleChoice(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* the choice just won't persist */
  }
  writeLocaleCookie(locale);
}

/** Mirrors a language into the `rm-locale` cookie (1 year, path /, SameSite=Lax) so a server-rendered page can read it. */
export function writeLocaleCookie(locale: Locale): void {
  try {
    document.cookie = localeCookie(locale, window.location.protocol === 'https:');
  } catch {
    /* cookies blocked: the server falls back to Accept-Language */
  }
}

/** A choice saved before the cookie existed lives only in localStorage: copy it, so the server sees it from the next request on. */
export function mirrorSavedChoiceToCookie(): void {
  const saved = readSaved();
  if (saved !== 'en' && saved !== 'hi' && saved !== 'gu') return;
  try {
    if (localeFromCookie(document.cookie) !== saved) writeLocaleCookie(saved);
  } catch {
    /* cookies blocked */
  }
}
