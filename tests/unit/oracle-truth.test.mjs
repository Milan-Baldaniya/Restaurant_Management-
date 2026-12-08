// The blind oracle (tests/oracle/offer-oracle.mjs, written from docs/menu/offer-rules-spec.md alone) against the hand-computed truth table
// (tests/oracle/truth-table.json). The two were produced independently; if a row fails, either the oracle or my arithmetic or the spec is wrong,
// and that is exactly what this test is for. The SQL and the TypeScript are compared with the same table in their own tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { priceOrder, resolveLine } from '../oracle/offer-oracle.mjs';

const table = JSON.parse(fs.readFileSync(new URL('../oracle/truth-table.json', import.meta.url), 'utf8'));
const offer = (name) => (name === null ? null : table.offers[name]);

test('every dish-option row of the truth table', () => {
  for (const row of table.lineCases) {
    assert.deepEqual(resolveLine(table.items[row.item], row.choices), row.expect, row.name);
  }
});

test('every offer and order row of the truth table', () => {
  for (const row of table.orderCases) {
    const lines = row.lines.map(([itemId, categoryId, unitPaise, qty]) => ({ itemId, categoryId, unitPaise, qty }));
    const got = priceOrder({ lines, taxBps: row.taxBps, typedOffer: offer(row.typed), autoOffers: row.auto.map(offer) });
    assert.deepEqual(got, row.expect, row.name);
  }
});

test('the oracle does not change its arguments', () => {
  const row = table.orderCases[0];
  const lines = row.lines.map(([itemId, categoryId, unitPaise, qty]) => ({ itemId, categoryId, unitPaise, qty }));
  const input = { lines, taxBps: row.taxBps, typedOffer: offer(row.typed), autoOffers: [] };
  const before = JSON.stringify(input);
  priceOrder(input);
  assert.equal(JSON.stringify(input), before);
});
