// Finds the library dishes that a name typed by an owner stands for ("masaladosa", "gulab jaamun", a Hindi or a Gujarati name). PURE: only a relative
// import with its .ts extension and no @ alias, so node runs this file with type stripping (tests/unit/food-library.test.mjs).
//
// What counts as a match, best first (the score says which tier won; a weak match is never returned):
//   1. exact: the whole text equals a dish name in any of the three languages or one of its aliases (spaces ignored, so "masaladosa" is "masala dosa");
//   2. prefix: the text is the beginning of a name (while the owner is still typing); an alias counts only when the text is most of it. A prefix that ends
//      on a whole word ("paneer" in Paneer Tikka) beats one that stops inside a word ("bhaji" in Bhajiya);
//   3. words: every word of the text is a whole word of a name (the last word may be just the start of one, 3 letters or more), or the other way round: a
//      name of two words or more lies wholly inside the text ("special masala dosa" holds Masala Dosa; "dal fry" holds no name, so it finds nothing);
//   4. typo: ONLY when nothing above matched, one wrong, missing, extra or swapped letter in a word or a name of 5 letters or more (4 against 5 is allowed).
// Ties are broken by how common the dish is (COMMON), then by the order of the catalogue.
import { FOOD_LIBRARY, type FoodLibraryEntry } from './catalog.ts';

export type MatchReason = 'name' | 'alias' | 'prefix' | 'words' | 'typo';
export type LibraryMatch = { entry: FoodLibraryEntry; score: number; reason: MatchReason };

// ── normalizeName ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Indian-script folds, all spellings that owners mix up freely: the nukta dot, chandrabindu or anusvara, long or short i and u, and the two letters la.
const INDIC_FOLD: Record<string, string> = {
  '\u0901': '\u0902', '\u0a81': '\u0a82', // chandrabindu -> anusvara
  '\u0908': '\u0907', '\u090a': '\u0909', '\u0940': '\u093f', '\u0942': '\u0941', // Devanagari long i, long u (letters and signs) -> short
  '\u0a88': '\u0a87', '\u0a8a': '\u0a89', '\u0ac0': '\u0abf', '\u0ac2': '\u0ac1', // Gujarati long i, long u (letters and signs) -> short
  '\u0933': '\u0932', '\u0ab3': '\u0ab2', // retroflex la -> la
};

/**
 * One canonical spelling of a dish name, to compare two texts. Lower case; Latin accents removed (Indian-script signs are kept: they are letters);
 * punctuation and extra spaces collapsed; Indian digits to Western; the Indian-script folds above; and for Latin text only: ph to f, a doubled letter to one
 * ("jaamun" is "jamun", "tikka" is "tika"), and a word-final y to i ("idly" is "idli"). Both sides of every comparison go through it.
 */
export function normalizeName(text: string): string {
  let s = String(text ?? '').normalize('NFKD');
  s = s.replace(/[\u0300-\u036f]/g, '').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').toLowerCase();
  s = s.replace(/[\u093c\u0abc]/g, ''); // nukta, left by the decomposition of letters such as the Hindi za and rra
  s = s.replace(/[\u0901\u0a81\u0908\u090a\u0940\u0942\u0a88\u0a8a\u0ac0\u0ac2\u0933\u0ab3]/g, (c) => INDIC_FOLD[c]);
  s = s.replace(/[\u0966-\u096f\u0ae6-\u0aef]/g, (c) => String(c.charCodeAt(0) - (c.charCodeAt(0) >= 0x0ae6 ? 0x0ae6 : 0x0966)));
  s = s.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
  s = s.replace(/ph/g, 'f').replace(/([a-z])\1+/g, '$1');
  return s.split(' ').filter(Boolean).map((word) => (/^[a-z]{2,}y$/.test(word) ? `${word.slice(0, -1)}i` : word)).join(' ');
}

// ── The index ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Form = { norm: string; squash: string; len: number; tokens: string[]; alias: boolean };
type Row = { entry: FoodLibraryEntry; order: number; names: Form[]; aliases: Form[] };

const codePoints = (text: string): number => Array.from(text).length;
const MIN_PREFIX_SHARE_OF_ALIAS = 0.8; // typing "masala" must not find Chaas through its alias Masala Chaas: an alias is a prefix match only when the text is most of it
const STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'and', 'with', 'in']);

function formOf(text: string, alias: boolean): Form {
  const norm = normalizeName(text);
  const squash = norm.replace(/ /g, '');
  return { norm, squash, len: codePoints(squash), tokens: norm.split(' ').filter(Boolean), alias };
}

let rows: Row[] | null = null;
function index(): Row[] {
  rows ??= FOOD_LIBRARY.map((entry, order) => ({
    entry,
    order,
    names: [entry.name.en, entry.name.hi, entry.name.gu].map((text) => formOf(text, false)),
    aliases: entry.aliases.map((text) => formOf(text, true)),
  }));
  return rows;
}

/** The dishes people order most, best known first: they win a tie, so "biryani" or "dosa" lists the usual dish before the rare ones. */
const COMMON: readonly string[] = [
  'masala_dosa', 'paneer_butter_masala', 'dal_tadka', 'dal_makhani', 'chicken_biryani', 'veg_biryani', 'butter_chicken', 'butter_naan', 'masala_chai', 'pav_bhaji',
  'samosa', 'gulab_jamun', 'margherita_pizza', 'veg_burger', 'idli_sambar', 'aloo_paratha', 'paneer_tikka', 'chole_bhature', 'gujarati_thali', 'veg_hakka_noodles',
  'french_fries', 'jeera_rice', 'tandoori_roti', 'veg_momos', 'sweet_lassi', 'cold_coffee', 'veg_fried_rice', 'tomato_soup', 'jalebi', 'kheer',
];
const commonRank = new Map(COMMON.map((key, i) => [key, i] as const));

// ── Typos ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** True when the two texts differ by exactly one letter: substituted, inserted, deleted, or two neighbours swapped. */
function oneEdit(a: string, b: string): boolean {
  if (a === b) return false;
  const x = Array.from(a);
  const y = Array.from(b);
  if (Math.abs(x.length - y.length) > 1) return false;
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i += 1;
  const rest = (letters: string[], from: number) => letters.slice(from).join('');
  if (x.length === y.length) {
    if (rest(x, i + 1) === rest(y, i + 1)) return true;
    return x[i] === y[i + 1] && x[i + 1] === y[i] && rest(x, i + 2) === rest(y, i + 2);
  }
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return rest(short, i) === rest(long, i + 1);
}
/** One letter off, and long enough for that not to be an accident: the longer text has 5 letters or more and the shorter at least 4 ("dosai" for dosa, not "dal" for dahl). */
const typoClose = (a: string, b: string): boolean => {
  const [x, y] = [codePoints(a), codePoints(b)];
  return Math.max(x, y) >= 5 && Math.min(x, y) >= 4 && oneEdit(a, b);
};

// ── Scoring ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Hit = { score: number; reason: MatchReason };
const better = (a: Hit | null, b: Hit | null): Hit | null => (a && b ? (b.score > a.score ? b : a) : a ?? b);

/** True when the squashed text is exactly the first whole words of the form ("farmhouse" for Farm House Pizza, but not "bhaji" for Bhajia). */
function endsOnWord(form: Form, squash: string): boolean {
  let joined = '';
  for (const word of form.tokens) {
    joined += word;
    if (joined === squash) return true;
    if (joined.length > squash.length) return false;
  }
  return false;
}

/** Every query word must be a whole word of the name, each name word used once; the last query word may be only the start of one (3 letters or more). */
function wordsHit(form: Form, queryTokens: string[]): Hit | null {
  const free = form.tokens.slice();
  let starts = 0;
  for (const [i, word] of queryTokens.entries()) {
    let at = free.indexOf(word);
    if (at < 0 && i === queryTokens.length - 1 && codePoints(word) >= 3) {
      at = free.findIndex((candidate) => candidate.startsWith(word));
      if (at >= 0) starts += 1;
    }
    if (at < 0) return null;
    free.splice(at, 1);
  }
  const share = queryTokens.length / form.tokens.length; // how much of the name the text covers
  return { score: starts ? 40 + 8 * share : 50 + 18 * share, reason: 'words' };
}

/** The name is two words or more and every one of them is a whole word of the text, which says more ("special masala dosa" holds Masala Dosa). */
function containedHit(form: Form, queryTokens: string[]): Hit | null {
  if (form.tokens.length < 2 || form.tokens.length >= queryTokens.length) return null;
  const free = queryTokens.slice();
  for (const word of form.tokens) {
    const at = free.indexOf(word);
    if (at < 0) return null;
    free.splice(at, 1);
  }
  return { score: 40 + 6 * (form.tokens.length / queryTokens.length), reason: 'words' };
}

/** Like wordsHit but a word may be one letter off (see typoClose); at least one word must be. */
function typoWordsHit(form: Form, queryTokens: string[]): Hit | null {
  const free = form.tokens.slice();
  let typos = 0;
  for (const word of queryTokens) {
    let at = free.indexOf(word);
    if (at < 0) {
      at = free.findIndex((candidate) => typoClose(word, candidate));
      if (at >= 0) typos += 1;
    }
    if (at < 0) return null;
    free.splice(at, 1);
  }
  return typos ? { score: 30 + 8 * (queryTokens.length / form.tokens.length), reason: 'typo' } : null;
}

function strongHit(row: Row, query: string, squash: string, queryTokens: string[]): Hit | null {
  let hit: Hit | null = null;
  const length = codePoints(squash);
  for (const form of [...row.names, ...row.aliases]) {
    if (form.norm === query || form.squash === squash) hit = better(hit, { score: form.alias ? 95 : 100, reason: form.alias ? 'alias' : 'name' });
    else if (form.squash.startsWith(squash) && (!form.alias || length / form.len >= MIN_PREFIX_SHARE_OF_ALIAS)) {
      hit = better(hit, { score: endsOnWord(form, squash) ? 90 : 52, reason: 'prefix' });
    }
  }
  for (const form of row.names) hit = better(hit, wordsHit(form, queryTokens) ?? containedHit(form, queryTokens));
  return hit;
}

function typoHit(row: Row, squash: string, queryTokens: string[]): Hit | null {
  let hit: Hit | null = null;
  for (const form of [...row.names, ...row.aliases]) {
    if (typoClose(squash, form.squash)) hit = better(hit, { score: 40, reason: 'typo' });
  }
  for (const form of row.names) hit = better(hit, typoWordsHit(form, queryTokens));
  return hit;
}

/** The library dishes a typed name stands for, best first, at most `limit`. Empty for an empty or one-letter text and for anything that matches nothing well. */
export function matchLibrary(text: string, limit = 6): LibraryMatch[] {
  const query = normalizeName(text);
  const squash = query.replace(/ /g, '');
  if (limit < 1 || codePoints(squash) < 2) return [];
  const words = query.split(' ').filter(Boolean);
  const queryTokens = words.filter((word) => !STOP_WORDS.has(word));
  if (queryTokens.length === 0 || queryTokens.every((word) => codePoints(word) < 2)) return [];

  const pick = (find: (row: Row) => Hit | null) =>
    index().flatMap((row) => {
      const hit = find(row);
      return hit ? [{ row, ...hit }] : [];
    });
  let found = pick((row) => strongHit(row, query, squash, queryTokens));
  if (found.length === 0) found = pick((row) => typoHit(row, squash, queryTokens));

  const rank = (key: string) => commonRank.get(key) ?? COMMON.length;
  found.sort((a, b) => b.score - a.score || rank(a.row.entry.key) - rank(b.row.entry.key) || a.row.order - b.row.order);
  return found.slice(0, limit).map(({ row, score, reason }) => ({ entry: row.entry, score: Math.round(score * 10) / 10, reason }));
}
