// Which offer applies to a basket and how much it takes off: the TypeScript side of docs/menu/offer-rules-spec.md, Part 2. PURE (the unit tests run this
// file with node's type stripping, and the cart, the demo restaurant's order placement and the tests share it). The live database applies the same rules in
// `app.offer_discount` and `place_order` (migration 20261210120000); tests/db/offers-auto.test.mjs proves the two, and the blind oracle, agree to the paisa.
import type { Offer, OfferScope } from '../services/types';

/** One line of a basket: the unit price already includes the chosen options. */
export interface BasketLine {
  /** The line's identity (the cart line key). */
  itemId: string;
  /** The dish; scope `items` matches this (falls back to `itemId` for a dish without options). */
  menuItemId?: string | null;
  categoryId?: string;
  price: number;
  quantity: number;
}

export type OfferRule = Pick<Offer, 'code' | 'percentOff' | 'minSubtotal' | 'maxDiscount' | 'kind' | 'buyQty' | 'getQty' | 'scope' | 'autoApply' | 'createdAt'>;

const paise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (p: number) => p / 100;
/** `numerator / denominator` rounded half up (both non-negative integers below 2^53). */
const divideRounded = (numerator: number, denominator: number) => Math.floor((numerator * 2 + denominator) / (denominator * 2));

export const subtotalPaise = (lines: readonly BasketLine[]): number => lines.reduce((sum, line) => sum + paise(line.price) * line.quantity, 0);

function inScope(scope: OfferScope | undefined, line: BasketLine): boolean {
  if (!scope || scope.type === 'all') return true;
  if (scope.type === 'category') return line.categoryId === scope.categoryId;
  return scope.itemIds.includes(line.menuItemId ?? line.itemId);
}

/** How many eligible units a buy-get offer counts in this basket. */
function eligibleUnits(offer: OfferRule, lines: readonly BasketLine[]): number {
  return lines.filter((line) => inScope(offer.scope, line)).reduce((sum, line) => sum + line.quantity, 0);
}

/** The discount of ONE offer on a basket, in paise (0 when the offer is not applicable). Spec Part 2, "The discount of one offer on a basket". */
export function offerDiscountPaise(offer: OfferRule, lines: readonly BasketLine[]): number {
  const subtotal = subtotalPaise(lines);
  if (subtotal < paise(offer.minSubtotal)) return 0;
  const bps = paise(offer.percentOff);
  let discount: number;
  if (offer.kind === 'buy_get') {
    const buy = offer.buyQty ?? 0;
    const get = offer.getQty ?? 0;
    if (buy < 1 || get < 1) return 0;
    let free = Math.floor(eligibleUnits(offer, lines) / (buy + get)) * get;
    if (free < 1) return 0;
    let freePaise = 0;
    const eligible = lines.filter((line) => inScope(offer.scope, line)).map((line) => ({ unit: paise(line.price), quantity: line.quantity }));
    eligible.sort((a, b) => a.unit - b.unit);
    for (const { unit, quantity } of eligible) {
      const take = Math.min(free, quantity);
      freePaise += unit * take;
      free -= take;
      if (free === 0) break;
    }
    discount = divideRounded(freePaise * bps, 10000);
  } else {
    discount = divideRounded(subtotal * bps, 10000);
  }
  if (offer.maxDiscount !== null && offer.maxDiscount !== undefined) discount = Math.min(discount, paise(offer.maxDiscount));
  return Math.max(0, Math.min(discount, subtotal));
}

/** How many more eligible units the guest must add for the NEXT free unit ("add 1 more, get 1 free"); null for a percent offer. */
export function unitsToNextFree(offer: OfferRule, lines: readonly BasketLine[]): number | null {
  if (offer.kind !== 'buy_get' || !offer.buyQty || !offer.getQty) return null;
  const group = offer.buyQty + offer.getQty;
  const have = eligibleUnits(offer, lines);
  return (Math.floor(have / group) + 1) * group - have;
}

export interface ChosenOffer {
  /** The winning offer, or null. */
  offer: OfferRule | null;
  discountPaise: number;
  /** True when the winner applied without the typed code. */
  auto: boolean;
  /** A typed code was given and is not applicable here (below the minimum, nothing free yet, ...): the server would refuse the order. */
  typedRejected: boolean;
}

const stamp = (offer: OfferRule) => (offer.createdAt ? Date.parse(offer.createdAt) : 0);

/**
 * The one offer that applies (spec Part 2, "Which offer applies"): the candidates are the automatic offers plus the typed one; the largest discount wins;
 * ties go to the typed code, then the older offer, then the smaller code. A typed offer that is not applicable is flagged (`typedRejected`); one that merely
 * loses to a better automatic offer is not. The caller passes offers that are active, inside their window and not used up (`guest_offers` returns only those); only an
 * offer with `autoApply === true` counts as automatic (a missing field never turns a typed-code offer into an automatic one).
 */
export function chooseOffer(lines: readonly BasketLine[], typed: OfferRule | null, autoOffers: readonly OfferRule[]): ChosenOffer {
  const typedDiscount = typed ? offerDiscountPaise(typed, lines) : 0;
  const typedRejected = Boolean(typed) && typedDiscount <= 0;
  const candidates = autoOffers
    .filter((offer) => offer.autoApply === true && offer.code !== typed?.code)
    .map((offer) => ({ offer, discount: offerDiscountPaise(offer, lines), isTyped: false }));
  if (typed && !typedRejected) candidates.push({ offer: typed, discount: typedDiscount, isTyped: true });
  const winners = candidates
    .filter((candidate) => candidate.discount > 0)
    .sort((a, b) => b.discount - a.discount || Number(b.isTyped) - Number(a.isTyped) || stamp(a.offer) - stamp(b.offer) || (a.offer.code < b.offer.code ? -1 : a.offer.code > b.offer.code ? 1 : 0));
  const best = winners[0];
  return { offer: best ? best.offer : null, discountPaise: best ? best.discount : 0, auto: best ? !best.isTyped : false, typedRejected };
}

export interface OrderPricing {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  taxRateBps: number;
  /** The offer that applied (null when none). */
  offer: OfferRule | null;
  auto: boolean;
  typedRejected: boolean;
}

/** The totals of a basket, exactly as the server bills it: subtotal, the winning offer's discount, GST on what is left, total. */
export function priceBasket(lines: readonly BasketLine[], taxRateBps: number, typed: OfferRule | null, autoOffers: readonly OfferRule[]): OrderPricing {
  const subtotal = subtotalPaise(lines);
  const chosen = chooseOffer(lines, typed, autoOffers);
  const tax = divideRounded((subtotal - chosen.discountPaise) * taxRateBps, 10000);
  return {
    subtotal: toRupees(subtotal),
    discount: toRupees(chosen.discountPaise),
    tax: toRupees(tax),
    total: toRupees(subtotal - chosen.discountPaise + tax),
    taxRateBps,
    offer: chosen.offer,
    auto: chosen.auto,
    typedRejected: chosen.typedRejected,
  };
}
