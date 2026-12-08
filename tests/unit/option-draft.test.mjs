// src/lib/menu/option-draft.ts: the text boxes of the sizes and extras editor, and the stored groups they turn into (and back).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  amountProblem, applyPreset, choiceCount, draftFromGroups, groupsFromDraft, hasPreset, isBlankChoice, limitsOf, modeOfGroup, moved, newChoice, newGroup, ruleOf, setDefault,
  takenIds, thaliGroups,
} from '../../src/lib/menu/option-draft.ts';
import { OPTION_ID, OPTION_LIMITS, validateOptions } from '../../src/lib/menu/options.ts';
import { presetByKey } from '../../src/lib/menu/presets.ts';
import { resolveOptions } from '../../src/lib/ordering/price-basket.ts';

const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

const choice = (id, en, delta = 0, over = {}) => ({ id, name: { en }, delta, available: true, ...over });
const sizes = { id: 'size0001', name: { en: 'Size', hi: 'आकार' }, kind: 'single', min: 1, max: 1, choices: [choice('half0001', 'Half', 0, { name: { en: 'Half', hi: 'आधा', gu: 'અડધો' } }), choice('full0001', 'Full', 100, { isDefault: true })] };
const extras = { id: 'xtra0001', name: { en: 'Extras' }, kind: 'multi', min: 0, max: 2, choices: [choice('butter01', 'Extra butter', 10), choice('cheese01', 'Extra cheese', 20.5), choice('chutney1', 'Extra chutney', 5)] };
const bread = { id: 'pick0001', name: { en: 'Choose your bread' }, kind: 'single', min: 1, max: 1, choices: [choice('roti0001', 'Roti'), choice('naan0001', 'Naan', 20)] };

const typed = (group, edit) => ({ ...group, ...edit });

test('which card a stored group is shown as: its id prefix, else its kind, never its prices', () => {
  assert.equal(modeOfGroup(sizes, false), 'size');
  assert.equal(modeOfGroup(sizes, true), 'choose', 'a dish has one size group');
  assert.equal(modeOfGroup({ ...sizes, min: 0 }, false), 'choose', 'sizes are required');
  assert.equal(modeOfGroup(extras, false), 'extra');
  assert.equal(modeOfGroup(bread, false), 'choose');
  // A group from elsewhere: the demo menu's sizes follow the convention, its bread and rice groups do not and are not mistaken for sizes.
  assert.equal(modeOfGroup({ ...sizes, id: 'sizebiry' }, false), 'size');
  assert.equal(modeOfGroup({ ...bread, id: 'breadpbm', choices: [choice('rotipbm0', 'Plain roti'), choice('naanbpbm', 'Butter naan', 20), choice('naangpbm', 'Garlic naan', 30)] }, false), 'choose');
  assert.equal(modeOfGroup({ ...sizes, id: 'abcd1234' }, false), 'choose');
  assert.equal(modeOfGroup({ ...extras, id: 'extrnaan' }, false), 'extra');
  assert.equal(modeOfGroup({ ...sizes, id: 'abcd1234', kind: 'multi', max: 2 }, false), 'extra');
});

test('stored groups survive a round trip through the draft', () => {
  const groups = [sizes, extras, bread];
  const draft = draftFromGroups(groups, 120);
  assert.deepEqual(draft.map((group) => group.mode), ['size', 'extra', 'choose']);
  assert.deepEqual(draft[0].choices.map((c) => c.amount), ['120', '220'], 'the owner sees absolute prices for sizes');
  assert.deepEqual(draft[1].choices.map((c) => c.amount), ['10', '20.5', '5']);
  assert.equal(draft[1].limit, '2');
  assert.deepEqual(draft[2].choices.map((c) => c.amount), ['', '20'], 'a free choice shows an empty amount');
  const back = groupsFromDraft(draft);
  assert.deepEqual(back.problems, []);
  assert.equal(back.price, 120);
  assert.deepEqual(back.groups, groups);
});

test('typing the sizes sets the dish price to the cheapest and derives the deltas', () => {
  const group = newGroup('size', new Set(), { random: seeded(1) });
  const draft = [typed(group, { choices: [{ ...group.choices[0], en: 'Full', amount: '220' }, { ...group.choices[1], en: 'Half', amount: '120' }] })];
  const built = groupsFromDraft(draft);
  assert.deepEqual(built.problems, []);
  assert.equal(built.price, 120);
  assert.deepEqual(built.groups[0].choices.map((c) => [c.name.en, c.delta]), [['Full', 100], ['Half', 0]]);
  const item = { price: built.price, isAvailable: true, options: built.groups };
  assert.equal(resolveOptions(item, [built.groups[0].choices[0].id]).unit, 220);
  assert.equal(resolveOptions(item, [built.groups[0].choices[1].id]).unit, 120);
});

test('what is wrong is named in short codes', () => {
  const size = newGroup('size', new Set(), { random: seeded(2) });
  const named = (g, names, amounts) => typed(g, { en: g.en || 'Title', choices: g.choices.map((c, i) => ({ ...c, en: names[i] ?? '', amount: amounts[i] ?? '' })) });

  assert.ok(groupsFromDraft([named(size, ['Half', 'Full'], ['120', ''])]).problems.includes('size-price'), 'a size with no price');
  assert.ok(groupsFromDraft([named(size, ['Half', 'Full'], ['120', 'abc'])]).problems.includes('size-price'));
  assert.ok(groupsFromDraft([named(size, ['Half', 'Full'], ['0', '100'])]).problems.includes('size-price'), 'a size must cost something');
  assert.equal(groupsFromDraft([named(size, ['Half', 'Full'], ['120', '220'])]).problems.length, 0);
  assert.equal(groupsFromDraft([named(size, ['Half', 'Full'], ['120', 'abc'])]).price, null);

  const extra = newGroup('extra', new Set(), { random: seeded(3) });
  assert.ok(groupsFromDraft([named(extra, ['Cheese'], ['abc'])]).problems.includes('delta'));
  assert.ok(groupsFromDraft([named(extra, ['Cheese'], ['10001'])]).problems.includes('delta'));
  assert.ok(groupsFromDraft([named(extra, ['Cheese'], ['1.234'])]).problems.includes('delta'));
  assert.deepEqual(groupsFromDraft([named(extra, ['Cheese'], [''])]).problems, [], 'an empty amount is free');
  assert.ok(groupsFromDraft([named(extra, [''], ['5'])]).problems.includes('choice-name'), 'a choice with an amount but no name');
  assert.ok(groupsFromDraft([typed(named(extra, ['Cheese'], ['5']), { en: ' ' })]).problems.includes('group-name'));
  assert.ok(groupsFromDraft([typed(named(extra, ['Cheese'], ['5']), { limit: 'x' })]).problems.includes('limit'));
  assert.ok(groupsFromDraft([typed(named(extra, ['Cheese'], ['5']), { limit: '0' })]).problems.includes('limit'));
  assert.ok(groupsFromDraft([typed(named(extra, [], []), { en: 'Extras' })]).problems.includes('choices-count'), 'a group with no choices');

  const many = Array.from({ length: OPTION_LIMITS.groups + 1 }, (_, i) => named(newGroup('extra', new Set(), { random: seeded(10 + i) }), ['Cheese'], ['5']));
  assert.ok(groupsFromDraft(many).problems.includes('too-many-groups'));
});

test('a row nobody typed in is left out, so a spare row never stops a save', () => {
  const group = newGroup('extra', new Set(), { random: seeded(4), rows: 3 });
  const draft = [typed(group, { en: 'Extras', choices: group.choices.map((c, i) => (i === 1 ? { ...c, en: 'Cheese', amount: '20' } : c)) })];
  assert.ok(isBlankChoice(draft[0].choices[0]));
  const built = groupsFromDraft(draft);
  assert.deepEqual(built.problems, []);
  assert.deepEqual(built.groups[0].choices.map((c) => c.name.en), ['Cheese']);
  assert.equal(built.groups[0].max, 1, 'the most is the number of real choices');
});

test('extras: the fewest and most a guest may pick follow the draft, and are always valid', () => {
  const group = newGroup('extra', new Set(), { random: seeded(5), rows: 3 });
  const full = (edit) => typed(group, { en: 'Extras', choices: group.choices.map((c, i) => ({ ...c, en: `Choice ${i}` })), ...edit });
  assert.deepEqual(limitsOf(full({})), { kind: 'multi', min: 0, max: 3, limitInvalid: false });
  assert.deepEqual(limitsOf(full({ limit: '2' })), { kind: 'multi', min: 0, max: 2, limitInvalid: false });
  assert.deepEqual(limitsOf(full({ limit: '9' })), { kind: 'multi', min: 0, max: 3, limitInvalid: false }, 'more than there are is "any"');
  assert.deepEqual(limitsOf(full({ min: 2, limit: '1' })), { kind: 'multi', min: 2, max: 2, limitInvalid: false }, 'the most is never below the fewest');
  assert.equal(limitsOf(full({ limit: 'two' })).limitInvalid, true);
  for (const edit of [{}, { limit: '2' }, { min: 1 }, { min: 3 }, { limit: '1', min: 1 }]) assert.deepEqual(validateOptions(groupsFromDraft([full(edit)]).groups), [], JSON.stringify(edit));
});

test('on screen a group with no real choice yet can still be "required"; saving never counts one that is not there', () => {
  const empty = typed(newGroup('extra', new Set(), { random: seeded(21), rows: 2 }), { en: 'Extras', min: 1 });
  assert.equal(limitsOf(empty, 1).min, 1, 'the switch stays on');
  assert.deepEqual(ruleOf(limitsOf(empty, 1), 1), { kind: 'atLeast', min: 1 });
  assert.equal(limitsOf(empty).min, 0, 'nothing to require when saved');
  const built = groupsFromDraft([empty]);
  assert.ok(built.problems.includes('choices-count'));
  assert.ok(!built.problems.includes('min-max'), 'one sentence about the missing choices is enough');
});

test('a single group pre-selects at most one choice', () => {
  const group = typed(newGroup('choose', new Set(), { random: seeded(6), rows: 2 }), { en: 'Bread' });
  const filled = typed(group, { choices: group.choices.map((c, i) => ({ ...c, en: `Bread ${i}`, isDefault: true })) });
  const built = groupsFromDraft([filled]).groups[0];
  assert.equal(built.choices.filter((c) => c.isDefault).length, 1);
  const flipped = setDefault(group, group.choices[1].id, true);
  assert.deepEqual(flipped.choices.map((c) => c.isDefault), [false, true]);
  assert.deepEqual(setDefault(flipped, group.choices[0].id, true).choices.map((c) => c.isDefault), [true, false], 'choosing one clears the other');
  const multi = newGroup('extra', new Set(), { random: seeded(7), rows: 2 });
  const both = setDefault(setDefault(multi, multi.choices[0].id, true), multi.choices[1].id, true);
  assert.deepEqual(both.choices.map((c) => c.isDefault), [true, true], 'extras may pre-select several');
});

test('new groups: valid ids with the right prefix that cannot clash, and the right starting rows', () => {
  const taken = new Set(['size0001', 'aaaaaaaa']);
  const random = seeded(8);
  const made = ['size', 'extra', 'choose'].map((mode) => newGroup(mode, taken, { random }));
  assert.deepEqual(made.map((g) => g.id.slice(0, 4)), ['size', 'xtra', 'pick']);
  assert.deepEqual(made.map((g) => g.choices.length), [2, 1, 1]);
  assert.deepEqual(made.map((g) => g.min), [1, 0, 1], 'sizes and "choose one" are required, extras are optional');
  const ids = [...made.flatMap((g) => [g.id, ...g.choices.map((c) => c.id)])];
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, OPTION_ID);
  assert.ok(!ids.some((id) => taken.has(id)));
  assert.deepEqual(made.map((g) => g.mode), ['size', 'extra', 'choose']);
  assert.deepEqual(made.map((g) => modeOfGroup(groupsFromDraft([{ ...g, en: 'x', choices: g.choices.map((c) => ({ ...c, en: 'a', amount: g.mode === 'size' ? '10' : '' })) }]).groups[0], false)), ['size', 'extra', 'choose']);
  assert.equal(newGroup('size', new Set(), { firstAmount: '120' }).choices[0].amount, '120');
  assert.equal(newChoice(new Set(['abc'])).id.length, 8);
});

test('the thali template: two required "choose one" groups to rename, with their names in three languages', () => {
  const taken = new Set(['xtra0001']);
  const groups = thaliGroups(taken, seeded(9));
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map((g) => g.en), ['Choose sabzi', 'Choose dal/kadhi']);
  assert.ok(groups.every((g) => g.hi && g.gu && g.mode === 'choose' && g.min === 1));
  assert.equal(new Set([...takenIds(groups), 'xtra0001']).size, groups.length + groups.reduce((n, g) => n + g.choices.length, 0) + 1, 'no id is used twice');
  // Empty rows are left out, so the template alone has nothing to store: the owner fills in the choices.
  assert.ok(groupsFromDraft(groups).problems.includes('choices-count'));
  const filled = groups.map((g) => ({ ...g, choices: g.choices.map((c, i) => ({ ...c, en: `${g.en} ${i}` })) }));
  const built = groupsFromDraft(filled);
  assert.deepEqual(built.problems, []);
  assert.deepEqual(built.groups.map((g) => [g.kind, g.min, g.max]), [['single', 1, 1], ['single', 1, 1]]);
  // A guest must choose one of each.
  const item = { price: 200, isAvailable: true, options: built.groups };
  assert.equal(resolveOptions(item, []).ok, false);
  assert.equal(resolveOptions(item, [built.groups[0].choices[0].id, built.groups[1].choices[1].id]).unit, 200);
});

test('a preset fills the first empty row with all three languages, then adds rows, up to the limit', () => {
  const group = newGroup('size', new Set(), { random: seeded(12) });
  const half = presetByKey('half');
  const full = presetByKey('full');
  const a = applyPreset(group, half, takenIds([group]), seeded(13));
  assert.equal(a.choices.length, 2);
  assert.deepEqual([a.choices[0].en, a.choices[0].hi, a.choices[0].gu], ['Half', 'आधा', 'અડધો']);
  assert.equal(a.choices[0].id, group.choices[0].id, 'the row keeps its id');
  assert.equal(hasPreset(a, half), true);
  assert.equal(hasPreset(a, full), false);
  const b = applyPreset(a, full, takenIds([a]), seeded(14));
  assert.equal(b.choices[1].en, 'Full');
  const c = applyPreset(b, presetByKey('large'), takenIds([b]), seeded(15));
  assert.equal(c.choices.length, 3, 'no empty row left, so a row is added');
  assert.equal(new Set(takenIds([c])).size, 1 + c.choices.length);

  let full24 = a;
  for (let i = 0; i < OPTION_LIMITS.choicesPerGroup + 5; i += 1) full24 = applyPreset(full24, { ...half, name: { ...half.name, en: `Half ${i}` } }, takenIds([full24]), seeded(20 + i));
  assert.equal(full24.choices.length, OPTION_LIMITS.choicesPerGroup, 'never past the limit');
});

test('how the rule reads: choose 1, up to 3, 2 to 3', () => {
  const rule = (kind, min, max, count) => ruleOf({ kind, min, max }, count);
  assert.deepEqual(rule('single', 1, 1, 3), { kind: 'one' });
  assert.deepEqual(rule('single', 0, 1, 3), { kind: 'optionalOne' });
  assert.deepEqual(rule('multi', 0, 4, 4), { kind: 'any' });
  assert.deepEqual(rule('multi', 0, 2, 4), { kind: 'upTo', max: 2 });
  assert.deepEqual(rule('multi', 1, 4, 4), { kind: 'atLeast', min: 1 });
  assert.deepEqual(rule('multi', 2, 2, 4), { kind: 'exactly', min: 2 });
  assert.deepEqual(rule('multi', 2, 3, 4), { kind: 'between', min: 2, max: 3 });
});

test('amount problems per kind of card, the number of options, and moving things about', () => {
  assert.equal(amountProblem('size', '120'), null);
  assert.equal(amountProblem('size', ''), 'size-price');
  assert.equal(amountProblem('size', '0'), 'size-price');
  assert.equal(amountProblem('extra', ''), null);
  assert.equal(amountProblem('extra', '12.5'), null);
  assert.equal(amountProblem('extra', '10000'), null);
  assert.equal(amountProblem('choose', '10001'), 'amount');
  assert.equal(amountProblem('choose', 'abc'), 'amount');
  assert.equal(choiceCount([sizes, extras, bread]), 7);
  assert.equal(choiceCount([]), 0);
  assert.deepEqual(moved([1, 2, 3], 1, -1), [2, 1, 3]);
  assert.deepEqual(moved([1, 2, 3], 1, 1), [1, 3, 2]);
  assert.deepEqual(moved([1, 2, 3], 0, -1), [1, 2, 3]);
  assert.deepEqual(moved([1, 2, 3], 2, 1), [1, 2, 3]);
});

test('random drafts built from valid text always give valid groups, and the stored groups read back as the same draft', () => {
  const random = seeded(99);
  for (let i = 0; i < 300; i += 1) {
    let drafts = [];
    const price = (1 + Math.floor(random() * 90_000)) / 100;
    if (random() < 0.7) {
      const size = newGroup('size', takenIds(drafts), { random });
      drafts.push({ ...size, en: 'Size', choices: size.choices.map((c, k) => ({ ...c, en: `S${k}`, amount: String((price + k * Math.floor(random() * 90)).toFixed(2)).replace(/\.00$/, '') })) });
    }
    for (const mode of ['extra', 'choose']) {
      if (random() < 0.6) {
        const g = newGroup(mode, takenIds(drafts), { random, rows: 1 + Math.floor(random() * 4) });
        drafts.push({ ...g, en: mode, choices: g.choices.map((c, k) => ({ ...c, en: `${mode}${k}`, amount: random() < 0.5 ? '' : String(Math.floor(random() * 5000) / 100), available: random() < 0.8, isDefault: random() < 0.3 })) });
      }
    }
    if (drafts.length === 0) continue;
    const first = groupsFromDraft(drafts);
    assert.deepEqual(first.problems, [], JSON.stringify(drafts));
    const dishPrice = first.price ?? price;
    const second = groupsFromDraft(draftFromGroups(first.groups, dishPrice));
    assert.deepEqual(second.problems, []);
    assert.deepEqual(second.groups, first.groups);
    assert.equal(second.price, first.price);
  }
});
