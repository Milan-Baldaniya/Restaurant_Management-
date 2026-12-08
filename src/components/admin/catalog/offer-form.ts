// The offer editor's form as plain data: the text boxes an owner is typing (a DRAFT), what is wrong with them, the offer they turn into, and the sentences that say
// what an offer does. No React, so tests/unit/offer-form.test.mjs runs it in node (through the `@/` alias helper).
//
// Two kinds of offer share one form. A PERCENT offer takes a percent off the order. A BUY X GET Y offer makes the cheapest Y of every X + Y eligible dishes free
// (or cheaper): `percentOff` is then the discount on those dishes (100 = free, 50 = half price), and `scope` says which dishes count (the whole menu, one
// category, or up to 50 chosen dishes). The rules are docs/menu/offer-rules-spec.md, Part 2; the numbers the database accepts are in services/offer-fields.ts.
import type { MessageKey } from '@/i18n';
import { BUY_GET_MAX, BUY_GET_MIN, SCOPE_ITEMS_MAX } from '@/lib/services/offer-fields';
import type { MenuCategory, Offer, OfferScope } from '@/lib/services/types';
import {
  OFFER_CODE_PATTERN, amountText, emptyTexts, fromLocalInput, hasAnyText, localizedOf, parseAmount, parseWhole, textsOf, toLocalInput, type Texts,
} from './catalog-utils';

export type OfferKind = 'percent' | 'buy_get';
/** What the dishes a guest gets cost: free (100% off), half price (50% off) or another percent. */
export type FreeMode = 'free' | 'half' | 'other';
export type ScopeChoice = 'all' | 'category' | 'items';

export interface OfferDraft {
  code: string;
  kind: OfferKind;
  /** Percent offers: the percent taken off the order. */
  percent: string;
  /** Buy X get Y offers: X and Y, and what the Y dishes cost. */
  buy: string;
  get: string;
  freeMode: FreeMode;
  freePercent: string;
  scope: ScopeChoice;
  categoryId: string;
  itemIds: string[];
  /** Applies without a code. */
  auto: boolean;
  minimum: string;
  maximum: string;
  isActive: boolean;
  /** `datetime-local` values: the browser's own time zone, no offset. */
  startsAt: string;
  endsAt: string;
  limit: string;
  titles: Texts;
  descriptions: Texts;
}

export type OfferField = 'code' | 'percent' | 'buy' | 'get' | 'freePercent' | 'category' | 'items' | 'minimum' | 'maximum' | 'limit' | 'startsAt' | 'endsAt' | 'title';
export type OfferProblems = Partial<Record<OfferField, MessageKey>>;

/** The order the form shows its fields in: the first one with a problem gets the focus. */
export const OFFER_FIELD_ORDER: OfferField[] = ['code', 'percent', 'buy', 'get', 'freePercent', 'category', 'items', 'minimum', 'maximum', 'limit', 'startsAt', 'endsAt', 'title'];
/** The element each field's problem puts the focus on. */
export const OFFER_FIELD_ID: Record<OfferField, string> = {
  code: 'offer-code',
  percent: 'offer-percent',
  buy: 'offer-buy',
  get: 'offer-get',
  freePercent: 'offer-free-percent',
  category: 'offer-category',
  items: 'offer-items-search',
  minimum: 'offer-minimum',
  maximum: 'offer-maximum',
  limit: 'offer-limit',
  startsAt: 'offer-starts',
  endsAt: 'offer-ends',
  title: 'offer-title',
};

const HALF = 50;
const FREE = 100;

/** The menu's dish ids, or null while the menu has not been loaded (then nothing can be said about whether a dish or category still exists). */
export const menuDishIds = (menu: readonly MenuCategory[] | null): Set<string> | null => (menu ? new Set(menu.flatMap((category) => category.items.map((item) => item.id))) : null);

export function draftOf(offer: Offer | null): OfferDraft {
  const base: OfferDraft = {
    code: '',
    kind: 'percent',
    percent: '',
    buy: '1',
    get: '1',
    freeMode: 'free',
    freePercent: '',
    scope: 'all',
    categoryId: '',
    itemIds: [],
    auto: false,
    minimum: '0',
    maximum: '',
    isActive: true,
    startsAt: '',
    endsAt: '',
    limit: '',
    titles: emptyTexts(),
    descriptions: emptyTexts(),
  };
  if (!offer) return base;
  const buyGet = offer.kind === 'buy_get';
  const scope: OfferScope = offer.scope ?? { type: 'all' };
  return {
    ...base,
    code: offer.code,
    kind: buyGet ? 'buy_get' : 'percent',
    percent: buyGet ? '' : String(offer.percentOff),
    buy: buyGet && offer.buyQty != null ? String(offer.buyQty) : '1',
    get: buyGet && offer.getQty != null ? String(offer.getQty) : '1',
    freeMode: !buyGet || offer.percentOff === FREE ? 'free' : offer.percentOff === HALF ? 'half' : 'other',
    freePercent: buyGet && offer.percentOff !== FREE && offer.percentOff !== HALF ? String(offer.percentOff) : '',
    scope: buyGet ? scope.type : 'all',
    categoryId: buyGet && scope.type === 'category' ? scope.categoryId : '',
    itemIds: buyGet && scope.type === 'items' ? [...scope.itemIds] : [],
    auto: offer.autoApply === true,
    minimum: amountText(offer.minSubtotal),
    maximum: amountText(offer.maxDiscount),
    isActive: offer.isActive !== false,
    startsAt: toLocalInput(offer.startsAt),
    endsAt: toLocalInput(offer.endsAt),
    limit: offer.maxRedemptions == null ? '' : String(offer.maxRedemptions),
    titles: textsOf(offer.title),
    descriptions: textsOf(offer.description),
  };
}

/** A whole number from `min` to `max` as typed, else null. */
function wholeIn(raw: string, min: number, max: number): number | null {
  const value = parseWhole(raw);
  return value !== null && value >= min && value <= max ? value : null;
}

/** The percent taken off the dishes a guest gets (buy X get Y), or null while "Other discount" has no valid percent. */
export function freeShare(draft: Pick<OfferDraft, 'freeMode' | 'freePercent'>): number | null {
  if (draft.freeMode === 'free') return FREE;
  if (draft.freeMode === 'half') return HALF;
  return wholeIn(draft.freePercent, 1, 100);
}

/** The dishes the offer counts: the chosen ones the menu still has (every chosen one while the menu is not loaded). */
export function liveItemIds(draft: Pick<OfferDraft, 'itemIds'>, menu: readonly MenuCategory[] | null): string[] {
  const known = menuDishIds(menu);
  const unique = [...new Set(draft.itemIds)];
  return known ? unique.filter((id) => known.has(id)) : unique;
}

/** True when a chosen dish is no longer on the menu (it is left out when the offer is saved). */
export const hasGoneDishes = (draft: Pick<OfferDraft, 'itemIds'>, menu: readonly MenuCategory[] | null): boolean => liveItemIds(draft, menu).length < new Set(draft.itemIds).size;

export const categoryIsGone = (categoryId: string, menu: readonly MenuCategory[] | null): boolean => !!categoryId && !!menu && !menu.some((category) => category.id === categoryId);

/** What is wrong with the form, field by field. `auto` is automatic translation (one language is enough for the title). */
export function problemsOf(draft: OfferDraft, takenCodes: string[], auto: boolean, menu: readonly MenuCategory[] | null): OfferProblems {
  const found: OfferProblems = {};
  const code = draft.code.trim().toUpperCase();
  if (!/^[A-Z0-9]*$/.test(code)) found.code = 'adminCatalog.offers.codeInvalid';
  else if (!OFFER_CODE_PATTERN.test(code)) found.code = 'adminCatalog.offers.codeLength';
  else if (takenCodes.includes(code)) found.code = 'adminCatalog.offers.codeTaken';

  if (draft.kind === 'percent') {
    if (wholeIn(draft.percent, 1, 100) === null) found.percent = 'adminCatalog.offers.percentInvalid';
  } else {
    if (wholeIn(draft.buy, BUY_GET_MIN, BUY_GET_MAX) === null) found.buy = 'adminCatalog.offers.buyInvalid';
    if (wholeIn(draft.get, BUY_GET_MIN, BUY_GET_MAX) === null) found.get = 'adminCatalog.offers.getInvalid';
    if (freeShare(draft) === null) found.freePercent = 'adminCatalog.offers.freePercentInvalid';
    if (draft.scope === 'category') {
      if (!draft.categoryId) found.category = 'adminCatalog.offers.categoryRequired';
      else if (categoryIsGone(draft.categoryId, menu)) found.category = 'adminCatalog.offers.categoryGone';
    }
    if (draft.scope === 'items') {
      const count = liveItemIds(draft, menu).length;
      if (count < 1) found.items = 'adminCatalog.offers.itemsRequired';
      else if (count > SCOPE_ITEMS_MAX) found.items = 'adminCatalog.offers.itemsTooMany';
    }
  }

  if (parseAmount(draft.minimum) === null) found.minimum = 'adminCatalog.offers.minimumInvalid';
  if (draft.maximum.trim()) {
    const cap = parseAmount(draft.maximum);
    if (cap === null || cap <= 0) found.maximum = 'adminCatalog.offers.maximumInvalid';
  }
  if (draft.limit.trim()) {
    const limit = /^\d{1,7}$/.test(draft.limit.trim()) ? Number(draft.limit.trim()) : 0;
    if (limit < 1) found.limit = 'adminCatalog.offers.limitInvalid';
  }
  const starts = fromLocalInput(draft.startsAt);
  const ends = fromLocalInput(draft.endsAt);
  if (draft.startsAt.trim() && !starts) found.startsAt = 'adminCatalog.offers.timeInvalid';
  if (draft.endsAt.trim() && !ends) found.endsAt = 'adminCatalog.offers.timeInvalid';
  else if (starts && ends && Date.parse(ends) <= Date.parse(starts)) found.endsAt = 'adminCatalog.offers.endBeforeStart';
  // With automatic translation any one language is enough (the others are made from it); without it English is the one that is required.
  if (auto ? !hasAnyText(draft.titles) : !draft.titles.en.trim()) found.title = auto ? 'adminCatalog.offers.titleRequiredAny' : 'adminCatalog.offers.titleRequired';
  return found;
}

/**
 * The offer the form describes. A field that is not valid yet reads as nothing (0, no scope), so this is also what the live preview shows while the owner is still
 * typing; `problemsOf` is what stops a save. A percent offer always counts the whole menu, and a buy X get Y offer takes only the dishes the menu still has.
 */
export function offerFromDraft(draft: OfferDraft, menu: readonly MenuCategory[] | null): Offer {
  const buyGet = draft.kind === 'buy_get';
  const scope: OfferScope = !buyGet || draft.scope === 'all' ? { type: 'all' } : draft.scope === 'category' ? { type: 'category', categoryId: draft.categoryId } : { type: 'items', itemIds: liveItemIds(draft, menu) };
  const cap = draft.maximum.trim() ? parseAmount(draft.maximum) : null;
  return {
    code: draft.code.trim().toUpperCase(),
    title: localizedOf(draft.titles),
    description: localizedOf(draft.descriptions),
    percentOff: (buyGet ? freeShare(draft) : wholeIn(draft.percent, 1, 100)) ?? 0,
    minSubtotal: parseAmount(draft.minimum) ?? 0,
    maxDiscount: cap,
    kind: draft.kind,
    buyQty: buyGet ? wholeIn(draft.buy, BUY_GET_MIN, BUY_GET_MAX) : null,
    getQty: buyGet ? wholeIn(draft.get, BUY_GET_MIN, BUY_GET_MAX) : null,
    scope,
    autoApply: draft.auto,
    isActive: draft.isActive,
    // null clears a time, so an offer that had a window can be opened up again.
    startsAt: fromLocalInput(draft.startsAt),
    endsAt: fromLocalInput(draft.endsAt),
    maxRedemptions: draft.limit.trim() ? Number(draft.limit.trim()) : null,
  };
}

// ── What an offer says about itself ───────────────────────────────────────────────────────────────────────────────────────────────

type Say = (key: MessageKey, vars?: Record<string, string | number>) => string;

const isBuyGet = (offer: Pick<Offer, 'kind'>) => offer.kind === 'buy_get';
const hasCounts = (offer: Pick<Offer, 'buyQty' | 'getQty'>) => (offer.buyQty ?? 0) >= 1 && (offer.getQty ?? 0) >= 1;

/** "Buy 1 get 1 free", "Buy 2 get 1 at half price", "Buy 1 get 1 at 30% off", or "10% off". Null while the fields do not say anything yet. */
export function offerHeadline(offer: Offer, t: Say): string | null {
  if (!(offer.percentOff > 0)) return null;
  if (!isBuyGet(offer)) return t('adminCatalog.offers.summaryPercent', { percent: offer.percentOff });
  if (!hasCounts(offer)) return null;
  const vars = { buy: offer.buyQty as number, get: offer.getQty as number };
  if (offer.percentOff >= FREE) return t('adminCatalog.offers.summaryBuyGetFree', vars);
  if (offer.percentOff === HALF) return t('adminCatalog.offers.summaryBuyGetHalf', vars);
  return t('adminCatalog.offers.summaryBuyGetPercent', { ...vars, percent: offer.percentOff });
}

/**
 * The one line that says what an offer is, in the order of the offers list: "10% off · min ₹300 · up to ₹100" for a percent offer (always with its minimum and
 * cap, or "no minimum" and "no limit"); "Buy 1 get 1 free" for a buy X get Y offer, with a minimum and a cap only when it has them.
 */
export function offerSummary(offer: Offer, t: Say, currency: (amount: number) => string): string {
  const parts: (string | null)[] = [offerHeadline(offer, t)];
  const min = offer.minSubtotal > 0 ? t('adminCatalog.offers.summaryMin', { amount: currency(offer.minSubtotal) }) : null;
  const cap = offer.maxDiscount === null || offer.maxDiscount === undefined ? null : t('adminCatalog.offers.summaryCap', { amount: currency(offer.maxDiscount) });
  if (isBuyGet(offer)) parts.push(min, cap);
  else parts.push(min ?? t('adminCatalog.offers.summaryNoMin'), cap ?? t('adminCatalog.offers.summaryNoCap'));
  return parts.filter((part): part is string => part !== null).join(' · ');
}

/**
 * One sentence that states the rule of a buy X get Y offer in plain words ("The cheapest 1 of every 2 eligible items is free; add-ons on a free item are free too.").
 * Null for a percent offer, or while the counts are not valid yet.
 */
export function offerRuleSentence(offer: Offer, t: Say): string | null {
  if (!isBuyGet(offer) || !hasCounts(offer) || !(offer.percentOff > 0)) return null;
  const get = offer.getQty as number;
  const total = (offer.buyQty as number) + get;
  const form = get === 1 ? 'One' : 'Many';
  const vars = { get, total, percent: offer.percentOff };
  if (offer.percentOff >= FREE) return t(`adminCatalog.offers.ruleFree${form}`, vars);
  if (offer.percentOff === HALF) return t(`adminCatalog.offers.ruleHalf${form}`, vars);
  return t(`adminCatalog.offers.rulePercent${form}`, vars);
}

/** What an offer counts, for its chip in the list. `menu` is null while it is not loaded: nothing is then reported as gone, and a category has no name yet. */
export type OfferScopeInfo =
  | { kind: 'all' }
  | { kind: 'category'; name: MenuCategory['name'] | null; gone: boolean }
  | { kind: 'items'; count: number; gone: boolean };

/** A percent offer counts the whole menu (a scope means nothing to it). Dishes and categories the menu no longer has are not counted; with none left the chip says so. */
export function offerScopeInfo(offer: Offer, menu: readonly MenuCategory[] | null): OfferScopeInfo {
  const scope = offer.scope;
  if (!isBuyGet(offer) || !scope || scope.type === 'all') return { kind: 'all' };
  if (scope.type === 'category') {
    const category = menu?.find((c) => c.id === scope.categoryId);
    return { kind: 'category', name: category ? category.name : null, gone: !!menu && !category };
  }
  const known = menuDishIds(menu);
  const count = known ? scope.itemIds.filter((id) => known.has(id)).length : scope.itemIds.length;
  return { kind: 'items', count, gone: !!known && count === 0 };
}
