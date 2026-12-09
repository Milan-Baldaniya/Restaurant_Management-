// The pure part of the new guest menu page (docs/menu/guest-v2-spec.md): which dishes the round "+" adds at once, which diet tabs to show, which offer leads the
// offer line and how an offer reads, the tag a card shows, and the running index that decides which plates load first. PURE: only `import type` and relative `.ts`
// imports, so tests/unit/guest-menu-v2.test.mjs runs it with node's type stripping; the components in this folder draw what this file decides.
import type { MessageKey } from '../../../i18n';
import { resolveLocalizedText, type Locale } from '../../../i18n/types.ts';
import { isLibraryImage } from '../../../lib/food-library/library-image.ts';
import { isCombo } from '../../../lib/menu/links.ts';
import { badgesToShow, groupIsRequired } from '../../../lib/menu/options.ts';
import { canOrder } from '../../../lib/ordering/cart-lines.ts';
import { describeOffer, type OfferHeadline, type OfferScopeText } from '../../../lib/ordering/offer-text.ts';
import { defaultChoiceIds } from '../../../lib/ordering/price-basket.ts';
import type { DishBadge, Dietary, MenuCategory, MenuItem, Offer } from '../../../lib/services/types';

// ── Adding a dish from its card ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Whether the round "+" on a card adds the dish at once: it can be ordered, it has no required choice (a size, a thali's groups) and it is not a combo. Everything else
 * opens the sheet, where the guest chooses. A dish with only optional extras is added as it comes (its defaults), and its extras are one tap away on its sheet.
 */
export function canQuickAdd(item: Pick<MenuItem, 'isAvailable' | 'options'>): boolean {
  const options = item.options ?? [];
  return canOrder({ isAvailable: item.isAvailable, options }) && !options.some(groupIsRequired) && !isCombo({ options });
}

/** The choices a quick add puts on the line: the dish's own defaults, the same ones its sheet starts with. */
export const quickAddChoices = (item: Pick<MenuItem, 'options'>): string[] => defaultChoiceIds({ options: item.options ?? [] });

// ── The page's layout decisions ────────────────────────────────────────────────────────────────────────────────────────────────

/** How many plates load at once (the rest are lazy): the first four on the screen. */
export const PRIORITY_PLATES = 4;
export const isPriorityPlate = (index: number): boolean => index < PRIORITY_PLATES;

/** Where each section's first card sits among all the cards of the page, so the first four plates (whatever section they are in) can load at once. */
export function sectionStarts(counts: readonly number[]): number[] {
  const starts: number[] = [];
  let seen = 0;
  for (const count of counts) {
    starts.push(seen);
    seen += count;
  }
  return starts;
}

/** The "Popular" section shows first when there are popular dishes to say so about (a single one is not a section) and the guest has not searched or filtered. */
export const showsPopular = (popularCount: number, filtering: boolean): boolean => !filtering && popularCount >= 2;

const DIET_ORDER: readonly Dietary[] = ['veg', 'non_veg', 'egg'];

/** The kinds of dish the menu really has, in the order the tabs show them. Fewer than two kinds is nothing to filter: the page then draws no diet tabs. */
export function dietKinds(categories: readonly { items: readonly Pick<MenuItem, 'dietary'>[] }[]): Dietary[] {
  const found = new Set<Dietary>();
  for (const category of categories) for (const item of category.items) if (item.dietary) found.add(item.dietary);
  return DIET_ORDER.filter((kind) => found.has(kind));
}
export const showsDietTabs = (kinds: readonly Dietary[]): boolean => kinds.length >= 2;

// ── What the page shows: one list of dishes ────────────────────────────────────────────────────────────────────────────────────

/** The dishes of a list that match the diet filter; no kind chosen is every dish. (`useMenuBrowse` filters the categories this way; the Popular list is filtered here.) */
export function filterByDiet<T extends Pick<MenuItem, 'dietary'>>(items: readonly T[], diets: ReadonlySet<Dietary>): T[] {
  return diets.size === 0 ? [...items] : items.filter((item) => !!item.dietary && diets.has(item.dietary));
}

/** The id the Popular tab of the band has (`category-popular`); no category can have it, a category's id is the database's own. */
export const POPULAR_ID = 'popular';

/** What the page shows under its title: the search results (every dish that matches, across the categories), the Popular list, or one category. */
export interface PageView<T = MenuItem> {
  kind: 'results' | 'popular' | 'category';
  /** The band tab that is chosen: `POPULAR_ID`, a category's id, or null while the search results are shown (nothing in the band is chosen then). */
  tabId: string | null;
  items: T[];
}

/**
 * Decides what the new menu's page shows (docs/menu/guest-v2-spec.md, section 3). With a search typed it is the results: every item of `visible` (the categories already
 * filtered by the search and the diet) in one flat list. Otherwise the chosen tab: Popular, when the menu has popular dishes to say so about and the guest has chosen it
 * (it is what a guest sees first), with the diet filter applied to it; else the category `activeId`, with only its dishes that pass the filter (an empty list when none
 * does: the page then offers to clear the filters). `popularChosen` is whether the guest has not picked a category since the page opened.
 */
export function pageView<T extends Pick<MenuItem, 'dietary'>>(input: {
  searching: boolean;
  popularChosen: boolean;
  activeId: string | undefined;
  visible: readonly { id: string; items: readonly T[] }[];
  popular: readonly T[];
  diets: ReadonlySet<Dietary>;
}): PageView<T> {
  const { searching, popularChosen, activeId, visible, popular, diets } = input;
  if (searching) return { kind: 'results', tabId: null, items: visible.flatMap((category) => category.items) };
  if (popularChosen && showsPopular(popular.length, false)) return { kind: 'popular', tabId: POPULAR_ID, items: filterByDiet(popular, diets) };
  return { kind: 'category', tabId: activeId ?? null, items: [...(visible.find((category) => category.id === activeId)?.items ?? [])] };
}

/** True when a dish that is shown uses a library picture, so the foot of the menu says the pictures are for illustration. */
export const showsLibraryNote = (categories: readonly { items: readonly Pick<MenuItem, 'imageUrl'>[] }[]): boolean =>
  categories.some((category) => category.items.some((item) => isLibraryImage(item.imageUrl)));

// ── The tag on a card ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const BADGE_KEY: Record<'popular' | DishBadge, MessageKey> = {
  popular: 'menu.popular',
  best_seller: 'menu.badges.bestSeller',
  chef_special: 'menu.badges.chefSpecial',
  must_try: 'menu.badges.mustTry',
  todays_special: 'menu.badges.todaysSpecial',
  new: 'menu.badges.new',
  combo: 'menu.badges.combo',
  thali: 'menu.badges.thali',
};

/** The one tag a card shows next to the diet mark: "Popular" first (while the dish can be ordered), then the dish's tags by priority; null when it has none. */
export function cardTag(item: Pick<MenuItem, 'badges' | 'isPopular' | 'isAvailable' | 'options'>): { badge: 'popular' | DishBadge; key: MessageKey } | null {
  const options = item.options ?? [];
  const [badge] = badgesToShow(item.badges ?? [], item.isPopular && canOrder({ isAvailable: item.isAvailable, options }), 1);
  return badge ? { badge, key: BADGE_KEY[badge] } : null;
}

// ── Offers ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const stamp = (offer: Offer) => (offer.createdAt ? Date.parse(offer.createdAt) || 0 : 0);

/**
 * The offers in the order the offer line tells them: the ones that apply by themselves first (a guest has nothing to do), then the larger share off, then the lower
 * minimum order, then the older offer, then the smaller code. The first one is the one the line says in words.
 */
export function rankOffers(offers: readonly Offer[]): Offer[] {
  return [...offers].sort(
    (a, b) =>
      Number(b.autoApply === true) - Number(a.autoApply === true) ||
      b.percentOff - a.percentOff ||
      a.minSubtotal - b.minSubtotal ||
      stamp(a) - stamp(b) ||
      (a.code < b.code ? -1 : a.code > b.code ? 1 : 0),
  );
}

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

/** What a buy-get offer counts, in names a guest knows ("Butter naan", "Paneer tikka, Corn chaat +2", "Starters"); null for the whole order. */
export function scopeNames(scope: OfferScopeText | null, locale: Locale, count: (n: number) => string): string | null {
  if (!scope || scope.kind === 'whole') return null;
  if (scope.kind === 'category') return resolveLocalizedText(scope.name, locale);
  const names = scope.names.map((name) => resolveLocalizedText(name, locale)).join(', ');
  return scope.more > 0 ? `${names} +${count(scope.more)}` : names;
}

function headlineText(h: OfferHeadline, t: Translate, number: (n: number) => string, currency: (n: number) => string): string {
  switch (h.id) {
    case 'buyGetFree':
      return t('guestPortal.chipBuyGetFree', { buy: number(h.buy), get: number(h.get) });
    case 'buyGetPercent':
      return t('guestPortal.chipBuyGetPercent', { buy: number(h.buy), get: number(h.get), percent: number(h.percent) });
    case 'percentOff':
      return t('guestPortal.chipPercent', { percent: number(h.percent) });
    case 'percentOffMin':
      return t('guestPortal.chipPercentMin', { percent: number(h.percent), amount: currency(h.amount) });
  }
}

export interface OfferWords {
  code: string;
  /** The claim on its own ("Buy 1 Get 1 free", "10% off on ₹300 or more"), or the owner's title when the fields make no claim. */
  headline: string;
  /** One sentence for the offer line: the claim and what it counts ("Buy 1 Get 1 free on Hara bhara kebab"). */
  line: string;
  /** What it counts and its conditions, joined: "On Starters · On orders of ₹300 or more"; empty when there is nothing more to say. */
  details: string;
  /** The code a guest must type; null for an offer that applies by itself. */
  typedCode: string | null;
  auto: boolean;
  /** The owner's title, read out for screen readers. */
  title: string;
}

/** An offer in words, built from its own fields (never from the owner's title alone: a title can say anything while the fields are what the server applies). */
export function offerWords(
  offer: Offer,
  categories: readonly MenuCategory[],
  ctx: { t: Translate; locale: Locale; number: (n: number) => string; currency: (n: number) => string },
): OfferWords {
  const { t, locale, number, currency } = ctx;
  const info = describeOffer(offer, categories);
  const title = resolveLocalizedText(offer.title, locale);
  const headline = info.headline ? headlineText(info.headline, t, number, currency) : title;
  const names = scopeNames(info.scope, locale, number);
  const line = info.scope ? (names ? t('guestMenuV2.offerLineOn', { headline, names }) : t('guestMenuV2.offerLineAny', { headline })) : headline;
  const details = [
    info.scope ? (names ? t('guestPortal.chipScopeOn', { names }) : t('guestPortal.chipScopeAny')) : null,
    info.minSubtotal !== null ? t('guestPortal.chipMinOrder', { amount: currency(info.minSubtotal) }) : null,
    info.maxDiscount !== null ? t('guestPortal.chipUpTo', { amount: currency(info.maxDiscount) }) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');
  return { code: offer.code, headline, line, details, typedCode: info.typedCode, auto: offer.autoApply === true, title };
}
