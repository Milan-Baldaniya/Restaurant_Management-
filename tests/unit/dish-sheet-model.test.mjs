// src/components/guest/v2/DishSheetModel.ts: what the new dish sheet decides, as plain functions. Which groups it draws and in what order, what stops the Add
// pill and in what words, the price it shows while the guest is still choosing, the quantity, and the draft kept by a mistaken close. The pricing rules
// themselves are proven in price-basket.test.mjs and the cart in cart-lines.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { MAX_QUANTITY, MIN_QUANTITY, askedGroups, includedGroups, lineTotal, priceShown, sheetStatus, startingDraft, stepQuantity } = await import('../../src/components/guest/v2/DishSheetModel.ts');

const choice = (id, delta = 0, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const group = (id, kind, min, max, choices) => ({ id, name: { en: id }, kind, min, max, choices });
const dish = (over = {}) => ({ id: 'd', categoryId: 'c', name: { en: 'Dish' }, description: {}, price: 100, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: [], options: [], ...over });

/** Extras first on purpose (optional, up to 2), then a required Size (Half 0 / Full +100) and a required Bread (Roti 0 / Naan +20). */
const sized = (over = {}) =>
  dish({
    price: 120,
    options: [
      group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)]),
      group('size', 'single', 1, 1, [choice('half'), choice('full', 100)]),
      group('bread', 'single', 1, 1, [choice('roti'), choice('naan', 20)]),
    ],
    ...over,
  });

/** A combo: papad included, a starter to choose (Kebab 0 / Tikka +40). */
const combo = (over = {}) =>
  dish({
    id: 'combo',
    price: 299,
    options: [
      group('gpapad', 'single', 1, 1, [choice('cpapad', 0, { itemId: 'papad', qty: 1 })]),
      group('gstart', 'single', 1, 1, [choice('ckebab', 0, { itemId: 'kebab' }), choice('ctikka', 40, { itemId: 'tikka' })]),
    ],
    badges: ['combo'],
    ...over,
  });

test('the quantity is a whole number from 1 to 99, and a step stays inside it', () => {
  assert.equal(MIN_QUANTITY, 1);
  assert.equal(MAX_QUANTITY, 99);
  assert.equal(stepQuantity(1, 1), 2);
  assert.equal(stepQuantity(1, -1), 1, 'the minus stops at 1');
  assert.equal(stepQuantity(99, 1), 99, 'the plus stops at 99');
  assert.equal(stepQuantity(0), 1);
  assert.equal(stepQuantity(-4), 1);
  assert.equal(stepQuantity(250), 99);
  assert.equal(stepQuantity(2.9), 2, 'a fraction is cut');
  assert.equal(stepQuantity(Number.NaN), 1);
  assert.equal(stepQuantity('x'), 1);
  assert.equal(stepQuantity(undefined, 1), 1);
});

test('the total of a line is the unit price times the quantity, exact to the paisa', () => {
  assert.equal(lineTotal(430, 3), 1290);
  assert.equal(lineTotal(0.1, 3), 0.3, '0.1 x 3 is not 0.30000000000000004');
  assert.equal(lineTotal(33.33, 3), 99.99);
  assert.equal(lineTotal(250, 0), 250, 'a quantity below 1 counts as 1');
  assert.equal(lineTotal(250, 500), 24750, 'and above 99 as 99');
});

test('the groups the guest chooses in are the typed ones, the required first, each kind in the owner\'s order; the included parts are lines of their own', () => {
  assert.deepEqual(askedGroups(sized()).map((g) => g.id), ['size', 'bread', 'extras']);
  assert.deepEqual(askedGroups(combo()).map((g) => g.id), ['gstart'], 'an included part is not asked');
  assert.deepEqual(includedGroups(combo()).map((g) => g.id), ['gpapad']);
  assert.deepEqual(askedGroups(dish()), []);
  assert.deepEqual(askedGroups({}), [], 'a stub without options counts as none');
  assert.deepEqual(includedGroups(sized()), []);
});

test('the Add pill: on when the choices are complete; otherwise the reason is the one a guest can act on', () => {
  const item = sized();
  let status = sheetStatus(item, []);
  assert.equal(status.canAdd, false);
  assert.equal(status.reason, 'missing');
  assert.deepEqual(status.missing.map((g) => g.id), ['size', 'bread']);
  assert.equal(status.unit, null);

  status = sheetStatus(item, ['full']);
  assert.deepEqual(status.missing.map((g) => g.id), ['bread'], 'a chosen group drops off the list');

  status = sheetStatus(item, ['full', 'naan', 'butter']);
  assert.equal(status.canAdd, true);
  assert.equal(status.reason, null);
  assert.deepEqual(status.missing, []);
  assert.equal(status.unit, 120 + 100 + 20 + 20);

  assert.equal(sheetStatus(dish(), []).canAdd, true, 'a dish with no options is ready at once');
  assert.equal(sheetStatus(dish(), []).unit, 100);
});

test('a dish that is sold out says so, and a combo whose part is sold out names the part', () => {
  const soldOut = sheetStatus(sized({ isAvailable: false }), ['half', 'roti']);
  assert.equal(soldOut.canAdd, false);
  assert.equal(soldOut.reason, 'sold-out');

  const papadGone = combo({
    options: [
      group('gpapad', 'single', 1, 1, [choice('cpapad', 0, { itemId: 'papad', qty: 1, available: false })]),
      group('gstart', 'single', 1, 1, [choice('ckebab', 0, { itemId: 'kebab' })]),
    ],
  });
  const blocked = sheetStatus(papadGone, ['ckebab']);
  assert.equal(blocked.canAdd, false);
  assert.equal(blocked.reason, 'blocked', 'nothing the guest can pick fixes it, so it is not "still to choose"');
  assert.deepEqual(blocked.blocked, [{ en: 'cpapad' }], 'an included part is named by the dish it stands for');

  const noStarter = combo({
    options: [group('gstart', 'single', 1, 1, [choice('ckebab', 0, { itemId: 'kebab', available: false }), choice('ctikka', 40, { itemId: 'tikka', available: false })])],
  });
  assert.deepEqual(sheetStatus(noStarter, []).blocked, [{ en: 'gstart' }], 'a choose-one group with nothing on sale is named by the group');

  assert.equal(sheetStatus(combo(), ['cpapad', 'ckebab']).canAdd, true);
  assert.equal(sheetStatus(combo(), ['cpapad']).reason, 'missing');
});

test('a sold-out choice that was chosen cannot be added', () => {
  const item = sized({ options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100, { available: false })])] });
  assert.equal(sheetStatus(item, ['full']).canAdd, false);
  assert.equal(sheetStatus(item, ['half']).canAdd, true);
});

test('the price shown: the price of one unit when the choices are complete, else the lowest price still possible, with "from" only when it can still change', () => {
  const item = sized();
  // Nothing chosen: 120 + the cheapest size (0) + the cheapest bread (0), and the dearest finish costs more, so "from".
  assert.deepEqual(priceShown(item, []), { amount: 120, from: true });
  // Size chosen (+100), bread still to choose: 220 up to 240.
  assert.deepEqual(priceShown(item, ['full']), { amount: 220, from: true });
  // The last required group chosen: complete, the exact price (the optional extras are added once chosen).
  assert.deepEqual(priceShown(item, ['full', 'roti']), { amount: 220, from: false });
  assert.deepEqual(priceShown(item, ['full', 'naan', 'butter']), { amount: 260, from: false });
  assert.deepEqual(priceShown(dish(), []), { amount: 100, from: false }, 'a plain dish is its price');
});

test('a fixed price never says "from", even while a required group is open', () => {
  // A plate whose bread and rice cost nothing extra: the price is 290 whatever is chosen.
  const plate = dish({ price: 290, options: [group('bread', 'single', 1, 1, [choice('roti'), choice('naan')]), group('rice', 'single', 1, 1, [choice('steamed'), choice('jeera')])] });
  assert.deepEqual(priceShown(plate, []), { amount: 290, from: false });
  // The combo's included part and starters: a premium starter makes it "from".
  assert.deepEqual(priceShown(combo(), []), { amount: 299, from: true });
  assert.deepEqual(priceShown(combo(), ['cpapad', 'ckebab']), { amount: 299, from: false });
  assert.deepEqual(priceShown(combo(), ['cpapad', 'ctikka']), { amount: 339, from: false });
});

test('a sold-out choice does not lower the price shown (the guest cannot pick it)', () => {
  const item = dish({ price: 100, options: [group('size', 'single', 1, 1, [choice('small', 0, { available: false }), choice('big', 50)])] });
  assert.deepEqual(priceShown(item, []), { amount: 150, from: false }, 'the only size on sale is the +50 one, so 150 is the price and it is not a range');
});

test('a new opening starts from the draft a mistaken close left, kept only where it still fits; else the defaults and one portion', () => {
  const item = sized({
    options: [
      group('size', 'single', 1, 1, [choice('half', 0, { isDefault: true }), choice('full', 100)]),
      group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)]),
    ],
  });
  assert.deepEqual(startingDraft(item, undefined), { choices: ['half'], quantity: 1 }, 'no draft: the default size and one portion');
  assert.deepEqual(startingDraft(item, { choices: ['full', 'butter'], quantity: 3 }), { choices: ['full', 'butter'], quantity: 3 }, 'the draft comes back whole');
  assert.deepEqual(startingDraft(item, { choices: ['full', 'gone'], quantity: 2 }), { choices: ['full'], quantity: 2 }, 'a choice that is gone is dropped');
  const soldOutSince = { ...item, options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100, { available: false })]), item.options[1]] };
  assert.deepEqual(startingDraft(soldOutSince, { choices: ['full', 'cheese'], quantity: 1 }).choices, ['cheese'], 'and so is one that has sold out since');
  assert.equal(startingDraft(item, { choices: [], quantity: 500 }).quantity, 99, 'a quantity outside 1 to 99 is brought in');
  assert.equal(startingDraft(item, { choices: [], quantity: 0 }).quantity, 1);
});

test('a combo\'s included parts are always in the starting choices', () => {
  assert.deepEqual(startingDraft(combo(), undefined).choices, ['cpapad']);
  assert.deepEqual(startingDraft(combo(), { choices: ['ckebab'], quantity: 2 }).choices.sort(), ['ckebab', 'cpapad']);
});
