// src/lib/ordering/cart-lines.ts: the guest's cart as plain functions (add, merge, a cart saved before options existed, change a quantity, check the lines
// again against a fresh menu). The pricing rules themselves are proven in price-basket.test.mjs; here the question is what happens to the LINES.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addLine, clearGroup, dishIdOf, hydrateLines, lastLineOfDish, lineQuantity, MAX_LINE_QUANTITY, missingGroups, pickChoice, quantityOfDish, reResolveLines, setLineQuantity, startingChoices } from '../../src/lib/ordering/cart-lines.ts';

const choice = (id, delta = 0, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const group = (id, kind, min, max, choices) => ({ id, name: { en: id }, kind, min, max, choices });

/** A dish with a required Size (Half 0 / Full +100) and optional Extras (butter +20, cheese +30, up to 2). */
function burger(over = {}) {
  return {
    id: 'burger', categoryId: 'mains', name: { en: 'Burger' }, description: {}, price: 120, imageUrl: null, dietary: 'non_veg', isAvailable: true, isPopular: false, badges: [],
    options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100)]), group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)])],
    ...over,
  };
}
const plain = (over = {}) => ({ id: 'naan', categoryId: 'breads', name: { en: 'Naan' }, description: {}, price: 60, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: [], options: [], ...over });

test('a dish without options keeps the dish id as its line id, and adding it twice is one line of 2', () => {
  let lines = addLine([], plain());
  assert.equal(lines.length, 1);
  assert.equal(lines[0].itemId, 'naan');
  assert.equal(lines[0].menuItemId, 'naan');
  assert.deepEqual(lines[0].options, []);
  lines = addLine(lines, plain());
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 2);
});

test('two different choice sets of one dish are two lines; the same set (in any order) merges', () => {
  let lines = addLine([], burger(), ['half']);
  lines = addLine(lines, burger(), ['full', 'butter']);
  assert.equal(lines.length, 2);
  assert.deepEqual(lines.map((l) => l.price), [120, 220 + 20]);
  assert.equal(quantityOfDish(lines, 'burger'), 2);

  lines = addLine(lines, burger(), ['butter', 'full']);
  assert.equal(lines.length, 2, 'butter+full in another order is the same line');
  assert.equal(lines[1].quantity, 2);
  assert.equal(quantityOfDish(lines, 'burger'), 3);
  assert.equal(lines[1].itemId, 'burger:butter.full', 'the line id is the dish id and the sorted choice ids');
  assert.equal(lines[1].options.map((o) => o.choiceId).join(), 'full,butter', 'the snapshot is in the dish group order');
});

test('choices that do not resolve add nothing', () => {
  const start = addLine([], plain());
  assert.equal(addLine(start, burger(), []), null, 'the required Size group is empty');
  assert.equal(addLine(start, burger(), ['half', 'full']), null, 'two choices in a single group');
  assert.equal(addLine(start, burger(), ['half', 'nope']), null, 'an unknown choice id');
  assert.equal(addLine(start, burger({ isAvailable: false }), ['half']), null, 'a sold-out dish');
  const soldOut = burger({ options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100, { available: false })])] });
  assert.equal(addLine(start, soldOut, ['full']), null, 'a sold-out choice');
  assert.equal(start.length, 1, 'the cart that went in is untouched');
});

test('a cart saved before options existed still loads', () => {
  const legacy = [
    { itemId: 'paneer-tikka', name: { en: 'Paneer tikka' }, price: 260, quantity: 2, dietary: 'veg', imageUrl: null },
    { itemId: 'dal', name: { en: 'Dal' }, price: 240, quantity: 1, dietary: null, imageUrl: '/x.jpg' },
  ];
  const lines = hydrateLines(legacy);
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0].options, []);
  assert.equal(lines[0].menuItemId, 'paneer-tikka');
  assert.equal(dishIdOf(lines[0]), 'paneer-tikka');
  assert.equal(lines[1].imageUrl, '/x.jpg');
  // Adding the same dish again merges into the loaded line (same line id), it does not create a second line.
  const added = addLine(lines, plain({ id: 'paneer-tikka', price: 260, name: { en: 'Paneer tikka' } }));
  assert.equal(added.length, 2);
  assert.equal(added[0].quantity, 3);
  assert.equal(quantityOfDish(added, 'paneer-tikka'), 3);
});

test('a saved cart with junk in it loads what is usable and nothing breaks', () => {
  assert.deepEqual(hydrateLines(undefined), []);
  assert.deepEqual(hydrateLines('x'), []);
  const lines = hydrateLines([
    null,
    7,
    { itemId: '', name: { en: 'A' }, price: 1, quantity: 1 },
    { itemId: 'a', name: { en: 'A' }, price: 1, quantity: 0 },
    { itemId: 'b', name: { en: 'B' }, price: -5, quantity: 1 },
    { itemId: 'c', price: 5, quantity: 1 },
    { itemId: 'd', name: { en: 'D' }, price: 10, quantity: 250, dietary: 'unknown', options: [{ bad: true }] },
    { itemId: 'd', name: { en: 'D' }, price: 10, quantity: 5 },
  ]);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].itemId, 'd');
  assert.equal(lines[0].quantity, MAX_LINE_QUANTITY, 'a quantity is at most 99, and two copies of one line merge');
  assert.equal(lines[0].dietary, null);
  assert.deepEqual(lines[0].options, []);
});

test('a cart saved with options survives a JSON round trip unchanged', () => {
  const lines = addLine(addLine([], burger(), ['half']), burger(), ['full', 'cheese']);
  assert.deepEqual(hydrateLines(JSON.parse(JSON.stringify(lines))), lines);
});

test('quantity: set, remove at zero, never above 99, an unknown line changes nothing', () => {
  let lines = addLine(addLine([], burger(), ['half']), plain());
  lines = setLineQuantity(lines, 'burger:half', 4);
  assert.equal(lineQuantity(lines, 'burger:half'), 4);
  assert.equal(lineQuantity(lines, 'naan'), 1);
  assert.equal(setLineQuantity(lines, 'burger:half', 500).find((l) => l.itemId === 'burger:half').quantity, MAX_LINE_QUANTITY);
  assert.deepEqual(setLineQuantity(lines, 'nothing', 3), lines);
  const gone = setLineQuantity(lines, 'burger:half', 0);
  assert.deepEqual(gone.map((l) => l.itemId), ['naan']);
  assert.equal(quantityOfDish(gone, 'burger'), 0);
  assert.deepEqual(setLineQuantity(lines, 'naan', -1).map((l) => l.itemId), ['burger:half']);
});

test('the last line of a dish is what its minus takes one from', () => {
  const lines = addLine(addLine(addLine([], burger(), ['half']), plain()), burger(), ['full']);
  assert.equal(lastLineOfDish(lines, 'burger').itemId, 'burger:full');
  assert.equal(lastLineOfDish(lines, 'naan').itemId, 'naan');
  assert.equal(lastLineOfDish(lines, 'missing'), undefined);
});

test('re-resolving against the same menu changes nothing', () => {
  const lines = addLine(addLine([], burger(), ['half']), plain());
  const result = reResolveLines(lines, [burger(), plain()]);
  assert.equal(result.changed, false);
  assert.deepEqual(result.removed, []);
  assert.deepEqual(result.lines, lines);
});

test('re-resolving drops a line whose dish is gone or sold out, or whose choices no longer fit', () => {
  const lines = addLine(addLine(addLine([], burger(), ['full', 'butter']), plain()), burger(), ['half']);
  const reason = (menu) => reResolveLines(lines, menu).removed.map((r) => `${r.line.itemId}=${r.reason}`).sort();

  assert.deepEqual(reason([plain()]), ['burger:butter.full=gone', 'burger:half=gone']);
  assert.deepEqual(reason([burger({ isAvailable: false }), plain()]), ['burger:butter.full=unavailable', 'burger:half=unavailable']);
  // The owner sold "full" out: only the line that has it goes.
  const fullSoldOut = burger({ options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100, { available: false })]), group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)])] });
  assert.deepEqual(reason([fullSoldOut, plain()]), ['burger:butter.full=changed']);
  // The owner deleted the butter choice.
  const noButter = burger({ options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100)]), group('extras', 'multi', 0, 2, [choice('cheese', 30)])] });
  assert.deepEqual(reason([noButter, plain()]), ['burger:butter.full=changed']);
  // The owner added a new required group: every old line of the dish needs a choice it does not have.
  const newRequired = burger({ options: [...burger().options, group('sauce', 'single', 1, 1, [choice('mayo'), choice('ketchup')])] });
  assert.deepEqual(reason([newRequired, plain()]), ['burger:butter.full=changed', 'burger:half=changed']);

  const kept = reResolveLines(lines, [fullSoldOut, plain()]);
  assert.deepEqual(kept.lines.map((l) => l.itemId), ['naan', 'burger:half']);
  assert.equal(kept.changed, true);
});

test('a cart line of a dish that got options after it was added is dropped when a required group appeared, and kept when the group is optional', () => {
  const legacy = hydrateLines([{ itemId: 'naan', name: { en: 'Naan' }, price: 60, quantity: 2, dietary: 'veg', imageUrl: null }]);
  const required = plain({ options: [group('size', 'single', 1, 1, [choice('small'), choice('large', 20)])] });
  assert.deepEqual(reResolveLines(legacy, [required]).removed.map((r) => r.reason), ['changed']);
  const optional = plain({ options: [group('extra', 'multi', 0, 1, [choice('butter', 10)])] });
  const result = reResolveLines(legacy, [optional]);
  assert.deepEqual(result.removed, []);
  assert.equal(result.lines[0].quantity, 2);
  assert.equal(result.lines[0].menuItemId, 'naan');
});

test('re-resolving refreshes a line to the current price, name and option prices', () => {
  const lines = addLine([], burger(), ['full', 'cheese']); // 120 + 100 + 30 = 250
  assert.equal(lines[0].price, 250);
  const repriced = burger({ price: 130, name: { en: 'Big burger' }, options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 110)]), group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)])] });
  const result = reResolveLines(lines, [repriced]);
  assert.equal(result.changed, true);
  assert.deepEqual(result.removed, []);
  assert.equal(result.lines[0].price, 270, '130 + 110 + 30');
  assert.equal(result.lines[0].name.en, 'Big burger');
  assert.equal(result.lines[0].quantity, 1);
});

test('random dishes and choice sets: adding then re-resolving against the same menu is a no-op, and a line is priced like its dish', () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let added = 0;
  for (let i = 0; i < 400; i += 1) {
    const groups = Array.from({ length: Math.floor(rand() * 4) }, (_, g) => {
      const kind = rand() < 0.5 ? 'single' : 'multi';
      const choices = Array.from({ length: 1 + Math.floor(rand() * 4) }, (_, c) => choice(`g${g}c${c}x`, Math.floor(rand() * 50) * 5, { available: rand() < 0.9 }));
      const min = kind === 'single' ? Math.floor(rand() * 2) : Math.floor(rand() * 2);
      const max = kind === 'single' ? 1 : Math.max(min, 1 + Math.floor(rand() * choices.length));
      return group(`g${g}xxx`, kind, min, Math.min(max, kind === 'single' ? 1 : choices.length), choices);
    });
    const item = plain({ id: `dish${i}`, price: 50 + Math.floor(rand() * 300), options: groups });
    const picks = groups.flatMap((g) => g.choices.filter(() => rand() < 0.4).map((c) => c.id));
    const lines = addLine([], item, picks);
    if (!lines) continue;
    added += 1;
    const unit = Math.round(item.price * 100) + lines[0].options.reduce((sum, o) => sum + Math.round(o.delta * 100), 0);
    assert.equal(Math.round(lines[0].price * 100), unit);
    const again = reResolveLines(lines, [item]);
    assert.equal(again.changed, false);
    assert.deepEqual(again.lines, lines);
  }
  assert.ok(added > 50, `enough random lines resolved to mean something (${added})`);
});

test('the option sheet: a single group swaps its choice, a multi group toggles up to its max, other groups are never touched', () => {
  const dish = burger();
  const [size, extras] = dish.options;
  assert.deepEqual(pickChoice(size, [], 'half'), ['half']);
  assert.deepEqual(pickChoice(size, ['half'], 'full'), ['full'], 'a second size replaces the first');
  assert.deepEqual(pickChoice(size, ['half', 'butter'], 'full'), ['butter', 'full'], 'the extras stay');
  assert.deepEqual(pickChoice(extras, ['half'], 'butter'), ['half', 'butter']);
  assert.deepEqual(pickChoice(extras, ['half', 'butter'], 'cheese'), ['half', 'butter', 'cheese']);
  assert.deepEqual(pickChoice(extras, ['half', 'butter', 'cheese'], 'butter'), ['half', 'cheese'], 'tapping a chosen extra removes it');
  const one = group('one', 'multi', 0, 1, [choice('aaaa'), choice('bbbb')]);
  assert.deepEqual(pickChoice(one, ['aaaa'], 'bbbb'), ['aaaa'], 'a multi group at its max ignores a new choice');
  assert.deepEqual(pickChoice(size, ['half'], 'nope'), ['half'], 'an unknown choice changes nothing');
  const soldOut = group('s', 'single', 1, 1, [choice('aaaa'), choice('bbbb', 0, { available: false })]);
  assert.deepEqual(pickChoice(soldOut, ['aaaa'], 'bbbb'), ['aaaa'], 'a sold-out choice cannot be picked');
});

test('the option sheet: a required group is missing until it has its choices, and clearing a group leaves the others', () => {
  const dish = burger();
  assert.deepEqual(missingGroups(dish, []).map((g) => g.id), ['size']);
  assert.deepEqual(missingGroups(dish, ['butter']).map((g) => g.id), ['size']);
  assert.deepEqual(missingGroups(dish, ['half']), []);
  const thali = plain({ options: [group('sabzi', 'single', 1, 1, [choice('aloo'), choice('gobi')]), group('dal', 'single', 1, 1, [choice('tadka'), choice('kadhi')])] });
  assert.deepEqual(missingGroups(thali, ['aloo']).map((g) => g.id), ['dal']);
  const pair = group('pair', 'multi', 2, 3, [choice('aaaa'), choice('bbbb'), choice('cccc')]);
  assert.equal(missingGroups({ options: [pair] }, ['aaaa']).length, 1, 'a multi group with min 2 needs two');
  assert.equal(missingGroups({ options: [pair] }, ['aaaa', 'bbbb']).length, 0);
  assert.deepEqual(clearGroup(dish.options[1], ['half', 'butter', 'cheese']), ['half']);
});

test('the option sheet starts from the dish defaults, or from the draft the guest left, kept only where it still fits', () => {
  const dish = burger({ options: [group('size', 'single', 1, 1, [choice('half'), choice('full', 100, { isDefault: true })]), group('extras', 'multi', 0, 2, [choice('butter', 20), choice('cheese', 30)])] });
  assert.deepEqual(startingChoices(dish, undefined), ['full']);
  assert.deepEqual(startingChoices(dish, ['half', 'butter']), ['half', 'butter'], 'a draft wins over the defaults');
  assert.deepEqual(startingChoices(dish, []), [], 'a guest who cleared everything is not given the defaults back');
  assert.deepEqual(startingChoices(dish, ['half', 'gone']), ['half'], 'a choice the owner has since removed is dropped from the draft');
});
