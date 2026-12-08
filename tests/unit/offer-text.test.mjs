// src/lib/ordering/offer-text.ts: what a chip says about an offer (from its FIELDS, never from the owner's title) and which buy-get offer the cart nudges about.
// The nudge is checked against the real rules (offers.ts): when it says "add 1 more", adding that really lowers the bill, and on random baskets the two
// copies of the scope rule agree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeOffer, eligibleUnits, MAX_SCOPE_NAMES, pickNudge, scopeText } from '../../src/lib/ordering/offer-text.ts';
import { chooseOffer, offerDiscountPaise, unitsToNextFree } from '../../src/lib/ordering/offers.ts';

const text = (en) => ({ en, hi: `${en} (hi)`, gu: `${en} (gu)` });
const offer = (over) => ({ code: 'X', title: text('Offer'), description: {}, percentOff: 10, minSubtotal: 0, maxDiscount: null, ...over });
const buyGet = (over) => offer({ kind: 'buy_get', buyQty: 1, getQty: 1, percentOff: 100, autoApply: true, createdAt: '2026-12-01T00:00:00Z', ...over });
const line = (itemId, price, quantity, over = {}) => ({ itemId, menuItemId: itemId, categoryId: 'breads', price, quantity, ...over });

const dish = (id, categoryId, name, over = {}) => ({ id, categoryId, name: text(name), description: {}, price: 100, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, ...over });
const MENU = [
  { id: 'starters', name: text('Starters'), sortOrder: 1, items: [dish('tikka', 'starters', 'Paneer tikka'), dish('chaat', 'starters', 'Corn chaat'), dish('samosa', 'starters', 'Samosa'), dish('pakora', 'starters', 'Pakora')] },
  { id: 'breads', name: text('Breads'), sortOrder: 2, items: [dish('naan', 'breads', 'Butter naan')] },
];

// ── The chip ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('buy 1 get 1 free, buy 2 get 1 free, buy 1 get 1 at half price, and a percent off above a minimum: each from its fields', () => {
  assert.deepEqual(describeOffer(buyGet({ buyQty: 1, getQty: 1 })).headline, { id: 'buyGetFree', buy: 1, get: 1 });
  assert.deepEqual(describeOffer(buyGet({ buyQty: 2, getQty: 1 })).headline, { id: 'buyGetFree', buy: 2, get: 1 });
  assert.deepEqual(describeOffer(buyGet({ buyQty: 1, getQty: 1, percentOff: 50 })).headline, { id: 'buyGetPercent', buy: 1, get: 1, percent: 50 });
  assert.deepEqual(describeOffer(offer({ percentOff: 10, minSubtotal: 500 })).headline, { id: 'percentOffMin', percent: 10, amount: 500 });
  assert.deepEqual(describeOffer(offer({ percentOff: 12.5 })).headline, { id: 'percentOff', percent: 12.5 });
});

test('the headline never comes from the title: a misleading title changes nothing', () => {
  const a = describeOffer(buyGet({ buyQty: 2, getQty: 1, title: text('Buy 1 Get 1 free!!!') }));
  assert.deepEqual(a.headline, { id: 'buyGetFree', buy: 2, get: 1 });
});

test('an offer whose fields make no claim has no headline, so the caller falls back to the title', () => {
  assert.equal(describeOffer(buyGet({ buyQty: null, getQty: 1 })).headline, null);
  assert.equal(describeOffer(buyGet({ buyQty: 1, getQty: 0 })).headline, null);
  assert.equal(describeOffer(offer({ percentOff: 0 })).headline, null);
  assert.equal(describeOffer(buyGet({ percentOff: 0 })).headline, null);
});

test('an offer that applies by itself shows no code (a guest cannot use it); one that needs a code shows it', () => {
  assert.equal(describeOffer(buyGet({ code: 'SECRET1', autoApply: true })).typedCode, null);
  assert.equal(describeOffer(offer({ code: 'WELCOME10' })).typedCode, 'WELCOME10');
  assert.equal(describeOffer(offer({ code: 'WELCOME10', autoApply: false })).typedCode, 'WELCOME10');
});

test('the cap, and the minimum of a buy-get offer, are details of the chip; the minimum of a percent offer is in its headline', () => {
  assert.equal(describeOffer(offer({ maxDiscount: 100 })).maxDiscount, 100);
  assert.equal(describeOffer(offer({ maxDiscount: null })).maxDiscount, null);
  assert.equal(describeOffer(buyGet({ minSubtotal: 300 })).minSubtotal, 300);
  assert.equal(describeOffer(buyGet({ minSubtotal: 0 })).minSubtotal, null);
  assert.equal(describeOffer(offer({ minSubtotal: 500 })).minSubtotal, null);
});

test('what a buy-get offer counts is named from the live menu: the whole order, a category, or the dishes (three at most, then a count)', () => {
  assert.deepEqual(describeOffer(buyGet({ scope: { type: 'all' } }), MENU).scope, { kind: 'whole' });
  assert.deepEqual(describeOffer(buyGet({}), MENU).scope, { kind: 'whole' }, 'no scope is the whole order');
  assert.deepEqual(describeOffer(buyGet({ scope: { type: 'category', categoryId: 'starters' } }), MENU).scope, { kind: 'category', name: text('Starters') });
  assert.deepEqual(describeOffer(buyGet({ scope: { type: 'items', itemIds: ['naan'] } }), MENU).scope, { kind: 'dishes', names: [text('Butter naan')], more: 0 });
  const five = describeOffer(buyGet({ scope: { type: 'items', itemIds: ['tikka', 'chaat', 'samosa', 'pakora', 'naan'] } }), MENU).scope;
  assert.equal(five.names.length, MAX_SCOPE_NAMES);
  assert.equal(five.more, 2);
  assert.deepEqual(five.names.map((n) => n.en), ['Paneer tikka', 'Corn chaat', 'Samosa']);
  assert.equal(describeOffer(offer({ percentOff: 10 }), MENU).scope, null, 'a percent offer counts the whole order and has no scope line');
});

test('a scope the menu no longer knows says nothing rather than something false', () => {
  assert.equal(scopeText({ type: 'category', categoryId: 'gone' }, MENU), null);
  assert.equal(scopeText({ type: 'items', itemIds: ['gone', 'gone2'] }, MENU), null);
  assert.deepEqual(scopeText({ type: 'items', itemIds: ['gone', 'naan'] }, MENU), { kind: 'dishes', names: [text('Butter naan')], more: 0 });
  assert.equal(describeOffer(buyGet({ scope: { type: 'category', categoryId: 'gone' } }), MENU).scope, null);
});

// ── The nudge ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const NAAN_BOGO = buyGet({ code: 'NAANBOGO', buyQty: 1, getQty: 1, scope: { type: 'items', itemIds: ['naan'] } });
const NAAN_B2G1 = buyGet({ code: 'NAANB2G1', buyQty: 2, getQty: 1, scope: { type: 'items', itemIds: ['naan'] } });

test('one unit of the offer\'s dish in the basket: "add 1 more" for buy 1 get 1', () => {
  const nudge = pickNudge([line('naan', 60, 1)], [NAAN_BOGO], null, MENU);
  assert.equal(nudge.offer.code, 'NAANBOGO');
  assert.equal(nudge.units, 1);
  assert.equal(nudge.free, 1);
  assert.equal(nudge.percent, 100);
  assert.equal(nudge.more, false, 'nothing is free yet');
  assert.deepEqual(nudge.scope, { kind: 'dishes', names: [text('Butter naan')], more: 0 });
});

test('buy 2 get 1: one naan is 2 away, two are 1 away; once it applies the nudge goes quiet and comes back only when the next free naan is 1 away', () => {
  const at = (quantity) => pickNudge([line('naan', 60, quantity)], [NAAN_B2G1], null, MENU);
  assert.equal(at(1).units, 2);
  assert.equal(at(1).more, false);
  assert.equal(at(2).units, 1);
  assert.equal(at(3), null, 'the offer applies and the next free naan is 3 away');
  assert.equal(at(4), null, 'applies, and the next one is 2 away: quiet');
  const five = at(5);
  assert.equal(five.units, 1);
  assert.equal(five.more, true, 'the offer already gives one free, so the next is "one more"');
  assert.equal(at(6), null);
});

test('buy 1 get 1: one dish is 1 away; with two the offer applies and the nudge is gone; with three the next free one is 1 away again', () => {
  const at = (quantity) => pickNudge([line('naan', 60, quantity)], [NAAN_BOGO], null, MENU);
  assert.equal(at(1).units, 1);
  assert.equal(at(2), null);
  assert.equal(at(3).units, 1);
  assert.equal(at(3).more, true);
  assert.equal(at(4), null);
});

test('no nudge before the guest has a dish the offer counts, however near the dishes are in the menu', () => {
  assert.equal(pickNudge([], [NAAN_BOGO], null, MENU), null);
  assert.equal(pickNudge([line('tikka', 260, 1, { categoryId: 'starters' })], [NAAN_BOGO], null, MENU), null);
});

test('a percent offer never nudges', () => {
  assert.equal(pickNudge([line('naan', 60, 1)], [offer({ percentOff: 10, autoApply: true })], null, MENU), null);
});

test('an offer that needs a code nudges only once its code is typed', () => {
  const coded = buyGet({ code: 'NAANCODE', autoApply: false, scope: { type: 'items', itemIds: ['naan'] } });
  assert.equal(pickNudge([line('naan', 60, 1)], [coded], null, MENU), null);
  assert.equal(pickNudge([line('naan', 60, 1)], [coded], 'OTHER', MENU), null);
  assert.equal(pickNudge([line('naan', 60, 1)], [coded], 'NAANCODE', MENU).units, 1);
});

test('no nudge when the promise would not come true: a cap already reached, a minimum order not met', () => {
  const capped = buyGet({ code: 'CAPPED', buyQty: 1, getQty: 1, maxDiscount: 60, scope: { type: 'items', itemIds: ['naan'] } });
  // Three naans: one is free (60) and the cap is 60, so a fourth would make another free naan that the cap takes back.
  assert.equal(pickNudge([line('naan', 60, 3)], [capped], null, MENU), null, 'the cap is reached');
  assert.equal(pickNudge([line('naan', 60, 1)], [capped], null, MENU).units, 1, 'the cap leaves room');

  const needsOrder = buyGet({ code: 'BIGORDER', buyQty: 1, getQty: 1, minSubtotal: 500, scope: { type: 'items', itemIds: ['naan'] } });
  assert.equal(pickNudge([line('naan', 60, 1)], [needsOrder], null, MENU), null, 'two naans make 120, far below 500: the free one would not apply');
  assert.equal(pickNudge([line('naan', 300, 1)], [needsOrder], null, MENU).units, 1, 'two naans make 600');
});

test('no nudge when a better offer would still win after the units are added; a smaller one does not stop it', () => {
  // With one naan (60), 50% off the order gives 30. With two, 50% gives 60 and the free naan gives 60: the tie goes to the older offer, so a half-price
  // offer made before the naan offer keeps winning and "get 1 free" would not come true.
  const half = offer({ code: 'HALF', percentOff: 50, autoApply: true, createdAt: '2026-01-01T00:00:00Z' });
  assert.equal(pickNudge([line('naan', 60, 1)], [NAAN_BOGO, half], null, MENU), null);
  // A small percent offer loses to the free naan, so the nudge shows.
  const tenth = offer({ code: 'TENTH', percentOff: 10, autoApply: true });
  assert.equal(pickNudge([line('naan', 60, 1)], [NAAN_BOGO, tenth], null, MENU).units, 1);
});

test('several offers: the fewest units first, then the bigger saving, then the older offer, then the smaller code', () => {
  const lines = [line('naan', 60, 2), line('tikka', 260, 1, { categoryId: 'starters' })];
  const tikkaBogo = buyGet({ code: 'TIKKA', scope: { type: 'items', itemIds: ['tikka'] } });
  // Naans: buy 2 get 1 is 1 away (saves 60). Tikka: buy 1 get 1 is 1 away (saves 260). Same units, so the bigger saving wins.
  assert.equal(pickNudge(lines, [NAAN_B2G1, tikkaBogo], null, MENU).offer.code, 'TIKKA');
  // Fewer units beat a bigger saving: a buy-2-get-1 on tikka with one tikka is 2 away, the naan offer is 1 away.
  const tikkaB2G1 = buyGet({ code: 'TIKKA3', buyQty: 2, getQty: 1, scope: { type: 'items', itemIds: ['tikka'] } });
  assert.equal(pickNudge(lines, [tikkaB2G1, NAAN_B2G1], null, MENU).offer.code, 'NAANB2G1');
  // Same units, same saving: the older offer, then the smaller code.
  const older = buyGet({ code: 'OLDER', scope: { type: 'items', itemIds: ['naan'] }, createdAt: '2026-01-01T00:00:00Z' });
  const alpha = buyGet({ code: 'ALPHA', scope: { type: 'items', itemIds: ['naan'] }, createdAt: '2026-06-01T00:00:00Z' });
  const beta = buyGet({ code: 'BETA', scope: { type: 'items', itemIds: ['naan'] }, createdAt: '2026-06-01T00:00:00Z' });
  const one = [line('naan', 60, 1)];
  assert.equal(pickNudge(one, [alpha, older], null, MENU).offer.code, 'OLDER');
  assert.equal(pickNudge(one, [beta, alpha], null, MENU).offer.code, 'ALPHA');
});

test('a category scope counts the units of that category, and the nudge names the category', () => {
  const starters = buyGet({ code: 'STARTERS', scope: { type: 'category', categoryId: 'starters' } });
  const nudge = pickNudge([line('tikka', 260, 1, { categoryId: 'starters' }), line('naan', 60, 5)], [starters], null, MENU);
  assert.equal(nudge.units, 1);
  assert.deepEqual(nudge.scope, { kind: 'category', name: text('Starters') });
});

test('buy 1 get 2: two units are needed for the next two free ones, and the nudge says how many become free', () => {
  const b1g2 = buyGet({ code: 'B1G2', buyQty: 1, getQty: 2, scope: { type: 'items', itemIds: ['naan'] } });
  const nudge = pickNudge([line('naan', 60, 1)], [b1g2], null, MENU);
  assert.equal(nudge.units, 2);
  assert.equal(nudge.free, 2);
});

test('a half-price offer says so: the nudge carries the percent', () => {
  const half = buyGet({ code: 'HALFOFF', percentOff: 50, scope: { type: 'items', itemIds: ['naan'] } });
  assert.equal(pickNudge([line('naan', 60, 1)], [half], null, MENU).percent, 50);
});

// ── Cross-checks against offers.ts on random baskets ──────────────────────────────────────────────────────────────────────────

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

test('on 3,000 random baskets: the unit count agrees with offers.ts, and a nudge is always an honest promise', () => {
  const rand = prng(20261210);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const items = ['a', 'b', 'c', 'd'];
  const categories = ['x', 'y'];
  let nudges = 0;
  for (let i = 0; i < 3000; i += 1) {
    const lines = [];
    for (let k = 0; k < 1 + Math.floor(rand() * 4); k += 1) {
      const id = pick(items);
      // The same dish may appear on two lines (two choice sets): scope `items` matches the dish, not the line.
      lines.push({ itemId: `${id}:${k}`, menuItemId: id, categoryId: id < 'c' ? categories[0] : categories[1], price: 20 + Math.floor(rand() * 40) * 5, quantity: 1 + Math.floor(rand() * 5) });
    }
    const scopes = [{ type: 'all' }, { type: 'category', categoryId: pick(categories) }, { type: 'items', itemIds: [pick(items), pick(items)] }];
    const offers = [];
    for (let k = 0; k < 1 + Math.floor(rand() * 3); k += 1) {
      const isBuyGet = rand() < 0.8;
      offers.push(
        offer({
          code: `O${k}`,
          kind: isBuyGet ? 'buy_get' : 'percent',
          buyQty: 1 + Math.floor(rand() * 3),
          getQty: 1 + Math.floor(rand() * 2),
          percentOff: pick([100, 100, 50, 25, 10]),
          minSubtotal: pick([0, 0, 0, 200]),
          maxDiscount: pick([null, null, 40, 120]),
          scope: pick(scopes),
          autoApply: rand() < 0.8,
          createdAt: `2026-0${1 + Math.floor(rand() * 9)}-01T00:00:00Z`,
        }),
      );
    }
    const promo = rand() < 0.3 ? pick(offers).code : null;

    for (const o of offers.filter((x) => x.kind === 'buy_get')) {
      const units = unitsToNextFree(o, lines);
      const have = eligibleUnits(o, lines);
      assert.equal(units, (Math.floor(have / (o.buyQty + o.getQty)) + 1) * (o.buyQty + o.getQty) - have, 'the scope rule of offer-text.ts matches offers.ts');
    }

    const nudge = pickNudge(lines, offers, promo);
    if (!nudge) continue;
    nudges += 1;
    const typed = promo ? offers.find((o) => o.code === promo) : null;
    const automatic = offers.filter((o) => o.autoApply === true);
    assert.equal(nudge.offer.kind, 'buy_get');
    assert.ok(nudge.units >= 1 && nudge.units <= 2);
    assert.ok(nudge.offer.autoApply === true || nudge.offer.code === promo, 'only an offer the guest can have');
    assert.ok(eligibleUnits(nudge.offer, lines) >= 1, 'the guest already has a dish of the offer');
    // The promise: adding `units` of the offer's cheapest dish in the basket lowers the bill.
    const eligible = lines.filter((l) => eligibleUnits(nudge.offer, [l]) > 0);
    const cheapest = eligible.reduce((a, b) => (b.price < a.price ? b : a));
    const more = [...lines, { ...cheapest, itemId: 'extra', quantity: nudge.units }];
    const now = chooseOffer(lines, typed, automatic).discountPaise;
    const after = chooseOffer(more, typed, automatic);
    assert.ok(after.discountPaise > now, `adding ${nudge.units} must raise the discount (${now} -> ${after.discountPaise})`);
    assert.equal(after.offer?.code, nudge.offer.code, 'and the offer the nudge names is the one that wins');
    assert.equal(nudge.more, offerDiscountPaise(nudge.offer, lines) > 0);
    assert.ok(!nudge.more || nudge.units === 1, 'once the offer applies, only a single dish away is worth a nudge');
  }
  assert.ok(nudges > 100, `the random baskets must produce nudges to check (got ${nudges})`);
});
