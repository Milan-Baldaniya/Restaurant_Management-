// src/lib/ordering/cart-lines.ts: `addLine` with a quantity (the dish sheet's quantity pill adds 1 to 99 of a line at once). Every call without a quantity must
// behave exactly as before; the rest of the cart is covered by cart-lines.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { addLine, MAX_LINE_QUANTITY, quantityOfDish } = await import('../../src/lib/ordering/cart-lines.ts');

const choice = (id, delta = 0, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const group = (id, kind, min, max, choices) => ({ id, name: { en: id }, kind, min, max, choices });
const burger = (over = {}) => ({
  id: 'burger', categoryId: 'mains', name: { en: 'Burger' }, description: {}, price: 120, imageUrl: null, dietary: 'non_veg', isAvailable: true, isPopular: false, badges: [],
  options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100)]), group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)])],
  ...over,
});
const plain = (over = {}) => ({ id: 'naan', categoryId: 'breads', name: { en: 'Naan' }, description: {}, price: 60, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: [], options: [], ...over });

test('without a quantity one is added, exactly as before', () => {
  const lines = addLine([], plain());
  assert.equal(lines[0].quantity, 1);
  assert.equal(addLine([], plain(), [], undefined)[0].quantity, 1, 'an explicit undefined is the default too');
  assert.equal(addLine([], burger(), ['half'])[0].quantity, 1);
});

test('a quantity makes one line of that many, priced per unit', () => {
  const lines = addLine([], burger(), ['full', 'butter'], 3);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 3);
  assert.equal(lines[0].price, 240, 'the line price stays ONE unit, options included: 120 + 100 + 20');
  assert.equal(lines[0].itemId, 'burger:butter.full', 'the line identity does not depend on the quantity');
  assert.deepEqual(lines[0].options.map((o) => o.choiceId), ['full', 'butter']);
});

test('a quantity added to a line that is already there raises it; another choice set is another line', () => {
  let lines = addLine([], burger(), ['half'], 2);
  lines = addLine(lines, burger(), ['half'], 3);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 5);
  lines = addLine(lines, burger(), ['full'], 4);
  assert.equal(lines.length, 2);
  assert.equal(quantityOfDish(lines, 'burger'), 9, 'the dish counts over its lines');
  lines = addLine(lines, plain(), [], 7);
  assert.equal(lines.at(-1).quantity, 7);
});

test('a line never holds more than 99, whether it comes in at once or in two goes', () => {
  assert.equal(addLine([], plain(), [], 99)[0].quantity, 99);
  assert.equal(addLine([], plain(), [], 100)[0].quantity, MAX_LINE_QUANTITY, 'over the limit is cut, not refused');
  assert.equal(addLine([], plain(), [], 5000)[0].quantity, MAX_LINE_QUANTITY);
  const lines = addLine(addLine([], plain(), [], 98), plain(), [], 5);
  assert.equal(lines[0].quantity, MAX_LINE_QUANTITY);
});

test('a fraction is cut, and anything below 1 or not a number adds nothing', () => {
  assert.equal(addLine([], plain(), [], 2.9)[0].quantity, 2);
  const start = addLine([], plain(), [], 2);
  assert.equal(addLine(start, plain(), [], 0), null);
  assert.equal(addLine(start, plain(), [], -3), null);
  assert.equal(addLine(start, plain(), [], 0.5), null, 'half a dish is nothing');
  assert.equal(addLine(start, plain(), [], Number.NaN), null);
  assert.equal(start[0].quantity, 2, 'the cart that went in is untouched');
});

test('choices that do not resolve add nothing, whatever the quantity', () => {
  const start = addLine([], plain(), [], 2);
  assert.equal(addLine(start, burger(), [], 5), null, 'the required Size group is empty');
  assert.equal(addLine(start, burger({ isAvailable: false }), ['half'], 5), null, 'a sold-out dish');
  assert.equal(addLine(start, burger(), ['half', 'nope'], 5), null, 'an unknown choice id');
  assert.equal(start.length, 1);
});

test('a combo comes with its linked parts on the line, whatever the quantity', () => {
  const combo = {
    id: 'combo', categoryId: 'combos', name: { en: 'Burger combo' }, description: {}, price: 99, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: ['combo'],
    options: [
      group('gchips', 'single', 1, 1, [choice('cchips', 0, { itemId: 'chips', qty: 1 })]),
      group('groti', 'single', 1, 1, [choice('croti', 0, { itemId: 'roti', qty: 2 })]),
    ],
  };
  const lines = addLine([], combo, ['cchips', 'croti'], 4);
  assert.equal(lines[0].quantity, 4);
  assert.deepEqual(lines[0].options.map((o) => [o.choiceId, o.itemId, o.qty]), [['cchips', 'chips', 1], ['croti', 'roti', 2]]);
});
