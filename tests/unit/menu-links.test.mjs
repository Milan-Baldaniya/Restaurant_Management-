// Combos made of the menu's own dishes: the pure helpers of src/lib/menu/links.ts and the link rules of validateOptions (docs/menu/combo-spec.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { isLinked, qtyOf, linkedItemIds, isCombo, combosUsing, linkProblems, isOrderable, cachedName, choiceFromDish, dishUnitsOfLine, optionsWithLinks } = await import('../../src/lib/menu/links.ts');
const { validateOptions, newOptionId } = await import('../../src/lib/menu/options.ts');

const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const CHIPS = U(1);
const ALOO = U(2);
const VEG = U(3);
const COKE = U(4);
const COMBO = U(9);

const link = (id, dish, over = {}) => ({ id, name: { en: `cache ${id}` }, delta: 0, available: true, itemId: dish, ...over });
const typed = (id, en, over = {}) => ({ id, name: { en }, delta: 0, available: true, ...over });
const group = (id, choices, min = 1, max = 1, kind = 'single') => ({ id, name: { en: id }, kind, min, max, choices });
const dish = (id, options = [], over = {}) => ({ id, options, isAvailable: true, ...over });

const comboOptions = [
  group('chipsgrp1', [link('chipsch01', CHIPS, { isDefault: true })]),
  group('burgergr1', [link('aloobu001', ALOO), link('vegbu0001', VEG)]),
  group('drinkgrp1', [link('cokedr001', COKE)]),
];

test('a linked choice is one that names a dish; the count defaults to 1', () => {
  assert.equal(isLinked(link('abcd1234', ALOO)), true);
  assert.equal(isLinked(typed('abcd1235', 'Large')), false);
  assert.equal(isLinked({ itemId: '' }), false);
  assert.equal(qtyOf(link('abcd1234', ALOO)), 1);
  assert.equal(qtyOf(link('abcd1234', ALOO, { qty: 2 })), 2);
});

test('a combo is a dish with at least one linked choice, and linkedItemIds lists each dish once', () => {
  assert.equal(isCombo(dish(COMBO, comboOptions)), true);
  assert.equal(isCombo(dish('plain', [group('sizegrp01', [typed('halfch001', 'Half'), typed('fullch001', 'Full')])])), false);
  assert.equal(isCombo(dish('none')), false);
  const twice = [group('grp000001', [link('abcd0001', ALOO)]), group('grp000002', [link('abcd0002', ALOO), link('abcd0003', VEG)], 0, 2, 'multi')];
  assert.deepEqual(linkedItemIds(twice), [ALOO, VEG]);
});

test('combosUsing names the combos that use a dish, never the dish itself', () => {
  const menu = [dish(CHIPS), dish(ALOO), dish(COMBO, comboOptions), dish('other', [group('grp000001', [link('abcd0001', ALOO)])])];
  assert.deepEqual(combosUsing(menu, ALOO).map((d) => d.id), [COMBO, 'other']);
  assert.deepEqual(combosUsing(menu, CHIPS).map((d) => d.id), [COMBO]);
  assert.deepEqual(combosUsing(menu, 'nothing'), []);
  assert.deepEqual(combosUsing(menu, COMBO), [], 'a combo is used by no one');
});

test('linkProblems: itself, a dish that is not there, another combo, a dish other combos use, a bad count (rows 7 and 8)', () => {
  const menu = [dish(CHIPS), dish(ALOO), dish(VEG), dish(COKE), dish(COMBO, comboOptions)];
  assert.deepEqual(linkProblems(dish(COMBO, comboOptions), menu), []);
  assert.deepEqual(linkProblems(dish('new', [group('grp000001', [link('abcd0001', 'new')])]), menu), ['link-self']);
  assert.deepEqual(linkProblems(dish('new', [group('grp000001', [link('abcd0001', U(77))])]), menu), ['link-missing']);
  assert.deepEqual(linkProblems(dish('new', [group('grp000001', [link('abcd0001', COMBO)])]), menu), ['link-nested']);
  assert.deepEqual(linkProblems(dish(COKE, [group('grp000001', [link('abcd0001', ALOO)])]), menu), ['link-used'], 'Coke is in the combo, so it cannot become one');
  assert.deepEqual(linkProblems(dish('new', [group('grp000001', [link('abcd0001', ALOO, { qty: 11 })])]), menu), ['link-qty']);
  assert.deepEqual(linkProblems(dish('new', [group('grp000001', [typed('abcd0001', 'Typed')])]), menu), [], 'no links, nothing to check');
});

test('isOrderable: a dish needs to be on sale and every required group needs enough choices on sale (rows 3 and 4)', () => {
  const sold = (id) => (g) => ({ ...g, choices: g.choices.map((c) => (c.id === id ? { ...c, available: false } : c)) });
  assert.equal(isOrderable(dish(COMBO, comboOptions)), true);
  assert.equal(isOrderable(dish(COMBO, comboOptions, { isAvailable: false })), false);
  assert.equal(isOrderable(dish(COMBO, comboOptions.map(sold('aloobu001')))), true, 'Veg burger is still there');
  assert.equal(isOrderable(dish(COMBO, comboOptions.map(sold('chipsch01')))), false, 'the only chips are sold out');
  assert.equal(isOrderable(dish(COMBO, comboOptions.map(sold('cokedr001')))), false);
  const optional = group('extragrp1', [typed('extrach001', 'Extra')], 0, 1, 'multi');
  assert.equal(isOrderable(dish('d', [{ ...optional, choices: [{ ...optional.choices[0], available: false }] }])), true, 'a sold-out optional extra does not block the dish');
});

test('choiceFromDish copies the names (cut to 60 characters) and writes the link, with a count only when it is not 1', () => {
  const long = 'x'.repeat(80);
  const choice = choiceFromDish({ id: ALOO, name: { en: long, hi: 'आलू बर्गर', gu: '' } }, 'abcd1234');
  assert.deepEqual(choice, { id: 'abcd1234', name: { en: 'x'.repeat(60), hi: 'आलू बर्गर' }, delta: 0, available: true, itemId: ALOO });
  assert.equal(cachedName({ en: ' Chips ' }).en, 'Chips');
  const two = choiceFromDish({ id: CHIPS, name: { en: 'Roti' } }, 'abcd1235', { qty: 2, delta: 10, isDefault: true });
  assert.deepEqual(two, { id: 'abcd1235', name: { en: 'Roti' }, delta: 10, available: true, itemId: CHIPS, qty: 2, isDefault: true });
  assert.equal('qty' in choiceFromDish({ id: CHIPS, name: { en: 'Roti' } }, 'abcd1236', { qty: 1 }), false);
  assert.deepEqual(validateOptions([group('grp000001', [choice, two])]), [], 'what the editor builds passes the validator');
  assert.ok(newOptionId().length === 8);
});

test('validateOptions: a link is a dish id (a uuid live, a slug in the demo), the count is 1 to 10, and a count needs a link', () => {
  const wrap = (c) => validateOptions([group('grp000001', [c])]);
  assert.deepEqual(wrap(link('abcd0001', ALOO)), []);
  assert.deepEqual(wrap(link('abcd0001', ALOO, { qty: 10 })), []);
  assert.deepEqual(wrap(link('abcd0001', 'not a dish!')), ['link-id']);
  assert.deepEqual(wrap(link('abcd0001', 'dal-makhani')), [], 'the demo restaurant uses slugs as dish ids');
  assert.deepEqual(wrap(link('abcd0001', '')), ['link-id']);
  assert.deepEqual(wrap(link('abcd0001', ALOO, { qty: 11 })), ['link-qty']);
  assert.deepEqual(wrap(link('abcd0001', ALOO, { qty: 0 })), ['link-qty']);
  assert.deepEqual(wrap(link('abcd0001', ALOO, { qty: 1.5 })), ['link-qty']);
  assert.deepEqual(wrap(typed('abcd0001', 'Typed', { qty: 2 })), ['link-qty']);
});

test('dishUnitsOfLine: a line counts its own dish and every linked part by dish id (rows 10 and 11)', () => {
  const chipsOption = { groupId: 'g', groupName: { en: 'Chips' }, choiceId: 'c1', choiceName: { en: 'Chips' }, delta: 0, itemId: CHIPS, qty: 1 };
  const rotiOption = { groupId: 'g', groupName: { en: 'Roti' }, choiceId: 'c2', choiceName: { en: 'Roti' }, delta: 0, itemId: U(5), qty: 2 };
  const typedOption = { groupId: 'g', groupName: { en: 'Size' }, choiceId: 'c3', choiceName: { en: 'Full' }, delta: 100 };
  const line = { menuItemId: COMBO, name: { en: 'Thali' }, quantity: 3, options: [rotiOption, typedOption, chipsOption] };
  assert.deepEqual(dishUnitsOfLine(line), [
    { dishId: COMBO, name: { en: 'Thali' }, units: 3 },
    { dishId: U(5), name: { en: 'Roti' }, units: 6 },
    { dishId: CHIPS, name: { en: 'Chips' }, units: 3 },
  ]);
  assert.deepEqual(dishUnitsOfLine({ menuItemId: ALOO, name: { en: 'Aloo burger' }, quantity: 2, options: [] }), [{ dishId: ALOO, name: { en: 'Aloo burger' }, units: 2 }]);
  assert.deepEqual(dishUnitsOfLine({ name: { en: 'Old line' }, quantity: 1 }), [{ dishId: null, name: { en: 'Old line' }, units: 1 }], 'a legacy line without a dish id');

  // A burger sold alone twice and inside two combos is ONE dish with four units.
  const total = new Map();
  const lines = [
    { menuItemId: ALOO, name: { en: 'Aloo burger' }, quantity: 2, options: [] },
    { menuItemId: COMBO, name: { en: 'Burger combo' }, quantity: 2, options: [{ ...chipsOption, itemId: ALOO, choiceName: { en: 'Aloo burger' } }] },
  ];
  for (const l of lines) for (const u of dishUnitsOfLine(l)) total.set(u.dishId, (total.get(u.dishId) ?? 0) + u.units);
  assert.equal(total.get(ALOO), 4);
  assert.equal(total.get(COMBO), 2);
});

test('optionsWithLinks resolves a linked choice against the dishes: live names, picture, count, availability; a gone dish is never free (rows 3, 6 and 9)', () => {
  const dishes = new Map([
    [CHIPS, { name: { en: 'Chips', hi: 'चिप्स' }, imageUrl: 'https://x/chips.webp', dietary: 'veg', isAvailable: true }],
    [ALOO, { name: { en: 'Aloo burger (renamed)' }, imageUrl: null, dietary: 'veg', isAvailable: true }],
    [COKE, { name: { en: 'Coke' }, imageUrl: null, dietary: 'veg', isAvailable: false }],
  ]);
  const resolved = optionsWithLinks(comboOptions, (id) => dishes.get(id));
  const choice = (id) => resolved.flatMap((g) => g.choices).find((c) => c.id === id);
  assert.deepEqual([choice('chipsch01').name, choice('chipsch01').imageUrl, choice('chipsch01').qty], [{ en: 'Chips', hi: 'चिप्स' }, 'https://x/chips.webp', 1]);
  assert.equal(choice('aloobu001').name.en, 'Aloo burger (renamed)', 'a rename shows at once');
  assert.equal(choice('aloobu001').available, true);
  assert.equal(choice('cokedr001').available, false, 'a dish that is not on sale');
  assert.equal(choice('vegbu0001').available, false, 'a dish that is gone');
  assert.deepEqual(choice('vegbu0001').name, { en: 'cache vegbu0001' }, 'only the cached name is left to show');
  assert.equal(choice('vegbu0001').imageUrl, null);
  const sizes = [group('sizegrp01', [typed('halfch001', 'Half')])];
  assert.deepEqual(optionsWithLinks(sizes, () => undefined), sizes, 'a typed choice is returned as it is');
  assert.equal(optionsWithLinks([group('g0000001', [link('abcd0001', ALOO, { available: false })])], (id) => dishes.get(id))[0].choices[0].available, false, 'sold out stays sold out');
  assert.equal(isOrderable(dish(COMBO, resolved)), false, 'the dishes Coke and Veg burger are out: the drink group has no choice left');
});
