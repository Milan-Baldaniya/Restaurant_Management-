import type { Offer, OrderTotals } from '@/lib/services/types';

// Money is worked out in whole paise (integers), never in floating-point rupees, and rounded half away from zero, which is exactly
// what the database does (`round(numeric, 2)` in the `place_order` function). Floating point cannot hold 275.025 exactly, so
// `Math.round(275.025 * 100)` gives 27502 where the database, with exact decimals, gives 27503: a guest would see one total in
// the cart and be billed a paisa more. tests/db/integrity.test.mjs checks 1,800 random baskets against the live database.
//
// A line's `price` is the price of ONE unit INCLUDING the sizes and extras the guest chose (src/lib/ordering/price-basket.ts, `resolveOptions`; the
// database does the same in `app.resolve_options`), so everything below is unchanged by options: the subtotal is the sum of `price x quantity`.
//
// This file prices ONE percent-off offer on a whole basket and nothing else: the seed orders of the demo database and tests/db/integrity.test.mjs
// (the live database against percent offers) use it. An order that can carry a buy-X-get-Y or an automatic offer (the cart, the demo's order placement)
// is priced by `priceBasket` in src/lib/ordering/offers.ts, which applies the whole of docs/menu/offer-rules-spec.md, Part 2.

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

/** `numerator / denominator`, rounded half up. Both are non-negative integers, small enough to stay exact (below 2^53). */
const divideRounded = (numerator: number, denominator: number) => Math.floor((numerator * 2 + denominator) / (denominator * 2));

function discountPaise(offer: Offer | null, subtotalPaise: number): number {
  if (!offer || subtotalPaise < toPaise(offer.minSubtotal)) return 0;
  // percent has at most two decimals, so percent x 100 is a whole number of hundredths of a percent.
  const raw = divideRounded(subtotalPaise * toPaise(offer.percentOff), 10000);
  return offer.maxDiscount == null ? raw : Math.min(raw, toPaise(offer.maxDiscount));
}

/** The discount an offer gives on a subtotal: zero when the minimum is not met, capped when the offer has a cap. */
export function discountFor(offer: Offer | null, subtotal: number): number {
  return toRupees(discountPaise(offer, toPaise(subtotal)));
}

/**
 * Subtotal, discount, GST and total, in the same order the guest reads them. GST applies to what is left after the discount.
 * The server prices the real order with the same rules; this is what the cart shows before it is placed.
 */
export function computeTotals(lines: { price: number; quantity: number }[], taxRateBps: number, offer: Offer | null = null): OrderTotals {
  const subtotal = lines.reduce((sum, l) => sum + toPaise(l.price) * l.quantity, 0);
  const discount = discountPaise(offer, subtotal);
  const tax = divideRounded((subtotal - discount) * taxRateBps, 10000);
  return {
    subtotal: toRupees(subtotal),
    discount: toRupees(discount),
    tax: toRupees(tax),
    total: toRupees(subtotal - discount + tax),
    taxRateBps,
  };
}
