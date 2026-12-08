// The activity log for offers (src/components/admin/orders/activity-sentences.ts): a change to the new offer columns (kind, buy_qty, get_qty, scope_kind,
// scope_category_id, scope_item_ids, auto_apply) reads as a plain sentence in the person's language, never as a raw JSON diff. Real English, Hindi and Gujarati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';
import { sayIn } from './helpers/admin-messages.mjs';

registerAtAlias();
const { describeEntry } = await import('../../src/components/admin/orders/activity-sentences.ts');

const baseIn = (lang) => ({ t: sayIn(lang), currency: (n) => `₹${n}`, date: (iso) => iso, list: (items) => items.join(lang === 'en' ? ' and ' : ' और ') });
const entry = (changes, over = {}) => ({ id: '1', at: '2026-12-10T10:00:00.000Z', actor: null, action: 'update', entity: 'offers', entityId: null, changes: { _label: 'KEBAB1GET1', ...changes }, ...over });
const say = (changes, lang = 'en') => describeEntry(entry(changes), baseIn(lang), 'Asha');

test('switching an offer to apply automatically, or not, is one sentence', () => {
  assert.equal(say({ auto_apply: { from: false, to: true } }).text, 'Asha made the offer KEBAB1GET1 apply automatically');
  assert.equal(say({ auto_apply: { from: true, to: false } }).text, 'Asha stopped the offer KEBAB1GET1 applying automatically');
  assert.match(say({ auto_apply: { from: false, to: true } }, 'hi').text, /^Asha ने ऑफ़र KEBAB1GET1 को अपने-आप/);
  assert.match(say({ auto_apply: { from: false, to: true } }, 'gu').text, /^Asha એ ઑફર KEBAB1GET1 ને આપમેળે/);
});

test('turning an offer into a buy X get Y one (with its counts and what it counts) is one sentence about the kind, not a list of columns', () => {
  const toBuyGet = say({ kind: { from: 'percent', to: 'buy_get' }, buy_qty: { from: null, to: 1 }, get_qty: { from: null, to: 1 }, scope_kind: { from: 'all', to: 'items' }, scope_item_ids: { from: [], to: ['a', 'b'] }, percent_off: { from: 10, to: 100 } });
  assert.equal(toBuyGet.text, 'Asha changed the offer KEBAB1GET1 to a buy X get Y offer');
  const toPercent = say({ kind: { from: 'buy_get', to: 'percent' }, buy_qty: { from: 1, to: null }, get_qty: { from: 1, to: null }, scope_kind: { from: 'category', to: 'all' }, scope_category_id: { from: 'c1', to: null } });
  assert.equal(toPercent.text, 'Asha changed the offer KEBAB1GET1 to a percentage offer');
  // The details (for the curious) still hold the raw before and after.
  assert.equal(toBuyGet.details.mode, 'diff');
  assert.ok(toBuyGet.details.rows.length >= 5);
});

test('a change to how many to buy or get, or to what the offer counts, is one sentence each', () => {
  assert.equal(say({ buy_qty: { from: 1, to: 2 } }).text, 'Asha changed how many to buy and get on the offer KEBAB1GET1');
  assert.equal(say({ buy_qty: { from: 1, to: 2 }, get_qty: { from: 1, to: 2 } }).text, 'Asha changed how many to buy and get on the offer KEBAB1GET1');
  assert.equal(say({ scope_kind: { from: 'all', to: 'category' }, scope_category_id: { from: null, to: 'c1' } }).text, 'Asha changed which dishes the offer KEBAB1GET1 counts');
  assert.equal(say({ scope_item_ids: { from: ['a'], to: ['a', 'b'] } }).text, 'Asha changed which dishes the offer KEBAB1GET1 counts');
  for (const lang of ['hi', 'gu']) {
    assert.doesNotMatch(say({ buy_qty: { from: 1, to: 2 } }, lang).text, /\{|buy_qty/);
    assert.doesNotMatch(say({ scope_item_ids: { from: ['a'], to: ['a', 'b'] } }, lang).text, /\{|scope_item_ids/);
  }
});

test('several things at once name them in words, once each, never as raw column names', () => {
  const sentence = say({ auto_apply: { from: false, to: true }, scope_kind: { from: 'all', to: 'category' }, scope_category_id: { from: null, to: 'c1' }, title: { from: 'a', to: 'b' } });
  assert.equal(sentence.text, 'Asha changed the automatic apply and dishes it counts and title of the offer KEBAB1GET1');
  assert.doesNotMatch(sentence.text, /scope_|auto_apply|_id/);
  // An offer's discount for a buy X get Y offer is the same column as always.
  assert.equal(say({ percent_off: { from: 100, to: 50 } }).text, 'Asha changed the discount of KEBAB1GET1 from 100% to 50%');
});

test('an offer that is added or removed, and an entry in a shape nobody planned for, still read as sentences', () => {
  assert.equal(describeEntry(entry({ kind: 'buy_get', code: 'KEBAB1GET1' }, { action: 'insert' }), baseIn('en'), 'Asha').text, 'Asha added the offer KEBAB1GET1');
  assert.equal(describeEntry(entry({}, { action: 'delete' }), baseIn('en'), 'Asha').text, 'Asha removed the offer KEBAB1GET1');
  const odd = say({ kind: { from: undefined, to: { nested: true } }, scope_item_ids: 'not a diff' });
  assert.ok(odd.text.length > 0 && !odd.text.includes('{'));
});
