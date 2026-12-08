// src/lib/ordering/cart-pricing.ts: what the cart shows as the bill once automatic offers exist. The discount rules themselves are proven in offers.test.mjs
// (against the blind oracle); here the question is WHICH offers go in: only offers with `autoApply` apply by themselves, a typed code joins them, a typed
// code that gives nothing is flagged, one that merely loses is not, and an order carries the typed offer only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appliedOfferOf, priceCart } from '../../src/lib/ordering/cart-pricing.ts';
import { priceBasket } from '../../src/lib/ordering/offers.ts';

const title = (en) => ({ en, hi: `${en} (hi)`, gu: `${en} (gu)` });
/** A live offer the way `getOffers` returns it. */
const offer = (over) => ({ code: 'X', title: title('Offer'), description: {}, percentOff: 10, minSubtotal: 0, maxDiscount: null, ...over });

const WELCOME10 = offer({ code: 'WELCOME10', title: title('10% off your order'), percentOff: 10, minSubtotal: 300, maxDiscount: 100 });
/** Buy 2 get 1 free on one dish, applies by itself. */
const NAAN3 = offer({ code: 'NAAN3', title: title('Naan: buy 2 get 1'), kind: 'buy_get', buyQty: 2, getQty: 1, percentOff: 100, scope: { type: 'items', itemIds: ['naan'] }, autoApply: true, createdAt: '2026-12-01T00:00:00Z' });
/** The same rule but only when typed. */
const NAAN3_CODE = offer({ code: 'NAANCODE', title: title('Naan code'), kind: 'buy_get', buyQty: 2, getQty: 1, percentOff: 100, scope: { type: 'items', itemIds: ['naan'] }, createdAt: '2026-12-01T00:00:00Z' });
const AUTO30 = offer({ code: 'AUTO30', title: title('30% off'), percentOff: 30, autoApply: true, createdAt: '2026-12-02T00:00:00Z' });

const line = (itemId, price, quantity, over = {}) => ({ itemId, menuItemId: itemId, categoryId: 'breads', name: { en: itemId }, price, quantity, dietary: 'veg', imageUrl: null, options: [], ...over });
const tikka = line('tikka', 260, 1, { categoryId: 'starters' });

test('no offers and no code: the plain bill, GST on the subtotal', () => {
  const pricing = priceCart([tikka], 500, [], null);
  assert.deepEqual(pricing.totals, { subtotal: 260, discount: 0, tax: 13, total: 273, taxRateBps: 500 });
  assert.equal(pricing.applied, null);
  assert.equal(pricing.typed, null);
  assert.equal(pricing.typedRejected, false);
});

test('an automatic offer applies with no code, is recorded as automatic, and the order carries no offer', () => {
  const pricing = priceCart([line('naan', 60, 3)], 500, [WELCOME10, NAAN3], null);
  assert.equal(pricing.totals.subtotal, 180);
  assert.equal(pricing.totals.discount, 60, 'the cheapest of every three is free');
  assert.equal(pricing.totals.tax, 6, 'GST on 120');
  assert.equal(pricing.totals.total, 126);
  assert.deepEqual(pricing.applied, { code: 'NAAN3', title: NAAN3.title, kind: 'buy_get', auto: true });
  assert.equal(pricing.typed, null, 'what the order sends: an automatic offer is chosen by the server, never sent');
});

test('an offer without autoApply never applies by itself, even when it would give a discount', () => {
  const pricing = priceCart([tikka, line('naan', 60, 3)], 500, [WELCOME10, NAAN3_CODE], null);
  assert.equal(pricing.totals.discount, 0, 'WELCOME10 and the naan code both need to be typed');
  assert.equal(pricing.applied, null);
});

test('a typed code applies, is not automatic, and is what the order sends', () => {
  const pricing = priceCart([tikka, line('naan', 60, 3)], 500, [WELCOME10, NAAN3_CODE], 'WELCOME10');
  assert.equal(pricing.totals.subtotal, 440);
  assert.equal(pricing.totals.discount, 44);
  assert.deepEqual(pricing.applied, { code: 'WELCOME10', title: WELCOME10.title, kind: 'percent', auto: false });
  assert.equal(pricing.typed.code, 'WELCOME10');
  assert.equal(pricing.typedRejected, false);
  assert.equal(pricing.typedOutranked, false);
});

test('a typed code that gives nothing here is flagged, so the cart does not place the order', () => {
  const below = priceCart([line('naan', 60, 1)], 500, [WELCOME10], 'WELCOME10');
  assert.equal(below.typedRejected, true, 'below the minimum of 300');
  assert.equal(below.totals.discount, 0);
  const notYet = priceCart([line('naan', 60, 2)], 500, [NAAN3_CODE], 'NAANCODE');
  assert.equal(notYet.typedRejected, true, 'two naans are not three');
  assert.equal(priceCart([line('naan', 60, 3)], 500, [NAAN3_CODE], 'NAANCODE').typedRejected, false);
});

test('a rejected typed code does not switch the automatic offer off: the bill still shows it', () => {
  const pricing = priceCart([line('naan', 60, 3)], 500, [NAAN3, WELCOME10], 'WELCOME10');
  assert.equal(pricing.typedRejected, true, 'WELCOME10 needs 300 and the basket is 180');
  assert.equal(pricing.totals.discount, 60);
  assert.equal(pricing.applied.code, 'NAAN3');
});

test('a typed code that loses to a better automatic offer is not rejected, only not used', () => {
  const pricing = priceCart([tikka, line('naan', 60, 1)], 500, [WELCOME10, AUTO30], 'WELCOME10');
  assert.equal(pricing.typedRejected, false);
  assert.equal(pricing.typedOutranked, true);
  assert.equal(pricing.applied.code, 'AUTO30');
  assert.equal(pricing.applied.auto, true);
  assert.equal(pricing.totals.discount, 96, '30% of 320');
  assert.equal(pricing.typed.code, 'WELCOME10', 'the typed code still travels with the order; the server picks the better one');
});

test('a typed code that ties with an automatic offer wins the tie', () => {
  const same = offer({ code: 'SAME10', percentOff: 10, autoApply: true, createdAt: '2026-01-01T00:00:00Z' });
  const pricing = priceCart([tikka, line('naan', 60, 2)], 500, [same, WELCOME10], 'WELCOME10');
  assert.equal(pricing.totals.discount, 38);
  assert.equal(pricing.applied.code, 'WELCOME10');
  assert.equal(pricing.applied.auto, false);
});

test('the typed code of an offer that is also automatic counts once, as the typed one', () => {
  const pricing = priceCart([line('naan', 60, 3)], 500, [NAAN3], 'NAAN3');
  assert.equal(pricing.totals.discount, 60, 'not 120: one offer per order');
  assert.equal(pricing.applied.auto, false);
});

test('a saved code that no longer names a live offer is flagged unknown and changes nothing', () => {
  const pricing = priceCart([tikka], 500, [AUTO30], 'GONE');
  assert.equal(pricing.typedUnknown, true);
  assert.equal(pricing.typed, null);
  assert.equal(pricing.typedRejected, false);
  assert.equal(pricing.totals.discount, 78, 'the automatic offer still applies');
  assert.equal(priceCart([tikka], 500, [AUTO30], null).typedUnknown, false);
});

test('the totals are exactly what priceBasket gives (the rules are proven there)', () => {
  const lines = [tikka, line('naan', 60, 4), line('lassi', 80, 3, { categoryId: 'drinks' })];
  for (const code of [null, 'WELCOME10']) {
    const pricing = priceCart(lines, 500, [WELCOME10, NAAN3, AUTO30], code);
    const direct = priceBasket(lines, 500, code ? WELCOME10 : null, [NAAN3, AUTO30]);
    assert.deepEqual(pricing.totals, { subtotal: direct.subtotal, discount: direct.discount, tax: direct.tax, total: direct.total, taxRateBps: 500 });
  }
});

test('a placed order shows the offer it recorded; an older order shows the code it was typed with', () => {
  const recorded = { code: 'NAAN3', title: NAAN3.title, kind: 'buy_get', auto: true };
  assert.deepEqual(appliedOfferOf({ offer: recorded, promoCode: 'NAAN3' }), recorded);
  assert.deepEqual(appliedOfferOf({ promoCode: 'WELCOME10' }), { code: 'WELCOME10', title: {}, kind: 'percent', auto: false });
  assert.deepEqual(appliedOfferOf({ offer: null, promoCode: 'WELCOME10' }), { code: 'WELCOME10', title: {}, kind: 'percent', auto: false });
  assert.equal(appliedOfferOf({ promoCode: null }), null);
  assert.equal(appliedOfferOf({ offer: null, promoCode: null }), null);
});
