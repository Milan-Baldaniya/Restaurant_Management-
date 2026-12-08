// src/lib/ordering/offers.ts (the TypeScript side of the offer rules) against the hand-computed truth table AND the blind oracle, on the table's rows and
// on 6,000 random baskets with random offers. The SQL side is compared the same way in tests/db/offers-auto.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chooseOffer, offerDiscountPaise, priceBasket, unitsToNextFree } from '../../src/lib/ordering/offers.ts';
import { priceOrder } from '../oracle/offer-oracle.mjs';

const truth = JSON.parse(fs.readFileSync(new URL('../oracle/truth-table.json', import.meta.url), 'utf8'));

// The truth table and the oracle speak paise and basis points; the app speaks rupees and percent.
const toRule = (o, auto = false) => ({
  code: o.code, percentOff: o.percentOffBps / 100, minSubtotal: o.minSubtotalPaise / 100, maxDiscount: o.maxDiscountPaise === null ? null : o.maxDiscountPaise / 100,
  kind: o.kind, buyQty: o.buyQty, getQty: o.getQty, scope: o.scope, autoApply: auto, createdAt: o.createdAt,
});
const toLines = (lines) => lines.map(([itemId, categoryId, unitPaise, qty], i) => ({ itemId: `${itemId}#${i}`, menuItemId: itemId, categoryId, price: unitPaise / 100, quantity: qty }));
const asPaise = (p) => ({
  subtotalPaise: Math.round(p.subtotal * 100), discountPaise: Math.round(p.discount * 100), taxPaise: Math.round(p.tax * 100), totalPaise: Math.round(p.total * 100), offerId: p.offer ? p.offer.code : null,
});

test('every order row of the truth table', () => {
  for (const row of truth.orderCases) {
    // guest_offers returns only offers that still have redemptions left; an offer used up is simply not a candidate (a used-up typed code is unknown to the app too).
    if (row.typed && truth.offers[row.typed].redemptionsLeft === 0) {
      assert.equal(row.expect.ok, false, `${row.name}: a used-up typed code must refuse the order`);
      continue;
    }
    const typed = row.typed ? toRule(truth.offers[row.typed]) : null;
    const autos = row.auto.filter((name) => truth.offers[name].redemptionsLeft !== 0).map((name) => toRule(truth.offers[name], true));
    const pricing = priceBasket(toLines(row.lines), row.taxBps, typed, autos);
    if (!row.expect.ok) {
      assert.equal(pricing.typedRejected, true, `${row.name}: the typed code must be flagged`);
      continue;
    }
    assert.equal(pricing.typedRejected, false, row.name);
    const expectedCode = row.expect.offerId ? truth.offers[row.expect.offerId].code : null;
    const { ok: _ok, ...expected } = row.expect;
    assert.deepEqual(asPaise(pricing), { ...expected, offerId: expectedCode }, row.name);
  }
});

// A small seeded generator so a failure can be replayed.
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('6,000 random baskets and offers: the TypeScript equals the blind oracle', () => {
  const rand = prng(20261210);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const items = ['i1', 'i2', 'i3', 'i4', 'i5'];
  const cats = ['cA', 'cB', 'cC'];
  const dateOf = (k) => new Date(Date.UTC(2026, 0, 1 + k)).toISOString();
  let discounted = 0;
  let typedWins = 0;
  let autoWins = 0;
  let refused = 0;
  for (let n = 0; n < 6000; n += 1) {
    const lines = Array.from({ length: 1 + Math.floor(rand() * 5) }, (_, i) => ({ itemId: pick(items), categoryId: pick(cats), unitPaise: 50 + Math.floor(rand() * 40000), qty: 1 + Math.floor(rand() * 7), i }));
    const mkOffer = (id, k) => {
      const kind = rand() < 0.5 ? 'percent' : 'buy_get';
      const scopeType = pick(['all', 'all', 'category', 'items']);
      return {
        id, code: id, kind, percentOffBps: kind === 'buy_get' ? pick([10000, 10000, 5000, 2500]) : pick([500, 1000, 1250, 3333, 10000]),
        buyQty: 1 + Math.floor(rand() * 3), getQty: 1 + Math.floor(rand() * 2),
        scope: scopeType === 'all' ? { type: 'all' } : scopeType === 'category' ? { type: 'category', categoryId: pick(cats) } : { type: 'items', itemIds: [pick(items), pick(items)] },
        minSubtotalPaise: rand() < 0.3 ? Math.floor(rand() * 60000) : 0, maxDiscountPaise: rand() < 0.3 ? 100 + Math.floor(rand() * 30000) : null,
        createdAt: dateOf(Math.floor(rand() * 4)), redemptionsLeft: null,
      };
    };
    const autos = Array.from({ length: Math.floor(rand() * 4) }, (_, k) => mkOffer(`A${k}${String.fromCharCode(65 + Math.floor(rand() * 26))}`, k));
    const typed = rand() < 0.5 ? mkOffer(`T${Math.floor(rand() * 9)}`, 9) : null;
    const taxBps = pick([0, 125, 500, 1200, 1800]);
    const expected = priceOrder({ lines: lines.map(({ itemId, categoryId, unitPaise, qty }) => ({ itemId, categoryId, unitPaise, qty })), taxBps, typedOffer: typed, autoOffers: autos });
    const pricing = priceBasket(
      lines.map((l) => ({ itemId: `${l.itemId}#${l.i}`, menuItemId: l.itemId, categoryId: l.categoryId, price: l.unitPaise / 100, quantity: l.qty })),
      taxBps, typed ? toRule(typed) : null, autos.map((o) => toRule(o, true)),
    );
    if (!expected.ok) {
      refused += 1;
      assert.equal(pricing.typedRejected, true, `case ${n}`);
      continue;
    }
    assert.equal(pricing.typedRejected, false, `case ${n}`);
    assert.deepEqual(asPaise(pricing), { subtotalPaise: expected.subtotalPaise, discountPaise: expected.discountPaise, taxPaise: expected.taxPaise, totalPaise: expected.totalPaise, offerId: expected.offerId }, `case ${n}: ${JSON.stringify({ lines, autos, typed, taxBps })}`);
    if (expected.discountPaise > 0) discounted += 1;
    if (expected.offerId && typed && expected.offerId === typed.id) typedWins += 1;
    else if (expected.offerId) autoWins += 1;
  }
  assert.ok(discounted > 1500 && typedWins > 150 && autoWins > 500 && refused > 100, `the generator must exercise every branch (discounted ${discounted}, typed ${typedWins}, auto ${autoWins}, refused ${refused})`);
});

test('metamorphic properties of one offer', () => {
  const rand = prng(7);
  const bogo = toRule(truth.offers.BOGO_ALL);
  for (let n = 0; n < 500; n += 1) {
    const lines = Array.from({ length: 1 + Math.floor(rand() * 4) }, (_, i) => ({ itemId: `d${Math.floor(rand() * 3)}#${i}`, menuItemId: `d${Math.floor(rand() * 3)}`, categoryId: 'cA', price: (100 + Math.floor(rand() * 9000)) / 100, quantity: 1 + Math.floor(rand() * 5) }));
    const base = offerDiscountPaise(bogo, lines);
    const subtotal = lines.reduce((s, l) => s + Math.round(l.price * 100) * l.quantity, 0);
    assert.ok(base >= 0 && base <= subtotal, 'a discount is never negative and never above the subtotal');
    assert.equal(offerDiscountPaise(bogo, [...lines].reverse()), base, 'the order of the lines does not matter');
    const split = lines.flatMap((l) => (l.quantity > 1 ? [{ ...l, quantity: 1 }, { ...l, itemId: `${l.itemId}b`, quantity: l.quantity - 1 }] : [l]));
    assert.equal(offerDiscountPaise(bogo, split), base, 'splitting a quantity over two lines changes nothing');
    // The cheapest eligible units are the free ones, so adding a CHEAPER eligible unit can lower the discount (as in Shopify and Oracle): what must hold is
    // that a dish outside the scope changes nothing, and that adding an eligible unit dearer than every other never lowers it.
    const scoped = { ...bogo, scope: { type: 'category', categoryId: 'cA' } };
    const outside = [...lines, { itemId: 'extra#8', menuItemId: 'extra', categoryId: 'cB', price: 1, quantity: 3 }];
    assert.equal(offerDiscountPaise(scoped, outside), offerDiscountPaise(scoped, lines), 'a dish outside the scope changes nothing');
    const dearest = Math.max(...lines.map((l) => Math.round(l.price * 100)));
    const dearer = [...lines, { itemId: 'extra#9', menuItemId: 'extra', categoryId: 'cA', price: (dearest + 100) / 100, quantity: 1 }];
    assert.ok(offerDiscountPaise(bogo, dearer) >= base, 'adding a dearer eligible unit never lowers a buy-get discount');
  }
});

test('the winner rules and the nudge', () => {
  const line = (price, quantity) => [{ itemId: 'a', menuItemId: 'a', categoryId: 'cA', price, quantity }];
  const ten = toRule(truth.offers.PCT10, true);
  const bogo = toRule(truth.offers.BOGO_ALL, true);
  assert.equal(chooseOffer(line(100, 2), null, [ten, bogo]).offer.code, 'BOGO1', 'the bigger discount wins');
  assert.equal(chooseOffer(line(100, 1), null, [ten, bogo]).offer.code, 'PCT10', 'with one unit only the percent offer applies');
  assert.equal(chooseOffer(line(100, 2), toRule(truth.offers.PCT10), [bogo]).typedRejected, false, 'a typed code that loses is not rejected');
  assert.equal(chooseOffer(line(100, 2), toRule(truth.offers.PCT10), [bogo]).offer.code, 'BOGO1');
  assert.equal(chooseOffer(line(100, 1), toRule(truth.offers.BOGO_ALL), []).typedRejected, true, 'a typed buy-one-get-one with one unit is not applicable');
  assert.equal(unitsToNextFree(toRule(truth.offers.BOGO_ALL), line(100, 1)), 1, 'add 1 more, get 1 free');
  assert.equal(unitsToNextFree(toRule(truth.offers.B2G1_ALL), line(100, 2)), 1);
  assert.equal(unitsToNextFree(toRule(truth.offers.B2G1_ALL), line(100, 3)), 3, 'after one free, the next free unit is 3 units away');
  assert.equal(unitsToNextFree(toRule(truth.offers.PCT10), line(100, 3)), null);
  assert.equal(priceBasket(line(100, 1), 500, null, []).total, 105);
});
