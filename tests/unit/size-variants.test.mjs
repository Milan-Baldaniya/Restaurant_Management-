// src/lib/menu/size-variants.ts: the owner types absolute size prices ("Half 120, Full 220"); the database stores the cheapest as the dish
// price and the rest as deltas. The two directions must agree to the paisa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_DISH_PRICE, cheapest, deltasToSizes, parseMoney, sizesToDeltas } from '../../src/lib/menu/size-variants.ts';
import { deltaPaise } from '../../src/lib/menu/options.ts';
import { resolveOptions } from '../../src/lib/ordering/price-basket.ts';

const seeded = (seed) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('Half 120 and Full 220 store a dish price of 120 and deltas 0 and 100', () => {
  assert.deepEqual(sizesToDeltas([120, 220]), { price: 120, deltas: [0, 100] });
  assert.deepEqual(deltasToSizes(120, [0, 100]), [120, 220]);
});

test('the order of the sizes is kept, whichever is cheapest', () => {
  assert.deepEqual(sizesToDeltas([220, 120, 160]), { price: 120, deltas: [100, 0, 40] });
  assert.deepEqual(sizesToDeltas([99.99, 149.5]), { price: 99.99, deltas: [0, 49.51] });
  assert.deepEqual(sizesToDeltas([50]), { price: 50, deltas: [0] });
  assert.equal(cheapest([220, 120, 160]), 120);
  assert.equal(cheapest([]), null);
});

test('nothing to store, or a price that is not a positive number, gives null', () => {
  assert.equal(sizesToDeltas([]), null);
  assert.equal(sizesToDeltas([0, 100]), null);
  assert.equal(sizesToDeltas([-5, 100]), null);
  assert.equal(sizesToDeltas([Number.NaN, 100]), null);
  assert.equal(sizesToDeltas([Infinity]), null);
});

test('amounts are digits with up to 2 decimals', () => {
  assert.equal(parseMoney('249'), 249);
  assert.equal(parseMoney(' 249.5 '), 249.5);
  assert.equal(parseMoney('249.50'), 249.5);
  for (const bad of ['', 'abc', '12.345', '-5', '1,5', '1e3', '.5', '5.', '12345678']) assert.equal(parseMoney(bad), null, bad);
  assert.equal(MAX_DISH_PRICE, 999999.99);
});

test('prices to deltas and back is exact for 3,000 random sets of sizes', () => {
  const random = seeded(7);
  for (let i = 0; i < 3000; i += 1) {
    const count = 1 + Math.floor(random() * 5);
    const prices = Array.from({ length: count }, () => (1 + Math.floor(random() * 99_999_9)) / 100);
    const stored = sizesToDeltas(prices);
    assert.ok(stored, JSON.stringify(prices));
    assert.equal(stored.price, Math.min(...prices.map((p) => Math.round(p * 100))) / 100);
    for (const delta of stored.deltas) assert.ok(delta >= 0 && Math.abs(deltaPaise(delta) - delta * 100) < 1e-6, `a delta of whole paise: ${delta}`);
    assert.deepEqual(deltasToSizes(stored.price, stored.deltas), prices, JSON.stringify(prices));
  }
});

test('deltas to prices to deltas keeps what each size costs, even when no delta is 0', () => {
  const random = seeded(11);
  for (let i = 0; i < 2000; i += 1) {
    const price = (1 + Math.floor(random() * 50_000)) / 100;
    const deltas = Array.from({ length: 1 + Math.floor(random() * 4) }, () => Math.floor(random() * 30_000) / 100);
    const sizes = deltasToSizes(price, deltas);
    const back = sizesToDeltas(sizes);
    const before = deltas.map((delta) => Math.round(price * 100) + Math.round(delta * 100));
    const after = back.deltas.map((delta) => Math.round(back.price * 100) + Math.round(delta * 100));
    assert.deepEqual(after, before);
  }
});

test('a guest pays the typed price for each size (the stored dish resolves to the owner\'s numbers)', () => {
  const stored = sizesToDeltas([120, 220]);
  const item = {
    price: stored.price,
    isAvailable: true,
    options: [
      {
        id: 'size0001',
        name: { en: 'Size' },
        kind: 'single',
        min: 1,
        max: 1,
        choices: [
          { id: 'half0001', name: { en: 'Half' }, delta: stored.deltas[0], available: true },
          { id: 'full0001', name: { en: 'Full' }, delta: stored.deltas[1], available: true },
        ],
      },
    ],
  };
  assert.equal(resolveOptions(item, ['half0001']).unit, 120);
  assert.equal(resolveOptions(item, ['full0001']).unit, 220);
  assert.equal(resolveOptions(item, []).ok, false, 'sizes are required');
});
