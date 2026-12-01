// What the menu page shows: the filters (kept in the address, so a reload or a shared link keeps them) and the pure functions that
// apply them. Filtering runs in the browser over the one menu the service returns, which is fast for hundreds of dishes because the
// text each dish is searched by is built once per load, not per keystroke.
import type { Locale, LocalizedText } from '@/i18n/types';
import type { Dietary, MenuCategory, MenuItem } from '@/lib/services/types';

export type DietKey = Dietary | 'none';
export type AvailabilityFilter = 'all' | 'available' | 'soldout';
export type SortKey = 'menu' | 'name' | 'price-asc' | 'price-desc';

export interface MenuFilters {
  q: string;
  /** A category id, or '' for all. */
  cat: string;
  /** Empty means every marker. */
  diet: DietKey[];
  avail: AvailabilityFilter;
  popular: boolean;
  sort: SortKey;
}

export const NO_FILTERS: MenuFilters = { q: '', cat: '', diet: [], avail: 'all', popular: false, sort: 'menu' };

export const DIET_KEYS: DietKey[] = ['veg', 'non_veg', 'egg', 'none'];
const SORTS: SortKey[] = ['menu', 'name', 'price-asc', 'price-desc'];
const AVAILABILITIES: AvailabilityFilter[] = ['all', 'available', 'soldout'];

/** The query-string keys this page owns; every other key (`lang`, say) is left alone when the address is rewritten. */
const KEYS = ['q', 'cat', 'diet', 'avail', 'pop', 'sort'] as const;

export function filtersFromParams(params: { get(name: string): string | null }): MenuFilters {
  const diet = (params.get('diet') ?? '').split(',').filter((d): d is DietKey => (DIET_KEYS as string[]).includes(d));
  const avail = params.get('avail') as AvailabilityFilter;
  const sort = params.get('sort') as SortKey;
  return {
    q: params.get('q') ?? '',
    cat: params.get('cat') ?? '',
    diet: DIET_KEYS.filter((d) => diet.includes(d)),
    avail: AVAILABILITIES.includes(avail) ? avail : 'all',
    popular: params.get('pop') === '1',
    sort: SORTS.includes(sort) ? sort : 'menu',
  };
}

/** The query string for `current` with these filters in it: empty values are left out so a clean page has a clean address. */
export function queryWith(current: string, f: MenuFilters): string {
  const params = new URLSearchParams(current);
  for (const key of KEYS) params.delete(key);
  if (f.q.trim()) params.set('q', f.q.trim());
  if (f.cat) params.set('cat', f.cat);
  if (f.diet.length > 0) params.set('diet', f.diet.join(','));
  if (f.avail !== 'all') params.set('avail', f.avail);
  if (f.popular) params.set('pop', '1');
  if (f.sort !== 'menu') params.set('sort', f.sort);
  return params.toString();
}

/** Filters that narrow the list, without the sort. */
export const isFiltering = (f: MenuFilters) => Boolean(f.q.trim() || f.cat || f.diet.length > 0 || f.avail !== 'all' || f.popular);

/** Anything that differs from the plain menu, the sort included: dishes cannot be moved in a changed view. */
export const isChanged = (f: MenuFilters) => isFiltering(f) || f.sort !== 'menu';

/** How many of the panel's own controls are set (the search box shows its own state). */
export const panelCount = (f: MenuFilters) => (f.cat ? 1 : 0) + (f.diet.length > 0 ? 1 : 0) + (f.avail !== 'all' ? 1 : 0) + (f.popular ? 1 : 0) + (f.sort !== 'menu' ? 1 : 0);

// ── Applying them ─────────────────────────────────────────────────────────────────────────────────────────────────────

const allText = (text: LocalizedText) => Object.values(text).filter(Boolean).join(' ');

/** What a dish is searched by: its name and description in every language, lower-cased, built once per load. */
export function searchIndex(categories: MenuCategory[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const c of categories) {
    for (const item of c.items) index.set(item.id, `${allText(item.name)} ${allText(item.description)}`.normalize('NFC').toLowerCase());
  }
  return index;
}

export interface DishGroup {
  category: MenuCategory;
  /** The dishes that match, in the chosen order. */
  items: MenuItem[];
}

export interface MenuView {
  groups: DishGroup[];
  shown: number;
  total: number;
}

function matches(item: MenuItem, f: MenuFilters, terms: string[], index: Map<string, string>): boolean {
  if (terms.length > 0) {
    const text = index.get(item.id) ?? '';
    if (!terms.every((term) => text.includes(term))) return false;
  }
  if (f.diet.length > 0 && !f.diet.includes(item.dietary ?? 'none')) return false;
  if (f.avail === 'available' && !item.isAvailable) return false;
  if (f.avail === 'soldout' && item.isAvailable) return false;
  if (f.popular && !item.isPopular) return false;
  return true;
}

export function buildView(
  categories: MenuCategory[],
  f: MenuFilters,
  index: Map<string, string>,
  nameOf: (text: LocalizedText) => string,
  locale: Locale,
): MenuView {
  const terms = f.q.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean);
  const filtering = isFiltering(f);
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  const order: Record<SortKey, ((a: MenuItem, b: MenuItem) => number) | null> = {
    menu: null,
    name: (a, b) => collator.compare(nameOf(a.name), nameOf(b.name)),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
  };
  const compare = order[f.sort];

  const groups: DishGroup[] = [];
  let shown = 0;
  let total = 0;
  for (const category of categories) {
    total += category.items.length;
    if (f.cat && category.id !== f.cat) continue;
    let items = filtering ? category.items.filter((item) => matches(item, f, terms, index)) : category.items;
    if (compare) items = [...items].sort(compare);
    // While narrowing, a category with nothing in it is not worth a heading; on the plain menu it is shown, so it can be filled.
    if (filtering && items.length === 0) continue;
    shown += items.length;
    groups.push({ category, items });
  }
  return { groups, shown, total };
}
