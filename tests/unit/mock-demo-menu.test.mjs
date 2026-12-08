// The demo restaurant's seed menu after the options upgrade (docs/menu/CONTRACT.md, lane L2): every dish the end-to-end tests read keeps its id, name and base price;
// the showcase options are valid by the same rules the database enforces; and the dishes the tests add to the cart with one tap have no options (a dish with
// options opens its sheet instead of quick-adding).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { DEMO_MENU, DEMO_OFFERS, DEMO_SHOWCASE_OFFER } = await import('../../src/lib/services/mock/demo-data.ts');
const { isCombo } = await import('../../src/lib/menu/links.ts');
const { DISH_BADGES, MAX_BADGES, groupIsRequired, validateOptions } = await import('../../src/lib/menu/options.ts');
const { cartLineFor, defaultChoiceIds, fromPrice, resolveOptions } = await import('../../src/lib/ordering/price-basket.ts');

// id -> [English name, base price, popular, available] exactly as the dishes were before options existed (the e2e specs read these).
const BEFORE = {
  'paneer-tikka': ['Paneer tikka', 260, true, true],
  'hara-bhara-kebab': ['Hara bhara kebab', 220, false, true],
  'chicken-tikka': ['Chicken tikka', 320, true, true],
  'fish-tikka': ['Fish tikka', 380, false, false],
  'egg-bhurji': ['Egg bhurji', 180, false, true],
  'dal-makhani': ['Dal makhani', 240, true, true],
  'paneer-butter-masala': ['Paneer butter masala', 290, false, true],
  'butter-chicken': ['Butter chicken', 360, true, true],
  'veg-biryani': ['Veg biryani', 250, false, true],
  'butter-naan': ['Butter naan', 60, false, true],
  'garlic-naan': ['Garlic naan', 70, false, true],
  'gulab-jamun': ['Gulab jamun', 90, false, true],
  'masala-chaas': ['Masala chaas', 50, false, true],
  'sweet-lassi': ['Sweet lassi', 80, false, true],
};
const dishes = DEMO_MENU.flatMap((category) => category.items);
const dish = (id) => dishes.find((d) => d.id === id);
// What the end-to-end specs add to the cart with one tap on "Add".
const QUICK_ADDED = ['paneer-tikka', 'butter-chicken', 'dal-makhani', 'butter-naan', 'sweet-lassi'];

// The two dishes the combo feature added (docs/menu/combo-spec.md; tests/unit/mock-combos.test.mjs holds their own rules): the showcase combo and the papad only it uses.
const COMBO_DISHES = ['lunch-combo', 'papad'];

test('every dish keeps its id, name, base price, popular flag and availability; the only dishes added are the showcase combo and its papad', () => {
  assert.deepEqual(dishes.map((d) => d.id).sort(), [...Object.keys(BEFORE), ...COMBO_DISHES].sort());
  assert.deepEqual(DEMO_MENU.map((category) => category.id), ['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks', 'cat-combos']);
  assert.deepEqual(DEMO_MENU.slice(0, 5).map((category) => category.items.length), [5, 4, 2, 1, 2], 'the five original categories hold exactly their original dishes');
  for (const d of dishes.filter((x) => !COMBO_DISHES.includes(x.id))) {
    const [name, price, popular, available] = BEFORE[d.id];
    assert.equal(d.name.en, name, d.id);
    assert.equal(d.price, price, d.id);
    assert.equal(d.isPopular, popular, `${d.id} popular`);
    assert.equal(d.isAvailable, available, `${d.id} available`);
    assert.ok(d.name.hi && d.name.gu, `${d.id} keeps hi and gu names`);
  }
});

test('every dish has the new fields, and the dishes the tests quick-add have none of the options', () => {
  for (const d of dishes) {
    assert.ok(Array.isArray(d.options) && Array.isArray(d.badges), d.id);
    assert.ok(d.badges.every((badge) => DISH_BADGES.includes(badge)), `${d.id} badges are known`);
    assert.ok(d.badges.length <= MAX_BADGES, d.id);
  }
  for (const id of QUICK_ADDED) assert.equal(dish(id).options.length, 0, `${id} must stay a one-tap add`);
});

test('the showcase options pass the same validator the database mirrors, with ids unique within each dish', () => {
  // The combo's links are checked by tests/unit/mock-combos.test.mjs (the validator wants uuids for dish ids, and the demo's are slugs).
  const withOptions = dishes.filter((d) => d.options.length > 0 && !isCombo(d));
  assert.deepEqual(withOptions.map((d) => d.id).sort(), ['garlic-naan', 'paneer-butter-masala', 'veg-biryani']);
  for (const d of withOptions) {
    assert.deepEqual(validateOptions(d.options), [], d.id);
    for (const group of d.options) {
      assert.ok(group.name.en && group.name.hi && group.name.gu, `${d.id}/${group.id} names in three languages`);
      for (const c of group.choices) assert.ok(c.name.en && c.name.hi && c.name.gu, `${d.id}/${c.id} names in three languages`);
    }
  }
});

test('Veg biryani: a required Half/Full size; the price stays what it was and is the Half price', () => {
  const biryani = dish('veg-biryani');
  assert.equal(biryani.options.length, 1);
  const [size] = biryani.options;
  assert.equal(groupIsRequired(size), true);
  assert.deepEqual(size.choices.map((c) => [c.name.en, c.delta]), [['Half', 0], ['Full', 180]]);
  assert.equal(biryani.price, 250);
  assert.deepEqual(defaultChoiceIds(biryani), [], 'no default: the guest has to choose');
  assert.equal(fromPrice(biryani), 250);
  assert.deepEqual(resolveOptions(biryani, []), { ok: false, reason: 'unavailable' }, 'Add is blocked until a size is chosen');
  assert.equal(resolveOptions(biryani, ['fullbiry']).unit, 430);
  assert.equal(resolveOptions(biryani, ['halfbiry']).unit, 250);
});

test('Garlic naan: optional extras, any of two, none needed', () => {
  const naan = dish('garlic-naan');
  const [extras] = naan.options;
  assert.equal(groupIsRequired(extras), false);
  assert.equal(extras.kind, 'multi');
  assert.deepEqual(extras.choices.map((c) => [c.name.en, c.delta]), [['Extra butter', 10], ['Extra cheese', 30]]);
  assert.equal(resolveOptions(naan, []).unit, 70);
  assert.equal(resolveOptions(naan, ['butrnaan', 'chesnaan']).unit, 110);
  assert.equal(fromPrice(naan), 70);
});

test('Paneer butter masala: two required "choose one" groups, a default rice, and a sold-out rice', () => {
  const plate = dish('paneer-butter-masala');
  assert.equal(plate.options.length, 2);
  for (const group of plate.options) {
    assert.equal(group.kind, 'single');
    assert.equal(groupIsRequired(group), true);
  }
  assert.deepEqual(plate.badges, ['thali']);
  assert.deepEqual(defaultChoiceIds(plate), ['steampbm']);
  assert.equal(plate.price, 290);
  // Bread is not pre-selected, so a guest must pick one; the rice that is sold out cannot be ordered.
  assert.equal(resolveOptions(plate, defaultChoiceIds(plate)).ok, false);
  assert.equal(resolveOptions(plate, ['naanbpbm', 'steampbm']).unit, 310);
  assert.equal(resolveOptions(plate, ['naangpbm', 'jeerapbm']).unit, 340);
  assert.deepEqual(resolveOptions(plate, ['rotipbm0', 'pulaopbm']), { ok: false, reason: 'unavailable' });
  assert.deepEqual(resolveOptions(plate, ['naanbpbm', 'rotipbm0', 'steampbm']), { ok: false, reason: 'rejected' }, 'two breads in a choose-one group');
  assert.equal(fromPrice(plate), 290);
  assert.equal(cartLineFor(plate, ['naanbpbm', 'steampbm'], 2).itemId, 'paneer-butter-masala:naanbpbm.steampbm');
});

test('the tags on the demo dishes: best seller on two, one each of five other tags, and the combo tag on the showcase combo', () => {
  const tagged = Object.fromEntries(dishes.filter((d) => d.badges.length).map((d) => [d.id, d.badges]));
  assert.deepEqual(tagged, {
    'hara-bhara-kebab': ['chef_special'],
    'dal-makhani': ['best_seller'],
    'paneer-butter-masala': ['thali'],
    'butter-chicken': ['best_seller'],
    'veg-biryani': ['must_try'],
    'garlic-naan': ['new'],
    'gulab-jamun': ['todays_special'],
    'lunch-combo': ['combo'],
  });
});

// ── The demo's offers (docs/menu/CONTRACT-C.md, lane C2) ─────────────────────────────────────────────────────────────────────────

// The dishes the end-to-end specs (ordering, guest-menu-design, kds, admin-orders and helpers/order-options.ts) name when they order or check dishes, as read on 2026-12-08. The showcase offer must not reach
// any of them, or the total of an order those specs place would change. Hara bhara kebab appears in the specs only in the admin list's row order.
const ORDERED_BY_E2E = ['paneer-tikka', 'chicken-tikka', 'egg-bhurji', 'dal-makhani', 'butter-chicken', 'butter-naan', 'garlic-naan', 'gulab-jamun', 'sweet-lassi', 'veg-biryani', 'paneer-butter-masala'];

test('WELCOME10 is still the typed 10% offer, now with the offer fields; it is the older of the two demo offers', () => {
  const [welcome] = DEMO_OFFERS;
  assert.deepEqual(DEMO_OFFERS.map((o) => o.code), ['WELCOME10', 'KEBAB1GET1']);
  assert.deepEqual([welcome.percentOff, welcome.minSubtotal, welcome.maxDiscount, welcome.kind, welcome.autoApply], [10, 300, 100, 'percent', false]);
  assert.ok(Date.parse(welcome.createdAt) < Date.parse(DEMO_SHOWCASE_OFFER.createdAt), 'older, so it wins an exact tie');
  for (const offer of DEMO_OFFERS) {
    assert.match(offer.code, /^[A-Z0-9]{4,16}$/, 'a code the owner editor would accept');
    assert.ok(offer.title.en && offer.title.hi && offer.title.gu, `${offer.code} title in three languages`);
    assert.ok(offer.description.en && offer.description.hi && offer.description.gu, `${offer.code} description in three languages`);
    assert.ok(Number.isFinite(Date.parse(offer.createdAt)));
  }
});

test('the showcase offer is a valid automatic buy 1 get 1 on one dish that no end-to-end spec orders and that has no options', () => {
  const offer = DEMO_SHOWCASE_OFFER;
  // The database's own checks (offers_kind, offers_buy_get_qty, offers_scope).
  assert.equal(offer.kind, 'buy_get');
  assert.ok(offer.buyQty >= 1 && offer.buyQty <= 20 && offer.getQty >= 1 && offer.getQty <= 20);
  assert.deepEqual([offer.buyQty, offer.getQty, offer.percentOff, offer.minSubtotal, offer.maxDiscount, offer.autoApply], [1, 1, 100, 0, null, true]);
  assert.equal(offer.scope.type, 'items');
  assert.ok(offer.scope.itemIds.length >= 1 && offer.scope.itemIds.length <= 50);
  for (const id of offer.scope.itemIds) {
    const dish = dishes.find((d) => d.id === id);
    assert.ok(dish, `${id} is on the menu`);
    assert.equal(dish.isAvailable, true, `${id} can be ordered, or the offer could never apply`);
    assert.equal(dish.options.length, 0, `${id}: the offer's story is plain, two of the same dish`);
    assert.ok(!ORDERED_BY_E2E.includes(id), `${id} is ordered by an end-to-end spec`);
    assert.ok(!QUICK_ADDED.includes(id));
  }
});
