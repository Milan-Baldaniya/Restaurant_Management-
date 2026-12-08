// What the cart shows as the bill: the lines, GST, the offers the restaurant runs and the code the guest typed, put together the way the server does it. PURE
// (only `import type` and relative `.ts` imports, so tests/unit/cart-pricing.test.mjs runs it with node's type stripping). The rules are in offers.ts
// (docs/menu/offer-rules-spec.md, Part 2); this file only decides WHICH offers go in: the automatic ones, plus the typed one.
import type { AppliedOffer, Offer, Order, OrderTotals } from '../services/types';
import { priceBasket } from './offers.ts';
import type { BasketLine } from './offers.ts';

export interface CartPricing {
  /** Subtotal, the winning offer's discount, GST on what is left, total: what the server will bill. */
  totals: OrderTotals;
  /** The offer that applies, as an order would record it (`auto` is true when no code was needed); null when none. */
  applied: AppliedOffer | null;
  /** The offer the guest TYPED a code for. This is the only offer an order carries: an automatic offer is never sent, the server chooses it. */
  typed: Offer | null;
  /** The typed code is not applicable to this basket (below its minimum, nothing free yet): the server would refuse the order, so the cart does not place it. */
  typedRejected: boolean;
  /** The typed code is applicable but a better automatic offer wins, so the code is not used (the order is fine). */
  typedOutranked: boolean;
  /** The saved code names no live offer any more (it ended or was removed since the guest typed it). */
  typedUnknown: boolean;
}

/**
 * The bill of a basket. `offers` are the restaurant's live offers (what `getOffers` returns); an offer applies without a code only when it has `autoApply`,
 * and every other offer is only a candidate once its code is `promoCode`.
 */
export function priceCart(lines: readonly BasketLine[], taxRateBps: number, offers: readonly Offer[], promoCode: string | null): CartPricing {
  const typed = promoCode ? (offers.find((offer) => offer.code === promoCode) ?? null) : null;
  const automatic = offers.filter((offer) => offer.autoApply === true);
  const priced = priceBasket(lines, taxRateBps, typed, automatic);
  const winner = priced.offer ? (offers.find((offer) => offer.code === priced.offer!.code) ?? null) : null;
  return {
    totals: { subtotal: priced.subtotal, discount: priced.discount, tax: priced.tax, total: priced.total, taxRateBps: priced.taxRateBps },
    applied: winner ? { code: winner.code, title: winner.title, kind: winner.kind ?? 'percent', auto: priced.auto } : null,
    typed,
    typedRejected: priced.typedRejected,
    typedOutranked: typed !== null && !priced.typedRejected && winner?.code !== typed.code,
    typedUnknown: Boolean(promoCode) && typed === null,
  };
}

/**
 * The offer a placed order got: what the server recorded (`offer`), or, for an order saved before offers were recorded (the demo's older orders, a restaurant
 * whose server predates it), just the code that was typed. Null when the order had no offer.
 */
export function appliedOfferOf(order: Pick<Order, 'offer' | 'promoCode'>): AppliedOffer | null {
  if (order.offer) return order.offer;
  return order.promoCode ? { code: order.promoCode, title: {}, kind: 'percent', auto: false } : null;
}
