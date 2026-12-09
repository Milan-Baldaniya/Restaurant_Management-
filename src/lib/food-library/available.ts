// Which library pictures really exist, and what the dish editor may offer from them. The catalogue (catalog.ts) names 120 dishes, but a picture is only
// there once the owner has made it and `npm run library:process` has written it, so everything the editor shows is limited to the keys that
// `public/food-library/manifest.json` lists: a name that matches a dish with no picture yet suggests nothing, and the Browse dialog never shows a gap.
// PURE: only relative imports with their .ts extension and no @ alias, so node runs this file with type stripping (tests/unit/library-available.test.mjs).
// The manifest is read once per page load (`loadAvailableKeys`); suggest() and browse() take the keys as an argument so they can be tested without a network.
import { FOOD_LIBRARY, GROUP_ORDER, type FoodLibraryEntry, type FoodLibraryGroup } from './catalog.ts';
import { matchLibrary, type LibraryMatch } from './match.ts';

/** Where the processing script writes the list of finished pictures: `{ version: 1, generatedAt, entries: [{ key, bytes }] }`. */
export const MANIFEST_URL = '/food-library/manifest.json';

const ENTRY_BY_KEY: ReadonlyMap<string, FoodLibraryEntry> = new Map(FOOD_LIBRARY.map((entry) => [entry.key, entry] as const));
const NONE: ReadonlySet<string> = new Set<string>();

/**
 * The keys a manifest lists that are dishes of the catalogue. Anything else is ignored (a key the catalogue does not know, a malformed row, a missing or empty
 * file): the manifest is written by a script and read by a browser, so a bad one must show no pictures and never break the editor.
 */
export function keysFromManifest(json: unknown): ReadonlySet<string> {
  const entries = json !== null && typeof json === 'object' ? (json as { entries?: unknown }).entries : undefined;
  const keys = new Set<string>();
  if (!Array.isArray(entries)) return keys;
  for (const entry of entries) {
    const key = entry !== null && typeof entry === 'object' ? (entry as { key?: unknown }).key : undefined;
    if (typeof key === 'string' && ENTRY_BY_KEY.has(key)) keys.add(key);
  }
  return keys;
}

type Fetcher = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

let loaded: ReadonlySet<string> | null = null;
let pending: Promise<ReadonlySet<string>> | null = null;

/** The keys read so far: empty until `loadAvailableKeys` has finished (or when the manifest could not be read). */
export const availableKeys = (): ReadonlySet<string> => loaded ?? NONE;

/**
 * Reads the manifest once and remembers the keys for the life of the page; every later call (another dish editor) gets the same answer without a request. A
 * read that fails (offline, a missing file) answers with no keys and is NOT remembered, so the next call tries again.
 */
export function loadAvailableKeys(fetcher: Fetcher = (url) => fetch(url)): Promise<ReadonlySet<string>> {
  if (loaded) return Promise.resolve(loaded);
  if (!pending) {
    pending = fetcher(MANIFEST_URL)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`manifest: ${MANIFEST_URL} answered with an error`))))
      .then((json) => (loaded = keysFromManifest(json)))
      .catch(() => {
        pending = null;
        return NONE;
      });
  }
  return pending;
}

/** The catalogue entry of a key, or null for a key the catalogue does not know. */
export const entryOf = (key: string | null | undefined): FoodLibraryEntry | null => (key ? ENTRY_BY_KEY.get(key) ?? null : null);

/** Forgets what was read (for tests). */
export function resetAvailableKeys(): void {
  loaded = null;
  pending = null;
}

/**
 * The library dishes that stand for a typed name AND have a picture, best first (`matchLibrary` over the whole catalogue first, then the filter, so a dish
 * with a picture is never crowded out by better matches that have none). Empty for an empty name and when no picture exists.
 */
export function suggest(name: string, keys: ReadonlySet<string> = availableKeys(), limit = 3): LibraryMatch[] {
  if (keys.size === 0 || limit < 1) return [];
  return matchLibrary(name, FOOD_LIBRARY.length)
    .filter((match) => keys.has(match.entry.key))
    .slice(0, limit);
}

/**
 * `suggest` for a dish whose name is written in more than one language: each text is matched, a dish found by several keeps its best score, and the result is
 * ordered by score (a tie keeps the order the texts were given in).
 */
export function suggestAny(names: readonly string[], keys: ReadonlySet<string> = availableKeys(), limit = 3): LibraryMatch[] {
  const best = new Map<string, LibraryMatch>();
  for (const name of names) {
    for (const match of suggest(name, keys, FOOD_LIBRARY.length)) {
      const seen = best.get(match.entry.key);
      if (!seen || match.score > seen.score) best.set(match.entry.key, match);
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, Math.max(0, limit));
}

export type BrowseGroup = { group: FoodLibraryGroup; entries: FoodLibraryEntry[] };

/**
 * The pictures that exist, grouped in the order of `GROUP_ORDER`; a group with no picture is left out. Without a search the dishes keep the catalogue's order. A
 * search of two letters or more keeps only the dishes `matchLibrary` finds (in any of the three languages, by name or alias), best match first inside its group;
 * a shorter one is not a search yet and shows everything.
 */
export function browse(keys: ReadonlySet<string> = availableKeys(), query = ''): BrowseGroup[] {
  const text = query.trim();
  const ordered: readonly FoodLibraryEntry[] = [...text].length >= 2 ? matchLibrary(text, FOOD_LIBRARY.length).map((match) => match.entry) : FOOD_LIBRARY;
  const present = ordered.filter((entry) => keys.has(entry.key));
  return GROUP_ORDER.map((group) => ({ group, entries: present.filter((entry) => entry.group === group) })).filter((section) => section.entries.length > 0);
}
