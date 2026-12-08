// What a guest is told about an offer, and when to nudge: the facts only, as plain data. PURE (only `import type` and relative `.ts` imports, so
// tests/unit/offer-text.test.mjs runs it with node's type stripping); the words themselves live in src/i18n/messages/modules/guestPortal.ts and are put
// together by src/components/restaurant/OfferChips.tsx and src/components/guest/OfferNudge.tsx.
//
// A chip is built from the offer's FIELDS (kind, buyQty, getQty, percentOff, minSubtotal, maxDiscount, scope), never from the owner's title alone: a title
// can say anything ("Weekend special") while the fields are what the server really applies. The title is kept as the accessible detail.
import type { LocalizedText } from '../../i18n/types';
import type { MenuCategory, Offer, OfferScope } from '../services/types';
import { chooseOffer, offerDiscountPaise, unitsToNextFree } from './offers.ts';
import type { BasketLine } from './offers.ts';

// ── The chip ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The one-line claim of an offer. `percent` is the share taken off (100 = free for a buy-get offer). */
export type OfferHeadline =
  | { id: 'buyGetFree'; buy: number; get: number }
  | { id: 'buyGetPercent'; buy: number; get: number; percent: number }
  | { id: 'percentOff'; percent: number }
  | { id: 'percentOffMin'; percent: number; amount: number };

/** What a buy-get offer counts, in names a guest knows (resolved against the live menu). */
export type OfferScopeText =
  | { kind: 'whole' }
  | { kind: 'category'; name: LocalizedText }
  | { kind: 'dishes'; names: LocalizedText[]; more: number };

export interface OfferDescription {
  /** Null when the fields do not make a claim (a malformed offer): the caller falls back to the owner's title. */
  headline: OfferHeadline | null;
  /** Buy-get offers only; null for a percent offer, or when the menu does not know the category or dishes any more. */
  scope: OfferScopeText | null;
  /** Buy-get offers only (a percent offer carries its minimum in the headline): the order total needed. */
  minSubtotal: number | null;
  /** The cap on the discount, when the offer has one. */
  maxDiscount: number | null;
  /** The code a guest must type; null for an offer that applies by itself (its code is never shown to a guest). */
  typedCode: string | null;
}

/** How many dish names a chip lists before it says "+N". */
export const MAX_SCOPE_NAMES = 3;

function headlineOf(offer: Offer): OfferHeadline | null {
  const percent = offer.percentOff;
  if (!(percent > 0)) return null;
  if (offer.kind === 'buy_get') {
    const buy = offer.buyQty ?? 0;
    const get = offer.getQty ?? 0;
    if (!(buy >= 1) || !(get >= 1)) return null;
    return percent >= 100 ? { id: 'buyGetFree', buy, get } : { id: 'buyGetPercent', buy, get, percent };
  }
  return offer.minSubtotal > 0 ? { id: 'percentOffMin', percent, amount: offer.minSubtotal } : { id: 'percentOff', percent };
}

/** The scope in names. `null` when a category or every dish of the scope is gone from the menu (nothing true can be said about it). */
export function scopeText(scope: OfferScope | undefined, menu: readonly MenuCategory[]): OfferScopeText | null {
  if (!scope || scope.type === 'all') return { kind: 'whole' };
  if (scope.type === 'category') {
    const category = menu.find((c) => c.id === scope.categoryId);
    return category ? { kind: 'category', name: category.name } : null;
  }
  const dishes = new Map(menu.flatMap((c) => c.items).map((item) => [item.id, item] as const));
  const found = scope.itemIds.flatMap((id) => (dishes.has(id) ? [dishes.get(id)!.name] : []));
  if (found.length === 0) return null;
  return { kind: 'dishes', names: found.slice(0, MAX_SCOPE_NAMES), more: Math.max(0, found.length - MAX_SCOPE_NAMES) };
}

/** What a chip says about an offer, from its fields. `menu` names the category or dishes a buy-get offer counts. */
export function describeOffer(offer: Offer, menu: readonly MenuCategory[] = []): OfferDescription {
  const buyGet = offer.kind === 'buy_get';
  return {
    headline: headlineOf(offer),
    scope: buyGet ? scopeText(offer.scope, menu) : null,
    minSubtotal: buyGet && offer.minSubtotal > 0 ? offer.minSubtotal : null,
    maxDiscount: offer.maxDiscount != null && offer.maxDiscount > 0 ? offer.maxDiscount : null,
    typedCode: offer.autoApply === true ? null : offer.code,
  };
}

// ── The nudge ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** "Add 1 more Butter naan to get 1 free": the buy-get offer the guest is closest to, and what it needs. */
export interface Nudge {
  offer: Offer;
  /** More units of the offer's own dishes to add (1 or 2). */
  units: number;
  /** How many units become free (or discounted) with them. */
  free: number;
  /** The share taken off those units (100 = free). */
  percent: number;
  /** True when the offer already gives something now, so the next ones are "more". */
  more: boolean;
  /** What to add, in names; `whole` and null mean any dish. */
  scope: OfferScopeText | null;
}

const paise = (rupees: number) => Math.round(rupees * 100);
const stamp = (offer: Offer) => (offer.createdAt ? Date.parse(offer.createdAt) : 0);

/** The same scope rule as offers.ts (the blind oracle proves that one); tests/unit/offer-text.test.mjs checks the two agree on random baskets. */
function inScope(scope: OfferScope | undefined, line: BasketLine): boolean {
  if (!scope || scope.type === 'all') return true;
  if (scope.type === 'category') return line.categoryId === scope.categoryId;
  return scope.itemIds.includes(line.menuItemId ?? line.itemId);
}

/** How many units of the basket a buy-get offer counts. */
export function eligibleUnits(offer: Pick<Offer, 'scope'>, lines: readonly BasketLine[]): number {
  return lines.filter((line) => inScope(offer.scope, line)).reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * The buy-get offer to nudge about, or null. A candidate is an automatic buy-get offer (or the one the guest typed) that
 *  - is one or two units from its next free ones (`unitsToNextFree`), or just one once the offer already gives something (so the nudge goes quiet the moment
 *    the offer applies, and comes back only when the next free ones are a single dish away), and
 *  - already has a dish of its own in the basket (a guest who has not picked one of those dishes is not nudged), and
 *  - would really pay off if they were added: with those units on top, THIS offer is the one that wins and the discount is bigger than now. That one test
 *    covers an offer whose cap is already reached, one whose minimum order is not met yet, and one a better offer outweighs (the promise would not come true).
 * Percent offers never nudge. Among several, the fewest units wins, then the bigger saving, then the older offer, then the smaller code.
 */
export function pickNudge(lines: readonly BasketLine[], offers: readonly Offer[], promoCode: string | null, menu: readonly MenuCategory[] = []): Nudge | null {
  const typed = promoCode ? (offers.find((offer) => offer.code === promoCode) ?? null) : null;
  const automatic = offers.filter((offer) => offer.autoApply === true);
  const before = chooseOffer(lines, typed, automatic).discountPaise;

  const candidates: { offer: Offer; units: number; gain: number; more: boolean }[] = [];
  for (const offer of offers) {
    if (offer.kind !== 'buy_get') continue;
    if (offer.autoApply !== true && offer.code !== typed?.code) continue;
    const units = unitsToNextFree(offer, lines);
    const more = offerDiscountPaise(offer, lines) > 0;
    if (units === null || units < 1 || units > (more ? 1 : 2)) continue;
    const eligible = lines.filter((line) => inScope(offer.scope, line) && line.quantity > 0);
    if (eligible.length === 0) continue;
    const cheapest = eligible.reduce((a, b) => (paise(b.price) < paise(a.price) ? b : a));
    const added: BasketLine = { ...cheapest, itemId: `${cheapest.itemId}#nudge`, menuItemId: cheapest.menuItemId ?? cheapest.itemId, quantity: units };
    const result = chooseOffer([...lines, added], typed, automatic);
    const gain = result.discountPaise - before;
    if (result.offer?.code === offer.code && gain > 0) candidates.push({ offer, units, gain, more });
  }
  candidates.sort((a, b) => a.units - b.units || b.gain - a.gain || stamp(a.offer) - stamp(b.offer) || (a.offer.code < b.offer.code ? -1 : a.offer.code > b.offer.code ? 1 : 0));
  const best = candidates[0];
  if (!best) return null;
  return {
    offer: best.offer,
    units: best.units,
    free: best.offer.getQty ?? 1,
    percent: best.offer.percentOff,
    more: best.more,
    scope: scopeText(best.offer.scope, menu),
  };
}
