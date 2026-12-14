// The dictionary store: which namespaces are loaded, in which language, and how a key is looked up. No React in here (the provider in
// ./index.tsx subscribes to it), so the same code runs on the server, in the browser and in unit tests.
//
//   registerSurface(id, en, { hi, gu })   a part of the app (./surfaces/*.ts, imported by that part's layout) hands over the English of the
//                                         namespaces it uses, statically, so the very first render has words, and the loaders of the other
//                                         languages, which are fetched only when the visitor reads that language
//   wantLocale('hi')                      "this language is in use": fetch it for every registered surface; resolves when it is there
//   translate(locale, key, vars, seed)    the string: seed -> the language -> English -> the key itself
//
// Order of lookup and why: a language that is not loaded yet reads as English (what the page showed before this speed work, too: the
// first render was always English and the visitor's language came a moment later), and a key that is nowhere reads as the key, loudly in
// development. A namespace no surface registered is fetched on first use, so a forgotten registration costs a flash, not a broken page.
import { FLAGS } from '@/lib/flags';
import { detectBrowserLocale } from './browser';
import type { Tree, TreeModule } from './catalog';
import { DEFAULT_LOCALE, LOCALES, type Locale } from './types';

export type SurfaceTrees = Record<string, Tree>;
export type SurfaceLoader = () => Promise<{ default: SurfaceTrees }>;
export type Vars = Record<string, string | number>;
export interface Seed {
  locale: Locale;
  dictionary: Record<string, string>;
}

const store: Record<Locale, Map<string, Tree>> = { en: new Map(), hi: new Map(), gu: new Map() };
const surfaces = new Map<string, { namespaces: string[]; loaders: Partial<Record<Locale, SurfaceLoader>> }>();
const wanted = new Set<Locale>();
const inFlight = new Map<string, Promise<void>>();
const loaded = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

const isBrowser = typeof window !== 'undefined';

/** Bumped whenever a language finishes loading after the first render; the provider re-renders on it so words appear. */
export const getRegistryVersion = (): number => version;
export function subscribeRegistry(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function bump() {
  version += 1;
  for (const listener of listeners) listener();
}

// ── Registering ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export function registerSurface(id: string, en: SurfaceTrees, loaders: Partial<Record<Locale, SurfaceLoader>> = {}): void {
  const namespaces = Object.keys(en);
  for (const ns of namespaces) store.en.set(ns, en[ns]);
  surfaces.set(id, { namespaces, loaders });
  if (!isBrowser) return;
  // "Kicked off as early as the locale is known": the first surface to register finds out which language this browser reads (the same
  // rule the provider applies after mount) and starts fetching it now, before React has rendered anything.
  if (wanted.size === 0) {
    const locale = detectBrowserLocale();
    if (locale !== DEFAULT_LOCALE) void wantLocale(locale);
  }
  for (const locale of wanted) void loadSurface(id, locale);
  if (FLAGS.EAGER_I18N) void loadEverything();
}

/** Loads the language of one registered surface (once; a failed load is forgotten so the next call retries). */
function loadSurface(id: string, locale: Locale): Promise<void> {
  if (locale === DEFAULT_LOCALE) return Promise.resolve();
  const key = `${id}:${locale}`;
  const hit = inFlight.get(key);
  if (hit) return hit;
  const loader = surfaces.get(id)?.loaders[locale];
  if (!loader) return Promise.resolve();
  const promise = loader().then(
    (module) => {
      for (const [ns, tree] of Object.entries(module.default)) store[locale].set(ns, tree);
      loaded.add(key);
      bump();
    },
    () => {
      inFlight.delete(key);
    },
  );
  inFlight.set(key, promise);
  return promise;
}

/** The language is in use: fetch it for every surface registered now and for every one registered later. Never rejects. */
export function wantLocale(locale: Locale): Promise<void> {
  wanted.add(locale);
  if (locale === DEFAULT_LOCALE) return Promise.resolve();
  return Promise.all([...surfaces.keys()].map((id) => loadSurface(id, locale))).then(() => undefined);
}

/** True when every registered surface has the language ready (English always is). */
export function isLocaleReady(locale: Locale): boolean {
  if (locale === DEFAULT_LOCALE) return true;
  return [...surfaces.entries()].every(([id, s]) => !s.loaders[locale] || loaded.has(`${id}:${locale}`));
}

// ── A namespace nobody registered ──────────────────────────────────────────────────────────────────────────────────────────────

const loadingNamespaces = new Map<string, Promise<void>>();
const warned = new Set<string>();

/** Fetches one namespace (English and the languages in use) from the catalog. Fire and forget: its arrival bumps the version. */
function loadNamespace(ns: string): Promise<void> {
  const hit = loadingNamespaces.get(ns);
  if (hit) return hit;
  const promise = import('./catalog')
    .then(async ({ CATALOG }) => {
      const loaders = (CATALOG as Record<string, Record<Locale, () => Promise<TreeModule>> | undefined>)[ns];
      if (!loaders) return;
      const languages: Locale[] = [DEFAULT_LOCALE, ...[...wanted].filter((l) => l !== DEFAULT_LOCALE)];
      await Promise.all(
        languages.map(async (locale) => {
          store[locale].set(ns, (await loaders[locale]()).default);
        }),
      );
      bump();
    })
    .catch(() => {
      loadingNamespaces.delete(ns);
    });
  loadingNamespaces.set(ns, promise);
  return promise;
}

/** Every namespace, English and the languages in use: the escape hatch (FLAGS.EAGER_I18N), not the normal path. */
function loadEverything(): Promise<void> {
  return import('./catalog').then(({ CATALOG }) => Promise.all(Object.keys(CATALOG).map(loadNamespace)).then(() => undefined));
}

function reportMissing(key: string) {
  const ns = key.split('.')[0];
  if (store.en.has(ns)) {
    if (process.env.NODE_ENV !== 'production' && !warned.has(key)) {
      warned.add(key);
      console.error(`[i18n] t('${key}'): the namespace "${ns}" has no such key`);
    }
    return;
  }
  if (isBrowser) void loadNamespace(ns);
  if (process.env.NODE_ENV === 'production' || warned.has(ns)) return;
  warned.add(ns);
  console.error(
    `[i18n] t('${key}'): the namespace "${ns}" is not registered for this page. It is fetched on demand now (a flash of the key); to fix it, ` +
      'run `node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --write` and commit src/i18n/surfaces.',
  );
}

// ── Looking up ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

function lookup(locale: Locale, key: string): string | undefined {
  const dot = key.indexOf('.');
  if (dot < 0) return undefined;
  let node: unknown = store[locale].get(key.slice(0, dot));
  if (node === undefined) return undefined;
  for (const part of key.slice(dot + 1).split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

export function resolveMessage(locale: Locale, key: string, seed?: Seed): string {
  // A seeded dictionary is the whole of its language for this page (server HTML and client first render read the same words).
  if (seed && seed.locale === locale) {
    const hit = seed.dictionary[key];
    if (hit !== undefined) return hit;
    if (process.env.NODE_ENV !== 'production' && locale !== DEFAULT_LOCALE) console.warn(`[i18n] "${key}" is not in the seeded ${locale} dictionary; showing English`);
  } else {
    const hit = lookup(locale, key);
    if (hit !== undefined) return hit;
  }
  const english = lookup(DEFAULT_LOCALE, key) ?? (seed?.locale === DEFAULT_LOCALE ? seed.dictionary[key] : undefined);
  if (english !== undefined) return english;
  reportMissing(key);
  return key;
}

export function translate(locale: Locale, key: string, vars?: Vars, seed?: Seed): string {
  const raw = resolveMessage(locale, key, seed);
  return vars ? raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m)) : raw;
}

/** For tests: forget everything registered. */
export function resetRegistryForTests(): void {
  for (const l of LOCALES) store[l].clear();
  surfaces.clear();
  wanted.clear();
  inFlight.clear();
  loaded.clear();
  loadingNamespaces.clear();
  warned.clear();
  version = 0;
}
