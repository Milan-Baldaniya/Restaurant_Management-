// The demo restaurant's offers, treated the way the live server treats them (docs/menu/offer-rules-spec.md, Part 2; migration 20261210120000): which offers a
// guest can see (`guest_offers`), which one an order gets and what is kept on it (`place_order`). The money itself is `priceBasket` from
// src/lib/ordering/offers.ts, the very code the cart runs, proved equal to the blind oracle. PURE: it takes the stored offers and returns new objects, so
// tests/unit/mock-orders.test.mjs runs it in node.
import { priceBasket, type BasketLine, type OrderPricing } from '@/lib/ordering/offers';
import type { AppliedOffer, Offer } from '../types';

/**
 * The creation time of an offer that has none: a record saved before offers carried one, or rewritten by the owner's editor. It is older than every seed
 * offer, as the oldest offer would be, so an exact tie between two offers still has exactly one answer.
 */
export const UNDATED = '1970-01-01T00:00:00.000Z';

const stampOf = (value: string | undefined): number => {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(time) ? time : 0;
};

/** What `guest_offers` and `place_order` both require of an offer: switched on, inside its window, and not used up. */
export function isLive(offer: Offer, now = Date.now()): boolean {
  return (
    offer.isActive !== false &&
    (!offer.startsAt || Date.parse(offer.startsAt) <= now) &&
    (!offer.endsAt || Date.parse(offer.endsAt) > now) &&
    (offer.maxRedemptions == null || (offer.redeemedCount ?? 0) < offer.maxRedemptions)
  );
}

/**
 * An offer as `guest_offers` sends it: the new fields always present (`kind` is `percent` and `autoApply` is false for a record that predates them),
 * and none of the owner-only fields (when it runs, how often it was used).
 */
export function asGuestOffer(offer: Offer): Offer {
  const kind = offer.kind === 'buy_get' ? 'buy_get' : 'percent';
  return {
    code: offer.code,
    title: offer.title,
    description: offer.description,
    percentOff: offer.percentOff,
    minSubtotal: offer.minSubtotal,
    maxDiscount: offer.maxDiscount ?? null,
    kind,
    buyQty: kind === 'buy_get' ? (offer.buyQty ?? null) : null,
    getQty: kind === 'buy_get' ? (offer.getQty ?? null) : null,
    scope: offer.scope ?? { type: 'all' },
    autoApply: offer.autoApply === true,
    createdAt: offer.createdAt ?? UNDATED,
  };
}

/** The offers a guest sees right now, oldest first and then by code (the order `guest_offers` uses). */
export function guestOffers(offers: readonly Offer[], now = Date.now()): Offer[] {
  return offers
    .filter((offer) => isLive(offer, now))
    .map(asGuestOffer)
    .sort((a, b) => stampOf(a.createdAt) - stampOf(b.createdAt) || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
}

/** What the guest typed, as the server reads it: trimmed and upper-cased; nothing typed is `null`. */
export const typedCodeOf = (code: string | null | undefined): string | null => (code ?? '').trim().toUpperCase() || null;

export type OfferOutcome =
  /** The order may go ahead with this pricing; `winner` is the offer that applied (null when none did). */
  | { ok: true; pricing: OrderPricing; winner: Offer | null }
  /** A typed code that is not applicable (unknown, switched off, outside its window, used up, below its minimum, or worth nothing on this basket): the order is refused. */
  | { ok: false };

/**
 * `place_order`'s choice of offer and its totals. The candidates are the automatic offers that are live plus the typed code, which is looked up in the
 * STORED offers (the copy the guest's cart carries is never trusted). One offer applies: the largest discount; ties go to the typed code, then the older offer,
 * then the smaller code (`priceBasket`). A typed code that merely loses to a better automatic offer is not used and does not refuse the order.
 */
export function priceWithOffers(offers: readonly Offer[], lines: readonly BasketLine[], taxRateBps: number, typedCode: string | null | undefined, now = Date.now()): OfferOutcome {
  const live = guestOffers(offers, now);
  const code = typedCodeOf(typedCode);
  const typed = code ? (live.find((offer) => offer.code === code) ?? null) : null;
  if (code && !typed) return { ok: false };
  const pricing = priceBasket(lines, taxRateBps, typed, live.filter((offer) => offer.autoApply));
  if (pricing.typedRejected) return { ok: false };
  const winner = pricing.offer ? (live.find((offer) => offer.code === pricing.offer!.code) ?? null) : null;
  return { ok: true, pricing, winner };
}

/** The snapshot kept on the order, so a receipt can say what it was even after the owner edits or deletes the offer (`app.order_json`'s `offer`). */
export function appliedOffer(winner: Offer, auto: boolean): AppliedOffer {
  return { code: winner.code, title: { ...winner.title }, kind: winner.kind === 'buy_get' ? 'buy_get' : 'percent', auto };
}

/** The offers after one more order used `code` (only the winner is counted). */
export function countRedemption(offers: readonly Offer[], code: string): Offer[] {
  return offers.map((offer) => (offer.code === code ? { ...offer, redeemedCount: (offer.redeemedCount ?? 0) + 1 } : offer));
}
