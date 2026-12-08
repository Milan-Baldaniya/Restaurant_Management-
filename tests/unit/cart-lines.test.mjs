// src/lib/ordering/cart-lines.ts: the guest's cart as plain functions (add, merge, a cart saved before options existed, change a quantity, check the lines
// again against a fresh menu). The pricing rules themselves are proven in price-basket.test.mjs; here the question is what happens to the LINES.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

// cart-lines.ts reads the combo helpers of src/lib/menu/links.ts, which imports its neighbour without an extension: the alias hook resolves that.
registerAtAlias();
const { addLine, blockedBy, canOrder, clearGroup, comboSummary, dishIdOf, hydrateLines, includedChoiceIds, isIncludedGroup, lastLineOfDish, lineOptionsText, lineQuantity, MAX_LINE_QUANTITY, missingGroups, partLabel, pickChoice, priceDependsOnChoice, quantityOfDish, reResolveLines, setLineQuantity, startingChoices } = await import('../../src/lib/ordering/cart-lines.ts');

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

// ── Combos: dishes of the menu inside a dish (docs/menu/combo-spec.md) ─────────────────────────────────────────────────────────────────────────
// What the guest receives is already resolved: a linked choice carries the dish's live name, picture, dietary mark and count, and `available` already says
// whether the dish is on sale. A combo is an ordinary dish: its line key, its pricing and its merging are the ones every dish has.

const ROTI = '00000000-0000-4000-8000-000000000001';
const ALOO = '00000000-0000-4000-8000-000000000002';
const VEG = '00000000-0000-4000-8000-000000000003';
const COKE = '00000000-0000-4000-8000-000000000004';
const SPRITE = '00000000-0000-4000-8000-000000000005';

const part = (id, dishId, en, over = {}) => ({ id, name: { en, hi: `${en} hi` }, delta: 0, available: true, itemId: dishId, qty: 1, imageUrl: null, dietary: 'veg', ...over });

/** Burger combo 99: Included roti x2, a burger to choose (Aloo tikki / Veg +20) and a drink to choose (Coke / Sprite). */
function combo(over = {}, parts = {}) {
  return {
    id: 'combo', categoryId: 'combos', name: { en: 'Burger combo' }, description: {}, price: 99, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: ['combo'],
    options: [
      group('rotigrp1', 'single', 1, 1, [part('rotich01', ROTI, 'Roti', { qty: 2, ...(parts.roti ?? {}) })]),
      group('burgergr', 'single', 1, 1, [part('alooburg1', ALOO, 'Aloo tikki', parts.aloo), part('vegburg01', VEG, 'Veg', { delta: 20, ...(parts.veg ?? {}) })]),
      group('drinkgrp1', 'single', 1, 1, [part('cokedrin1', COKE, 'Coke', parts.coke), part('spritedr1', SPRITE, 'Sprite', parts.sprite)]),
    ],
    ...over,
  };
}

test('a combo is added like any dish: its line key is the dish and the sorted choices, and a part carries its dish and count', () => {
  const lines = addLine([], combo(), ['rotich01', 'alooburg1', 'cokedrin1']);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].itemId, 'combo:alooburg1.cokedrin1.rotich01');
  assert.equal(lines[0].price, 99);
  assert.deepEqual(lines[0].options.map((o) => [o.choiceId, o.itemId, o.qty]), [['rotich01', ROTI, 2], ['alooburg1', ALOO, 1], ['cokedrin1', COKE, 1]]);
  assert.equal(lines[0].options[0].choiceName.en, 'Roti', 'the name is the dish name the guest received');
});

test('a count is not part of the line key: the same parts merge, another burger is another line, and a premium burger adds its charge', () => {
  let lines = addLine([], combo(), ['rotich01', 'alooburg1', 'cokedrin1']);
  lines = addLine(lines, combo(), ['cokedrin1', 'alooburg1', 'rotich01']);
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 2);
  lines = addLine(lines, combo(), ['rotich01', 'vegburg01', 'spritedr1']);
  assert.equal(lines.length, 2);
  assert.equal(lines[1].price, 119, '99 + 20');
  assert.equal(quantityOfDish(lines, 'combo'), 3);
});

test('a combo cannot be added without its choices, or with a sold-out part', () => {
  assert.equal(addLine([], combo(), []), null, 'nothing chosen: the included roti and both groups are missing');
  assert.equal(addLine([], combo(), ['alooburg1', 'cokedrin1']), null, 'the included roti was not chosen');
  assert.equal(addLine([], combo(), ['rotich01', 'alooburg1']), null, 'no drink');
  assert.equal(addLine([], combo({}, { coke: { available: false } }), ['rotich01', 'alooburg1', 'cokedrin1']), null, 'Coke is sold out');
  assert.notEqual(addLine([], combo({}, { coke: { available: false } }), ['rotich01', 'alooburg1', 'spritedr1']), null, 'Sprite is still there');
  assert.equal(addLine([], combo({}, { roti: { available: false } }), ['rotich01', 'alooburg1', 'cokedrin1']), null, 'the included roti is sold out');
});

test('an included group is a required single group with one linked choice; a typed one-choice group stays a radio', () => {
  const [included, burger2, drink] = combo().options;
  assert.equal(isIncludedGroup(included), true);
  assert.equal(isIncludedGroup(burger2), false, 'two choices: the guest chooses');
  assert.equal(isIncludedGroup(drink), false);
  assert.equal(isIncludedGroup(group('typed001', 'single', 1, 1, [choice('only0001')])), false, 'a typed choice is not a dish of the menu');
  assert.equal(isIncludedGroup(group('optional1', 'single', 0, 1, [part('chipsch01', ROTI, 'Chips')])), false, 'optional: the guest may leave it');
  assert.equal(isIncludedGroup(group('multi0001', 'multi', 1, 1, [part('chipsch01', ROTI, 'Chips')])), false);
});

test('the included parts are chosen for the guest, with or without a default flag, once and only while on sale', () => {
  assert.deepEqual(includedChoiceIds(combo()), ['rotich01']);
  assert.deepEqual(includedChoiceIds(combo({}, { roti: { available: false } })), [], 'a sold-out part cannot be chosen');
  assert.deepEqual(startingChoices(combo(), undefined), ['rotich01']);
  const flagged = combo({}, { roti: { isDefault: true } });
  assert.deepEqual(startingChoices(flagged, undefined), ['rotich01'], 'the default flag and the included rule name it once');
  assert.deepEqual(startingChoices(combo(), ['alooburg1']), ['alooburg1', 'rotich01'], 'a draft keeps its choices and the included part is still there');
  assert.deepEqual(startingChoices(combo(), []), ['rotich01'], 'clearing everything never takes an included part away');
  assert.deepEqual(missingGroups(combo(), startingChoices(combo(), undefined)).map((g) => g.id), ['burgergr', 'drinkgrp1']);
});

test('canOrder: a combo whose only chips are sold out cannot be ordered; one sold-out drink of two can; a stub without options is judged on its own flag', () => {
  assert.equal(canOrder(combo()), true);
  assert.equal(canOrder(combo({}, { coke: { available: false } })), true);
  assert.equal(canOrder(combo({}, { coke: { available: false }, sprite: { available: false } })), false, 'every drink is gone');
  assert.equal(canOrder(combo({}, { roti: { available: false } })), false, 'the included part is gone');
  assert.equal(canOrder(combo({ isAvailable: false })), false);
  assert.equal(canOrder({ isAvailable: true }), true);
  assert.equal(canOrder({ isAvailable: false }), false);
  assert.equal(canOrder(burger()), true, 'a dish with typed options is judged the same way');
});

test('blockedBy names what stops a combo: the sold-out included dish, or the group whose every choice is gone', () => {
  assert.deepEqual(blockedBy(combo()), []);
  assert.deepEqual(blockedBy(combo({}, { roti: { available: false } })).map((n) => n.en), ['Roti']);
  assert.deepEqual(blockedBy(combo({}, { coke: { available: false }, sprite: { available: false } })).map((n) => n.en), ['drinkgrp1'], 'the group name (the fixture names a group by its id)');
  assert.deepEqual(blockedBy(combo({}, { coke: { available: false } })), [], 'one choice left is enough');
});

test('comboSummary: what is included (with counts and sold-out marks) and what the guest chooses; null for a dish that is not a combo', () => {
  const summary = comboSummary(combo({}, { roti: { available: false } }));
  assert.deepEqual(summary.included.map((p) => [p.name.en, p.qty, p.available]), [['Roti', 2, false]]);
  assert.deepEqual(summary.choose.map((g) => [g.name.en, g.available]), [['burgergr', true], ['drinkgrp1', true]]);
  const noDrinks = comboSummary(combo({}, { coke: { available: false }, sprite: { available: false } }));
  assert.deepEqual(noDrinks.choose.map((g) => [g.name.en, g.available]), [['burgergr', true], ['drinkgrp1', false]], 'a group with nothing left on sale is marked');
  assert.equal(comboSummary(burger()), null, 'a typed Size and Extras are not a combo');
  assert.equal(comboSummary(plain()), null);
  const optionalOnly = combo({ options: [group('addchips1', 'multi', 0, 1, [part('chipsch01', ROTI, 'Chips')])] });
  assert.deepEqual(comboSummary(optionalOnly), { included: [], choose: [] }, 'an optional add-on is not listed as included or as a choice');
});

test('partLabel and lineOptionsText write a count above one after the name, "Roti x2", and nothing for one', () => {
  assert.equal(partLabel('Roti', 2), 'Roti x2');
  assert.equal(partLabel('Roti', 1), 'Roti');
  assert.equal(partLabel('Roti', undefined), 'Roti');
  assert.equal(partLabel('', 3), '');
  const line = addLine([], combo(), ['rotich01', 'alooburg1', 'cokedrin1'])[0];
  assert.equal(lineOptionsText(line.options, 'en'), 'Roti x2, Aloo tikki, Coke');
  assert.equal(lineOptionsText(line.options, 'hi'), 'Roti hi x2, Aloo tikki hi, Coke hi', 'the dish names come in the guest language');
  assert.equal(lineOptionsText([], 'en'), '');
  assert.equal(lineOptionsText(undefined, 'en'), '');
  const sized = addLine([], burger(), ['full', 'butter'])[0];
  assert.equal(lineOptionsText(sized.options, 'en'), 'full, butter', 'typed choices read as before (the fixture names a choice by its id)');
});

test('re-resolving a combo against the same menu changes nothing; a renamed part shows its new name; a sold-out part takes the line off', () => {
  const lines = addLine([], combo(), ['rotich01', 'alooburg1', 'cokedrin1']);
  const same = reResolveLines(lines, [combo()]);
  assert.equal(same.changed, false);
  assert.deepEqual(same.lines, lines);

  const renamed = reResolveLines(lines, [combo({}, { aloo: { name: { en: 'Aloo tikki burger' } } })]);
  assert.equal(renamed.changed, true);
  assert.equal(renamed.lines[0].options[1].choiceName.en, 'Aloo tikki burger', 'the cart shows the dish name of today');
  assert.equal(renamed.lines[0].itemId, lines[0].itemId, 'the key is the same');

  const cokeGone = reResolveLines(lines, [combo({}, { coke: { available: false } })]);
  assert.deepEqual(cokeGone.removed.map((r) => r.reason), ['changed'], 'the guest has to choose another drink');
  const chipsGone = reResolveLines(lines, [combo({}, { roti: { available: false } })]);
  assert.deepEqual(chipsGone.removed.map((r) => r.reason), ['unavailable'], 'the combo cannot be served at all');
  const allDrinksGone = reResolveLines(lines, [combo({}, { coke: { available: false }, sprite: { available: false } })]);
  assert.deepEqual(allDrinksGone.removed.map((r) => r.reason), ['unavailable']);
});

test('a combo line saved before the link fields existed is rebuilt with them', () => {
  const lines = addLine([], combo(), ['rotich01', 'alooburg1', 'cokedrin1']);
  const saved = lines.map((line) => ({ ...line, options: line.options.map(({ itemId, qty, ...rest }) => rest) }));
  assert.equal(saved[0].options[0].qty, undefined, 'the saved line has no count');
  const result = reResolveLines(hydrateLines(saved), [combo()]);
  assert.equal(result.lines[0].options[0].qty, 2);
  assert.equal(result.lines[0].options[0].itemId, ROTI);
  assert.equal(result.changed, true);
});

test('a combo line survives a JSON round trip with its parts', () => {
  const lines = addLine([], combo(), ['rotich01', 'vegburg01', 'spritedr1']);
  assert.deepEqual(hydrateLines(JSON.parse(JSON.stringify(lines))), lines);
});

test('the menu says "from" only when what the guest picks changes the price: a size does, a fixed-price combo and optional extras do not', () => {
  assert.equal(priceDependsOnChoice(burger()), true, 'a required Size of Half / Full +100');
  assert.equal(priceDependsOnChoice(plain()), false, 'no options');
  assert.equal(priceDependsOnChoice(plain({ options: [group('extra', 'multi', 0, 1, [choice('butter', 10)])] })), false, 'extras are optional');
  assert.equal(priceDependsOnChoice(combo()), true, 'the veg burger of the combo costs 20 more');
  const fixed = combo({ options: combo().options.map((g) => ({ ...g, choices: g.choices.map((c) => ({ ...c, delta: 0 })) })) });
  assert.equal(priceDependsOnChoice(fixed), false, 'every choice costs the same: the price is the combos own');
  const oneLeft = combo({}, { aloo: { available: false } });
  assert.equal(priceDependsOnChoice(oneLeft), false, 'only the premium burger is on sale, so it is the price');
  assert.equal(priceDependsOnChoice({ options: undefined }), false, 'a stub without options');
});
