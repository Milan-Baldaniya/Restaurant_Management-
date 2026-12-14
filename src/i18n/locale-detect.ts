// Which language a visitor reads, decided from plain strings so the browser (LocaleProvider) and the server (a page that renders the
// first paint in the visitor's language, docs/perf/contracts/i18n-api.md) use ONE rule. No React, no `window`, safe in a Server Component.
//
// The rule is the one the browser applied before the speed program: an explicit `?lang=` first, then the choice the visitor saved, then the
// browser's own language, then English; a language the restaurant does not offer is skipped.
import { DEFAULT_LOCALE, LOCALES, isLocale, type Locale } from './types';

/** The cookie that mirrors the saved choice (localStorage `rm:v1:locale`) so the server can read it. 1 year, path /, SameSite=Lax. */
export const LOCALE_COOKIE = 'rm-locale';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** The `rm-locale` value out of a `Cookie` header (`a=1; rm-locale=hi; b=2`), or a bare value (`hi`); null when absent or not a language. */
export function localeFromCookie(cookie: string | null | undefined): Locale | null {
  if (!cookie) return null;
  const bare = cookie.trim();
  if (isLocale(bare)) return bare;
  for (const part of cookie.split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== LOCALE_COOKIE) continue;
    const value = part.slice(eq + 1).trim();
    return isLocale(value) ? value : null;
  }
  return null;
}

/**
 * The primary language of an `Accept-Language` header: the highest-q tag (ties keep the order written), its first subtag. This is what
 * `navigator.language` is in the browser, so server and client agree. Null when the header is empty or names nothing.
 */
export function localeFromAcceptLanguage(header: string | null | undefined): string | null {
  if (!header) return null;
  let best: { tag: string; q: number } | null = null;
  for (const raw of header.split(',')) {
    const [tagPart, ...params] = raw.trim().split(';');
    const tag = tagPart.trim();
    if (!tag || tag === '*') continue;
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!(q > 0)) continue;
    if (!best || q > best.q) best = { tag, q };
  }
  return best ? best.tag.split('-')[0].toLowerCase() : null;
}

/** The first of `?lang=`, the saved choice, the browser's language that is a shipped language the restaurant offers; else English. */
export function pickLocale(candidates: ReadonlyArray<string | null | undefined>, allowed: readonly Locale[] = LOCALES): Locale {
  const pick = candidates.find((c): c is Locale => isLocale(c) && allowed.includes(c));
  return pick ?? DEFAULT_LOCALE;
}

/** The `document.cookie` string that saves a choice. `secure` is for https pages. */
export function localeCookie(locale: Locale, secure = false): string {
  return `${LOCALE_COOKIE}=${locale}; Max-Age=${LOCALE_COOKIE_MAX_AGE}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
}
