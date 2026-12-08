// src/lib/ordering/price-basket.ts (the TypeScript side of dish-option pricing) against the hand-computed truth table AND the blind oracle, on the table's
// rows and on thousands of random dishes and choice sets. The SQL side (app.resolve_options) is compared in tests/db/menu-options.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cartLineFor, defaultChoiceIds, fromPrice, resolveOptions } from '../../src/lib/ordering/price-basket.ts';
import { resolveLine as oracleResolve } from '../oracle/offer-oracle.mjs';

const table = JSON.parse(fs.readFileSync(new URL('../oracle/truth-table.json', import.meta.url), 'utf8'));

// The truth table and the oracle speak paise; the app speaks rupees (a number with at most 2 decimals).
const toItem = (item) => ({
  id: 'dish1', categoryId: 'cat1', name: { en: 'Dish' }, description: {}, price: item.pricePaise / 100, imageUrl: null, dietary: 'veg', isAvailable: item.isAvailable, isPopular: false, badges: [],
  options: item.options.map((group) => ({ id: group.id, name: { en: group.id }, kind: group.kind, min: group.min, max: group.max, choices: group.choices.map((c) => ({ id: c.id, name: { en: c.id }, delta: c.deltaPaise / 100, available: c.available })) })),
});
const asPaise = (resolved) => (resolved.ok ? { ok: true, unitPaise: Math.round(resolved.unit * 100), options: resolved.options.map((o) => ({ groupId: o.groupId, choiceId: o.choiceId, deltaPaise: Math.round(o.delta * 100) })) } : resolved);

test('every dish-option row of the truth table', () => {
  for (const row of table.lineCases) assert.deepEqual(asPaise(resolveOptions(toItem(table.items[row.item]), row.choices)), row.expect, row.name);
});

// A small seeded generator so a failure can be replayed.
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomItem(rand) {
  const groups = [];
  const used = new Set();
  const id = (prefix) => {
    for (;;) {
      const value = `${prefix}${Math.floor(rand() * 1e5).toString(36)}`.padEnd(5, 'x').slice(0, 10);
      if (!used.has(value)) return (used.add(value), value);
    }
  };
  const groupCount = Math.floor(rand() * 4);
  for (let g = 0; g < groupCount; g += 1) {
    const kind = rand() < 0.5 ? 'single' : 'multi';
    const choiceCount = 1 + Math.floor(rand() * 5);
    const choices = Array.from({ length: choiceCount }, () => ({ id: id('c'), deltaPaise: Math.floor(rand() * 5000), available: rand() < 0.85 }));
    const min = kind === 'single' ? Math.floor(rand() * 2) : Math.floor(rand() * Math.min(choiceCount, 3));
    const max = kind === 'single' ? 1 : Math.max(min, 1 + Math.floor(rand() * choiceCount));
    groups.push({ id: id('g'), kind, min, max: Math.min(max, kind === 'single' ? 1 : choiceCount), choices });
  }
  return { pricePaise: 100 + Math.floor(rand() * 90000), isAvailable: rand() < 0.95, options: groups };
}

test('5,000 random dishes and choice sets: the TypeScript equals the blind oracle', () => {
  const rand = prng(20261208);
  let ok = 0;
  for (let i = 0; i < 5000; i += 1) {
    const item = randomItem(rand);
    const all = item.options.flatMap((g) => g.choices.map((c) => c.id));
    const picked = all.filter(() => rand() < 0.35);
    if (rand() < 0.1) picked.push(picked[0] ?? 'nope-id');
    if (rand() < 0.05) picked.push('nope-id');
    const mine = asPaise(resolveOptions(toItem(item), picked));
    const theirs = oracleResolve(item, picked);
    assert.deepEqual(mine, theirs, `case ${i}: ${JSON.stringify({ item, picked })}`);
    if (theirs.ok) ok += 1;
  }
  assert.ok(ok > 500, `the generator must produce plenty of valid baskets (got ${ok})`);
});

test('cartLineFor: the line key, the snapshot and the unit price', () => {
  const item = toItem(table.items.ITEM_A);
  const line = cartLineFor(item, ['cheese1', 'large01'], 2);
  assert.equal(line.itemId, 'dish1:cheese1.large01');
  assert.equal(line.menuItemId, 'dish1');
  assert.equal(line.categoryId, 'cat1');
  assert.equal(line.price, 150);
  assert.equal(line.quantity, 2);
  assert.deepEqual(line.options.map((o) => o.choiceId), ['large01', 'cheese1'], 'snapshot in menu order');
  assert.equal(cartLineFor(item, [], 1), null, 'a required group is missing');
  assert.equal(cartLineFor(toItem(table.items.ITEM_PLAIN), [], 1).itemId, 'dish1', 'a dish without options keeps the dish id as its line key');
});

test('fromPrice and defaultChoiceIds', () => {
  const item = toItem(table.items.ITEM_A);
  assert.equal(fromPrice(item), 100);
  assert.equal(fromPrice(toItem(table.items.ITEM_B)), 53, 'two cheapest of the required multi group: 1 + 2 rupees');
  const withDefault = { ...item, options: item.options.map((g, i) => (i === 0 ? { ...g, choices: g.choices.map((c) => ({ ...c, isDefault: c.id === 'large01' || c.id === 'jumbo01' })) } : g)) };
  assert.deepEqual(defaultChoiceIds(withDefault), ['large01'], 'a sold-out default is skipped');
});
