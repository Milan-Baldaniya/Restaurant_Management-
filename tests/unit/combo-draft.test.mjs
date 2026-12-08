// src/lib/menu/combo-draft.ts: the combo editor's draft (a dish's linked groups as text boxes) and the stored groups it turns into (and back),
// built from dishes picked off the menu (docs/menu/combo-spec.md, docs/menu/CONTRACT-D.md lane D3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const {
  COMBO_PREFIX, INCLUDED_TITLE, OPTIONAL_TITLE, addDishes, cacheName, comboFromGroups, comboModeOf, comboParts, comboProblems, groupsFromCombo, includedIds, isComboGroup, linkedIdsOf,
  newComboGroups, pickableDishes, roomIn, setComboDefault, splitGroups, takenComboIds, typedChoiceCount, wholeDishProblems,
} = await import('../../src/lib/menu/combo-draft.ts');
const { OPTION_ID, OPTION_LIMITS, validateOptions } = await import('../../src/lib/menu/options.ts');
const { combosUsing, isCombo, linkedItemIds } = await import('../../src/lib/menu/links.ts');
const { draftFromGroups, groupsFromDraft } = await import('../../src/lib/menu/option-draft.ts');

const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const CHIPS = U(1);
const ALOO = U(2);
const VEG = U(3);
const COKE = U(4);
const SPRITE = U(5);
const COMBO = U(9);

const dish = (id, en, hi, options = []) => ({ id, name: hi ? { en, hi } : { en }, options, isAvailable: true });
const MENU = [dish(CHIPS, 'Chips', 'चिप्स'), dish(ALOO, 'Aloo tikki burger'), dish(VEG, 'Veg burger'), dish(COKE, 'Coke'), dish(SPRITE, 'Sprite'), dish(COMBO, 'Burger combo')];
const dishOf = (id) => MENU.find((d) => d.id === id);

const link = (id, dishId, over = {}) => ({ id, name: { en: `old ${id}` }, delta: 0, available: true, itemId: dishId, ...over });
const typed = (id, en, over = {}) => ({ id, name: { en }, delta: 0, available: true, ...over });
const group = (id, choices, min = 1, max = 1, kind = 'single', en = id) => ({ id, name: { en }, kind, min, max, choices });

const stored = [
  group('inclchips', [link('chipsch01', CHIPS, { isDefault: true, qty: 2 })], 1, 1, 'single', 'Included'),
  group('coneburger', [link('aloobu001', ALOO), link('vegbu0001', VEG, { delta: 20 })], 1, 1, 'single', 'Burger'),
  group('coptaddons', [link('cokedr001', COKE), link('spritedr1', SPRITE, { delta: 5 })], 0, 2, 'multi', 'Add-ons'),
];

test('which kind a stored combo group is shown as: by its shape, never by its id', () => {
  assert.deepEqual(stored.map(comboModeOf), ['included', 'choose', 'optional']);
  assert.equal(comboModeOf(group('abcd1234', [link('abcd0001', CHIPS)], 0, 1, 'single')), 'optional', 'one optional dish');
  assert.equal(comboModeOf(group('abcd1234', [link('abcd0001', CHIPS), link('abcd0002', COKE)], 0, 1, 'single')), 'choose', 'a single group of several dishes, even if optional');
  assert.equal(comboModeOf(group('abcd1234', [link('abcd0001', CHIPS), link('abcd0002', COKE)], 0, 2, 'multi')), 'optional');
});

test('a dish splits into its typed groups and its combo groups, each in order; a mixed group stays a combo group', () => {
  const size = group('size0001', [typed('half0001', 'Half'), typed('full0001', 'Full', { delta: 50 })]);
  const extras = group('xtra0001', [typed('butter01', 'Butter', { delta: 10 })], 0, 1, 'multi');
  const mixed = group('mixed001', [link('abcd0001', CHIPS), typed('abcd0002', 'Plain rice')], 1, 1);
  const { typed: t, combo } = splitGroups([stored[0], size, stored[1], extras, mixed, stored[2]]);
  assert.deepEqual(t.map((g) => g.id), ['size0001', 'xtra0001']);
  assert.deepEqual(combo.map((g) => g.id), ['inclchips', 'coneburger', 'mixed001', 'coptaddons']);
  assert.equal(comboParts([stored[0], size, stored[1]]), 2, 'a part is a group of linked dishes');
  assert.equal(typedChoiceCount([stored[0], size, stored[1], extras]), 3, 'a combo group is a part, not an option');
  assert.equal(isComboGroup(size), false);
});

test('stored combo groups survive a round trip through the draft: links, counts, charges, defaults, a limit', () => {
  const draft = comboFromGroups(stored);
  assert.deepEqual(draft.map((g) => g.mode), ['included', 'choose', 'optional']);
  assert.equal(draft[0].choices[0].qty, '2');
  assert.equal(draft[1].choices[1].amount, '20');
  assert.equal(draft[1].choices[0].amount, '');
  assert.equal(draft[2].max, null, 'a maximum equal to the number of choices is "any number"');
  const back = groupsFromCombo(draft, dishOf);
  assert.deepEqual(back.problems, []);
  // The names stored on a link are the dish's own, refreshed on every save.
  const expected = stored.map((g) => ({ ...g, choices: g.choices.map((c) => ({ ...c, name: cacheName(dishOf(c.itemId).name) })) }));
  assert.deepEqual(back.groups, expected);
  assert.deepEqual(validateOptions(back.groups), []);
});

test('a typed choice inside a combo group is kept as it is, and a dish that left the menu keeps its cache and is reported', () => {
  const mixed = group('mixed001', [link('abcd0001', CHIPS), typed('abcd0002', 'Plain rice', { delta: 15 })], 1, 1);
  const back = groupsFromCombo(comboFromGroups([mixed]), dishOf);
  assert.deepEqual(back.problems, []);
  assert.deepEqual(back.groups[0].choices[1], mixed.choices[1]);
  assert.equal(back.groups[0].choices[0].itemId, CHIPS);

  const gone = group('gone00001', [link('abcd0001', U(77)), link('abcd0002', COKE)], 1, 1);
  const out = groupsFromCombo(comboFromGroups([gone]), dishOf);
  assert.deepEqual(out.problems, ['combo-missing']);
  assert.deepEqual(out.groups[0].choices[0].name, { en: 'old abcd0001' }, 'what the choice held is kept');
  assert.equal(out.groups[0].choices[0].itemId, U(77));
});

test('picked dishes become groups: each included dish its own group with a count, the others one group', () => {
  const taken = new Set(['size0001']);
  const included = newComboGroups('included', [dishOf(CHIPS), dishOf(COKE)], taken, seeded(3));
  assert.equal(included.length, 2);
  for (const g of included) {
    assert.equal(g.mode, 'included');
    assert.ok(g.id.startsWith(COMBO_PREFIX.included));
    assert.deepEqual([g.en, g.hi, g.gu], [INCLUDED_TITLE.en, INCLUDED_TITLE.hi, INCLUDED_TITLE.gu]);
    assert.equal(g.choices.length, 1);
    assert.equal(g.choices[0].isDefault, true);
    assert.equal(g.choices[0].qty, '1');
  }
  assert.deepEqual(included.map((g) => g.choices[0].itemId), [CHIPS, COKE]);

  const choose = newComboGroups('choose', [dishOf(ALOO), dishOf(VEG)], taken, seeded(4));
  assert.equal(choose.length, 1);
  assert.deepEqual([choose[0].mode, choose[0].en, choose[0].min], ['choose', '', 1]);
  assert.deepEqual(linkedIdsOf(choose[0]), [ALOO, VEG]);
  const optional = newComboGroups('optional', [dishOf(COKE)], taken, seeded(5));
  assert.deepEqual([optional[0].mode, optional[0].en, optional[0].hi, optional[0].gu, optional[0].min, optional[0].max], ['optional', OPTIONAL_TITLE.en, OPTIONAL_TITLE.hi, OPTIONAL_TITLE.gu, 0, null]);
  assert.deepEqual(newComboGroups('choose', [], taken), []);

  // Every id is valid, and unique across the new groups, the old ones and the draft's own.
  const all = [...included, ...choose, ...optional];
  const ids = [...takenComboIds(all)];
  assert.equal(ids.length, all.length + all.reduce((n, g) => n + g.choices.length, 0));
  assert.ok(ids.every((id) => OPTION_ID.test(id) && id !== 'size0001'));
});

test('a combo built from the editor is a valid dish: the shapes the contract names', () => {
  const taken = new Set();
  const draft = [
    ...newComboGroups('included', [dishOf(CHIPS)], taken, seeded(1)),
    ...newComboGroups('choose', [dishOf(ALOO), dishOf(VEG)], new Set([...taken, ...takenComboIds(newComboGroups('included', [dishOf(CHIPS)], taken, seeded(1)))]), seeded(2)),
  ];
  draft[1] = { ...draft[1], en: 'Burger' };
  draft[1].choices[1] = { ...draft[1].choices[1], amount: '20' };
  draft[1] = setComboDefault(draft[1], draft[1].choices[0].id, true);
  draft[0].choices[0] = { ...draft[0].choices[0], qty: '3' };
  const built = groupsFromCombo(draft, dishOf);
  assert.deepEqual(built.problems, []);
  const [included, choose] = built.groups;
  assert.deepEqual([included.kind, included.min, included.max, included.choices.length, included.choices[0].isDefault, included.choices[0].qty, included.choices[0].itemId], ['single', 1, 1, 1, true, 3, CHIPS]);
  assert.deepEqual([choose.kind, choose.min, choose.max, choose.choices.map((c) => c.itemId), choose.choices.map((c) => c.delta), choose.choices.map((c) => c.isDefault === true)], ['single', 1, 1, [ALOO, VEG], [0, 20], [true, false]]);
  assert.deepEqual(choose.choices[0].name, { en: 'Aloo tikki burger' });
  assert.deepEqual(included.choices[0].name, { en: 'Chips', hi: 'चिप्स' });
  assert.equal('qty' in choose.choices[0], false, 'a count of 1 is not stored');
  assert.deepEqual(validateOptions(built.groups), []);
  assert.deepEqual(comboProblems(built, built.groups, { id: COMBO }, MENU), []);
  // Reopened, the same draft comes back.
  assert.deepEqual(groupsFromCombo(comboFromGroups(built.groups), dishOf).groups, built.groups);
});

test('what is wrong with the combo is named in codes: no dishes, one dish to choose from, a bad count, a missing dish, a bad charge', () => {
  const base = newComboGroups('choose', [dishOf(ALOO), dishOf(VEG)], new Set(), seeded(8))[0];
  const named = { ...base, en: 'Burger' };
  assert.deepEqual(groupsFromCombo([named], dishOf).problems, []);
  assert.deepEqual(groupsFromCombo([{ ...named, choices: [] }], dishOf).problems, ['combo-empty']);
  assert.deepEqual(groupsFromCombo([{ ...named, choices: [named.choices[0]] }], dishOf).problems, ['combo-few']);
  const one = newComboGroups('included', [dishOf(CHIPS)], new Set(), seeded(9))[0];
  for (const bad of ['0', '11', 'x', '', '1.5', '-1']) assert.deepEqual(groupsFromCombo([{ ...one, choices: [{ ...one.choices[0], qty: bad }] }], dishOf).problems, ['combo-count'], `count "${bad}"`);
  for (const good of ['1', '10', ' 4 ', '07']) assert.deepEqual(groupsFromCombo([{ ...one, choices: [{ ...one.choices[0], qty: good }] }], dishOf).problems, [], `count "${good}"`);
  const charged = { ...named, choices: [{ ...named.choices[0], amount: 'abc' }, named.choices[1]] };
  assert.deepEqual(groupsFromCombo([charged], dishOf).problems, ['delta']);
  assert.ok(validateOptions(groupsFromCombo([charged], dishOf).groups).includes('delta'));
  // No name for the group is the same sentence the typed groups use.
  const unnamed = groupsFromCombo([base], dishOf);
  assert.ok(comboProblems(unnamed, unnamed.groups, { id: COMBO }, MENU).includes('group-name'));
  // A dish that is not on the menu any more.
  const lost = groupsFromCombo([{ ...named, choices: [{ ...named.choices[0], itemId: U(88) }, named.choices[1]] }], dishOf);
  assert.ok(comboProblems(lost, lost.groups, { id: COMBO }, MENU).includes('combo-missing'));
  assert.ok(comboProblems(lost, lost.groups, { id: COMBO }, MENU).includes('link-missing'), 'the same check the database trigger makes');
});

test('the link rules of the database, said early: itself, another combo, a dish that other combos use', () => {
  const draft = (dishId) => ({ ...newComboGroups('included', [dishOf(dishId)], new Set(), seeded(1))[0] });
  const check = (self, dishId, menu = MENU) => {
    const built = groupsFromCombo([draft(dishId)], (id) => menu.find((d) => d.id === id));
    return comboProblems(built, built.groups, { id: self }, menu);
  };
  assert.deepEqual(check(COMBO, CHIPS), []);
  assert.deepEqual(check(CHIPS, CHIPS), ['link-self']);
  // Linking a combo (nesting).
  const comboAsDish = MENU.map((d) => (d.id === COMBO ? { ...d, options: [group('abcd1234', [link('abcd0001', CHIPS)])] } : d));
  assert.deepEqual(check(COKE, COMBO, comboAsDish), ['link-nested']);
  // A dish that other combos link to cannot become a combo.
  assert.deepEqual(check(CHIPS, COKE, comboAsDish), ['link-used']);
  assert.deepEqual(combosUsing(comboAsDish, CHIPS).map((d) => d.id), [COMBO]);
});

test('the limits that count the whole dish: eight groups and a shared id namespace', () => {
  const many = Array.from({ length: OPTION_LIMITS.groups + 1 }, (_, i) => group(`gr${String(i).padStart(6, '0')}`, [link(`ch${String(i).padStart(6, '0')}`, CHIPS)]));
  assert.deepEqual(wholeDishProblems(many), ['too-many-groups']);
  const clash = [group('size0001', [typed('half0001', 'Half')]), group('xtra0001', [link('half0001', CHIPS)])];
  assert.deepEqual(wholeDishProblems(clash), ['duplicate-id']);
  assert.deepEqual(wholeDishProblems([stored[0]]), []);
  // Typed and combo groups of one dish are checked together: this combo is fine alone, and not when the typed groups fill the dish.
  const built = groupsFromCombo(comboFromGroups(stored), dishOf);
  const typedGroups = Array.from({ length: 6 }, (_, i) => group(`tp${String(i).padStart(6, '0')}`, [typed(`tc${String(i).padStart(6, '0')}`, 'Extra')], 0, 1, 'multi'));
  assert.deepEqual(comboProblems(built, built.groups, { id: COMBO }, MENU), []);
  assert.ok(comboProblems(built, [...built.groups, ...typedGroups], { id: COMBO }, MENU).includes('too-many-groups'));
});

test('a group takes more dishes without repeating one, and never past 24 choices', () => {
  const choose = { ...newComboGroups('choose', [dishOf(ALOO), dishOf(VEG)], new Set(), seeded(1))[0], en: 'Burger' };
  const more = addDishes(choose, [dishOf(VEG), dishOf(COKE)], takenComboIds([choose]), seeded(2));
  assert.deepEqual(linkedIdsOf(more), [ALOO, VEG, COKE]);
  assert.equal(addDishes(choose, [dishOf(ALOO)], takenComboIds([choose])), choose, 'nothing new: the same group');
  assert.equal(new Set(takenComboIds([more])).size, 1 + more.choices.length);
  const filler = Array.from({ length: OPTION_LIMITS.choicesPerGroup - 1 }, (_, i) => ({ id: `d${String(i).padStart(7, '0')}`, name: { en: `Dish ${i}` }, options: [] }));
  const nearlyFull = newComboGroups('optional', filler, new Set(), seeded(3))[0];
  assert.equal(nearlyFull.choices.length, OPTION_LIMITS.choicesPerGroup - 1);
  assert.equal(roomIn(nearlyFull), 1);
  const full = addDishes(nearlyFull, [dishOf(CHIPS), dishOf(COKE)], takenComboIds([nearlyFull]), seeded(4));
  assert.equal(full.choices.length, OPTION_LIMITS.choicesPerGroup);
  assert.equal(roomIn(full), 0);
});

test('pre-selecting: one in a "choose one of" group, any number of optional dishes', () => {
  const choose = newComboGroups('choose', [dishOf(ALOO), dishOf(VEG)], new Set(), seeded(1))[0];
  const [a, b] = choose.choices.map((c) => c.id);
  const first = setComboDefault(choose, a, true);
  const second = setComboDefault(first, b, true);
  assert.deepEqual(second.choices.map((c) => c.isDefault), [false, true]);
  assert.deepEqual(setComboDefault(second, b, false).choices.map((c) => c.isDefault), [false, false]);
  const optional = newComboGroups('optional', [dishOf(COKE), dishOf(SPRITE)], new Set(), seeded(2))[0];
  const both = setComboDefault(setComboDefault(optional, optional.choices[0].id, true), optional.choices[1].id, true);
  assert.deepEqual(both.choices.map((c) => c.isDefault), [true, true]);
  // Saving keeps at most one default in a "choose one of" group, even if the draft held two.
  const two = { ...choose, en: 'Burger', choices: choose.choices.map((c) => ({ ...c, isDefault: true })) };
  assert.deepEqual(groupsFromCombo([two], dishOf).groups[0].choices.map((c) => c.isDefault === true), [true, false]);
});

test('optional dishes keep a limit and a minimum made elsewhere, and grow with the choices when there is none', () => {
  const capped = group('copt00001', [link('abcd0001', CHIPS), link('abcd0002', COKE), link('abcd0003', SPRITE)], 1, 2, 'multi', 'Add-ons');
  const draft = comboFromGroups([capped]);
  assert.deepEqual([draft[0].min, draft[0].max], [1, 2]);
  assert.deepEqual(groupsFromCombo(draft, dishOf).groups.map((g) => [g.kind, g.min, g.max]), [['multi', 1, 2]]);
  const free = comboFromGroups([group('copt00002', [link('abcd0001', CHIPS), link('abcd0002', COKE)], 0, 2, 'multi', 'Add-ons')]);
  assert.equal(free[0].max, null);
  const grown = addDishes(free[0], [dishOf(SPRITE)], takenComboIds(free), seeded(1));
  assert.deepEqual(groupsFromCombo([grown], dishOf).groups.map((g) => [g.min, g.max]), [[0, 3]], 'no limit means "as many as there are"');
});

test('the picker offers every dish but the one being edited and the combos', () => {
  const menu = MENU.map((d) => (d.id === COMBO ? { ...d, options: [group('abcd1234', [link('abcd0001', CHIPS)])] } : d));
  assert.deepEqual(pickableDishes(menu, COKE).map((d) => d.id), [CHIPS, ALOO, VEG, SPRITE]);
  assert.deepEqual(pickableDishes(menu, '').map((d) => d.id), [CHIPS, ALOO, VEG, COKE, SPRITE], 'a new dish is not on the menu yet');
  assert.equal(isCombo(menu[5]), true);
  assert.deepEqual(linkedItemIds(menu[5].options), [CHIPS]);
});

test('the dishes already included in the combo, and the cached name of a dish named in one language only', () => {
  const draft = comboFromGroups(stored);
  assert.deepEqual([...includedIds(draft)], [CHIPS]);
  assert.deepEqual(cacheName({ en: 'Chips', hi: 'चिप्स' }), { en: 'Chips', hi: 'चिप्स' });
  assert.deepEqual(cacheName({ en: '', hi: 'चिप्स' }), { en: 'चिप्स', hi: 'चिप्स' }, 'English must be there; the cache borrows the one name there is');
  assert.deepEqual(cacheName({ en: 'x'.repeat(70) }), { en: 'x'.repeat(60) });
});

test('the typed groups are untouched: a dish with sizes and a combo splits and joins without losing either', () => {
  const size = group('size0001', [typed('half0001', 'Half'), typed('full0001', 'Full', { delta: 50 })]);
  const all = [stored[0], size, stored[1]];
  const { typed: t, combo } = splitGroups(all);
  const typedBack = groupsFromDraft(draftFromGroups(t, 100));
  const comboBack = groupsFromCombo(comboFromGroups(combo), dishOf);
  assert.deepEqual(typedBack.problems, []);
  assert.deepEqual(comboBack.problems, []);
  assert.deepEqual(typedBack.groups, [size]);
  assert.equal(typedBack.price, 100);
  const joined = [...comboBack.groups, ...typedBack.groups];
  assert.deepEqual(validateOptions(joined), []);
  assert.deepEqual(comboProblems(comboBack, joined, { id: COMBO }, MENU), []);
});
