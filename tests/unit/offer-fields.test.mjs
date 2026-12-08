// src/lib/services/offer-fields.ts: the rule fields of an offer (kind, buy and get counts, what it counts, automatic or not), checked the way the database checks
// them (migration 20261210120000: offers_kind, offers_buy_get_qty, offers_scope), and the columns they are stored in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUY_GET_MAX, BUY_GET_MIN, SCOPE_ITEMS_MAX, checkedScope, offerRuleFields, offerRuleFieldsOfRow, ruleColumns } from '../../src/lib/services/offer-fields.ts';

const refused = (fn, code) => assert.throws(fn, (error) => error instanceof Error && error.message === code);

test('a percent offer stores no counts and counts the whole menu, whatever else it was given', () => {
  assert.deepEqual(offerRuleFields({ kind: 'percent' }), { kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false });
  assert.deepEqual(offerRuleFields({ kind: 'percent', buyQty: 2, getQty: 1, scope: { type: 'category', categoryId: 'c1' }, autoApply: true }), {
    kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: true,
  });
  assert.equal(offerRuleFields({}).kind, 'percent', 'an offer from a caller that knows nothing of kinds is a percent offer');
});

test('a buy X get Y offer needs both counts from 1 to 20', () => {
  assert.deepEqual(offerRuleFields({ kind: 'buy_get', buyQty: 1, getQty: 1 }), { kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'all' }, autoApply: false });
  assert.equal(offerRuleFields({ kind: 'buy_get', buyQty: BUY_GET_MAX, getQty: BUY_GET_MIN }).buyQty, 20);
  for (const bad of [0, 21, 1.5, -1, null, undefined, '2', Number.NaN]) {
    refused(() => offerRuleFields({ kind: 'buy_get', buyQty: bad, getQty: 1 }), 'offer-buy-get-invalid');
    refused(() => offerRuleFields({ kind: 'buy_get', buyQty: 1, getQty: bad }), 'offer-buy-get-invalid');
  }
});

test('an unknown kind is refused', () => {
  refused(() => offerRuleFields({ kind: 'bogo' }), 'offer-kind-invalid');
  refused(() => offerRuleFields({ kind: null }), 'offer-kind-invalid');
});

test('the scope: the whole menu, one category, or 1 to 50 distinct dishes', () => {
  assert.deepEqual(checkedScope(undefined), { type: 'all' });
  assert.deepEqual(checkedScope({ type: 'all' }), { type: 'all' });
  assert.deepEqual(checkedScope({ type: 'category', categoryId: 'cat-starters' }), { type: 'category', categoryId: 'cat-starters' });
  assert.deepEqual(checkedScope({ type: 'items', itemIds: ['a', 'b', 'a'] }), { type: 'items', itemIds: ['a', 'b'] }, 'a dish listed twice counts once');
  refused(() => checkedScope({ type: 'category', categoryId: '' }), 'offer-scope-invalid');
  refused(() => checkedScope({ type: 'category' }), 'offer-scope-invalid');
  refused(() => checkedScope({ type: 'items', itemIds: [] }), 'offer-scope-invalid');
  refused(() => checkedScope({ type: 'items', itemIds: [''] }), 'offer-scope-invalid');
  refused(() => checkedScope({ type: 'items' }), 'offer-scope-invalid');
  refused(() => checkedScope({ type: 'shelf' }), 'offer-scope-invalid');
  const many = Array.from({ length: SCOPE_ITEMS_MAX }, (_, i) => `d${i}`);
  assert.equal(checkedScope({ type: 'items', itemIds: many }).itemIds.length, 50);
  refused(() => checkedScope({ type: 'items', itemIds: [...many, 'one-more'] }), 'offer-scope-invalid');
});

test('a caller that leaves a rule field out keeps what the offer had; one that says it changes it', () => {
  const before = { kind: 'buy_get', buyQty: 2, getQty: 1, scope: { type: 'items', itemIds: ['hara-bhara-kebab'] }, autoApply: true };
  assert.deepEqual(offerRuleFields({}, before), before, 'an old caller (only percent fields) leaves the rule alone');
  assert.deepEqual(offerRuleFields({ autoApply: false }, before), { ...before, autoApply: false });
  assert.deepEqual(offerRuleFields({ buyQty: 3 }, before), { ...before, buyQty: 3 });
  assert.deepEqual(offerRuleFields({ kind: 'percent' }, before), { kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: true });
  // percent -> buy get with nothing said about counts is refused, not guessed.
  refused(() => offerRuleFields({ kind: 'buy_get' }, { kind: 'percent', autoApply: false }), 'offer-buy-get-invalid');
});

test('the database columns, and a row read back', () => {
  const fields = { kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'category', categoryId: 'c1' }, autoApply: true };
  assert.deepEqual(ruleColumns(fields), { kind: 'buy_get', buy_qty: 1, get_qty: 1, scope_kind: 'category', scope_category_id: 'c1', scope_item_ids: [], auto_apply: true });
  assert.deepEqual(ruleColumns({ ...fields, scope: { type: 'items', itemIds: ['a', 'b'] } }), {
    kind: 'buy_get', buy_qty: 1, get_qty: 1, scope_kind: 'items', scope_category_id: null, scope_item_ids: ['a', 'b'], auto_apply: true,
  });
  assert.deepEqual(ruleColumns({ kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false }), {
    kind: 'percent', buy_qty: null, get_qty: null, scope_kind: 'all', scope_category_id: null, scope_item_ids: [], auto_apply: false,
  });

  assert.deepEqual(offerRuleFieldsOfRow({ kind: 'buy_get', buy_qty: 2, get_qty: 1, scope_kind: 'items', scope_item_ids: ['x', 'y'], scope_category_id: null, auto_apply: true }), {
    kind: 'buy_get', buyQty: 2, getQty: 1, scope: { type: 'items', itemIds: ['x', 'y'] }, autoApply: true,
  });
  assert.deepEqual(offerRuleFieldsOfRow({ kind: 'buy_get', buy_qty: '1', get_qty: '1', scope_kind: 'category', scope_category_id: 'c9', scope_item_ids: [], auto_apply: false }).scope, { type: 'category', categoryId: 'c9' });
  // A row from before the columns existed, and a percent row, read as a percent offer for the whole menu.
  assert.deepEqual(offerRuleFieldsOfRow({}), { kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false });
  assert.deepEqual(offerRuleFieldsOfRow({ kind: 'percent', buy_qty: 3, scope_kind: 'category', scope_category_id: 'c1' }).scope, { type: 'all' });
  // What is saved is what is read: every shape survives the trip.
  for (const rule of [
    { kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false },
    { kind: 'buy_get', buyQty: 20, getQty: 20, scope: { type: 'all' }, autoApply: true },
    { kind: 'buy_get', buyQty: 1, getQty: 2, scope: { type: 'category', categoryId: 'abc' }, autoApply: false },
    { kind: 'buy_get', buyQty: 3, getQty: 1, scope: { type: 'items', itemIds: ['p', 'q', 'r'] }, autoApply: true },
  ]) {
    assert.deepEqual(offerRuleFieldsOfRow(ruleColumns(rule)), rule);
  }
});
