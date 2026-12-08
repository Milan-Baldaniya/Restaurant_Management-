// src/lib/menu/options.ts: the validator that mirrors the SQL one, the cart line key and the badge order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPTION_LIMITS, badgesToShow, deltaPaise, groupIsRequired, lineKey, newOptionId, validateOptions } from '../../src/lib/menu/options.ts';

const choice = (id, delta = 0, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const group = (id, over = {}) => ({ id, name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [choice(`${id}a`), choice(`${id}b`, 30)], ...over });

test('a normal size group and an extras group are valid', () => {
  const extras = group('xtra0001', { kind: 'multi', min: 0, max: 2, choices: [choice('butter01', 10), choice('cheese01', 20.5), choice('chutney1', 5)] });
  assert.deepEqual(validateOptions([group('size0001'), extras]), []);
});

test('required means min >= 1, nothing else', () => {
  assert.equal(groupIsRequired(group('size0001')), true);
  assert.equal(groupIsRequired(group('size0001', { min: 0 })), false);
});

test('the validator names what is wrong', () => {
  assert.ok(validateOptions([group('size0001', { kind: 'single', max: 2 })]).includes('min-max'));
  assert.ok(validateOptions([group('size0001', { kind: 'multi', min: 3, max: 2 })]).includes('min-max'));
  assert.ok(validateOptions([group('size0001', { kind: 'multi', min: 0, max: 5 })]).includes('min-max'), 'max above the number of choices');
  assert.ok(validateOptions([group('Size')]).includes('bad-id'));
  assert.ok(validateOptions([group('size0001'), group('size0001')]).includes('duplicate-id'));
  assert.ok(validateOptions([group('size0001', { choices: [] })]).includes('choices-count'));
  assert.ok(validateOptions([group('size0001', { name: { en: ' ' } })]).includes('group-name'));
  assert.ok(validateOptions([group('size0001', { choices: [choice('aaaa0001', -1), choice('aaaa0002')] })]).includes('delta'));
  assert.ok(validateOptions([group('size0001', { choices: [choice('aaaa0001', 10001), choice('aaaa0002')] })]).includes('delta'));
  assert.ok(validateOptions([group('size0001', { choices: [choice('aaaa0001', 1.005), choice('aaaa0002')] })]).includes('delta'), 'more than 2 decimals');
  assert.ok(validateOptions(Array.from({ length: OPTION_LIMITS.groups + 1 }, (_, i) => group(`grp0000${i}`))).includes('too-many-groups'));
  assert.ok(validateOptions([group('size0001', { choices: [choice('aaaa0001', 0, { available: 'yes' }), choice('aaaa0002')] })]).includes('available'));
});

test('a cart line is the dish id alone without choices, and a stable key with them', () => {
  assert.equal(lineKey('d1', []), 'd1');
  assert.equal(lineKey('d1', ['b', 'a']), 'd1:a.b');
  assert.equal(lineKey('d1', ['a', 'b']), lineKey('d1', ['b', 'a', 'a']));
});

test('badges: popular first, then by priority, at most two', () => {
  assert.deepEqual(badgesToShow(['new', 'best_seller', 'thali'], true), ['popular', 'best_seller']);
  assert.deepEqual(badgesToShow(['new', 'best_seller', 'thali'], false), ['best_seller', 'new']);
  assert.deepEqual(badgesToShow([], false), []);
  assert.deepEqual(badgesToShow(['combo'], false, 1), ['combo']);
});

test('deltas are exact paise, and fresh ids are valid and avoid the taken ones', () => {
  assert.equal(deltaPaise(20.5), 2050);
  assert.equal(deltaPaise(0.07), 7);
  const taken = new Set();
  for (let i = 0; i < 200; i += 1) {
    const id = newOptionId(taken);
    assert.match(id, /^[a-z0-9]{4,12}$/);
    assert.equal(taken.has(id), false);
    taken.add(id);
  }
});
