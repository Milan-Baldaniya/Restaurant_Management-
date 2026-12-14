// Server side of the dictionary (docs/perf/contracts/i18n-api.md). No 'use client': a Server Component or a route handler imports this to
//   - decide the visitor's language from the request (`resolveLocaleFromRequest`), and
//   - hand a surface its words as props (`getSurfaceMessages`), so the first paint is already in the visitor's language and the client
//     does not have to fetch a dictionary before it can show text.
import { localeFromAcceptLanguage, localeFromCookie, pickLocale } from './locale-detect';
import type { Tree } from './catalog';
import { SURFACE_KEYS } from './surfaces/keys.generated';
import { SURFACE_GROUPS } from './surfaces/loaders';
import type { Surface } from './surfaces/meta';
import type { Locale } from './types';

export { LOCALE_COOKIE } from './locale-detect';
export { SURFACES, type Surface } from './surfaces/meta';

export interface LocaleRequest {
  /** The raw `Cookie` header, or just the value of `rm-locale`. */
  cookie?: string | null;
  /** The raw `Accept-Language` header. */
  acceptLanguage?: string | null;
  /** The `?lang=` query value, when the page has it (an explicit choice beats the saved one, as in the browser). */
  lang?: string | null;
  /** The languages the restaurant offers; English is always allowed. Defaults to every shipped language. */
  allowed?: readonly Locale[];
}

/** The language the browser would pick for this request: `?lang=`, then the `rm-locale` cookie, then the primary `Accept-Language` tag, then English. */
export function resolveLocaleFromRequest({ cookie, acceptLanguage, lang, allowed }: LocaleRequest): Locale {
  return pickLocale([lang, localeFromCookie(cookie), localeFromAcceptLanguage(acceptLanguage)], allowed);
}

const cache = new Map<string, Readonly<Record<string, string>>>();

function valueAt(tree: Tree | undefined, path: string): string | undefined {
  let node: string | Tree | undefined = tree;
  for (const part of path.split('.')) {
    if (node && typeof node === 'object' && part in node) node = node[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

/**
 * The words one surface needs in one language, flat (`'menu.add': 'Add'`): exactly the keys the code of that surface uses (listed in
 * surfaces/keys.generated.ts by scripts/i18n-surfaces.mjs), none of the rest. A key the language has no translation for is left out (the
 * client then falls back to English). The result is cached per process and must not be changed.
 */
export async function getSurfaceMessages(surface: Surface, locale: Locale): Promise<Readonly<Record<string, string>>> {
  const id = `${surface}:${locale}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const [base, own] = await Promise.all([SURFACE_GROUPS.base[locale](), SURFACE_GROUPS[surface][locale]()]);
  const flat: Record<string, string> = {};
  for (const key of SURFACE_KEYS[surface]) {
    const dot = key.indexOf('.');
    const ns = key.slice(0, dot);
    const value = valueAt(own.default[ns] ?? base.default[ns], key.slice(dot + 1));
    if (value !== undefined) flat[key] = value;
  }
  cache.set(id, Object.freeze(flat));
  return flat;
}
