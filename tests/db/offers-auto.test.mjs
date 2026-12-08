// Offers that apply automatically, buy-X-get-Y and percent, checked against the REAL database (the isolated e2e-orders restaurant: no other DB test uses it, but tests/e2e/live-orders.spec.ts orders there with the seeded SAVE10, which this file puts back; tests/db/menu-options.test.mjs has e2e-menu, so the two files can run side by side).
//   node --experimental-strip-types --no-warnings --test tests/db/offers-auto.test.mjs
// What it proves, with three independent derivations that must agree: (1) every row of the hand-computed truth table (tests/oracle/truth-table.json),
// run through the REAL place_order; (2) 1,800 random baskets with options, several automatic offers and a typed code, each compared with the BLIND ORACLE
// (tests/oracle/offer-oracle.mjs, written from docs/menu/offer-rules-spec.md alone); (3) behaviours only a database shows: a limited automatic offer is
// redeemed exactly as often as its limit under ten simultaneous orders, and the others fall back to the next best offer; the offers module off stops
// automatic offers too; guest_offers returns what the app needs to work out the same winner.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { priceOrder, resolveLine } from '../oracle/offer-oracle.mjs';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_ORDERS_ID: TENANT } = env;
const ready = Boolean(URL_ && ANON && SERVICE && TENANT);
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, clientOptions) : null;
const admin = ready ? createClient(URL_, SERVICE, clientOptions) : null;

const truth = JSON.parse(fs.readFileSync(new URL('../oracle/truth-table.json', import.meta.url), 'utf8'));
const stamp = Date.now().toString(36);
let counter = 0;
const GUEST_PREFIX = `oa-guest-${stamp}-`;

const place = async (lines, promo = null) => {
  counter += 1;
  const args = {
    p_restaurant: TENANT, p_table: null, p_lines: lines, p_instructions: '', p_promo: promo, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null,
    p_idempotency: `oa-${stamp}-${counter}`.padEnd(16, 'x'), p_guest_key: `${GUEST_PREFIX}${counter}`.padEnd(32, 'x'),
  };
  // A dropped connection under load is retried with the SAME idempotency key, which is exactly what that key is for (a retry never makes a second order).
  for (let attempt = 1; ; attempt += 1) {
    const { data, error } = await anon.rpc('place_order', args);
    if (error && attempt < 4 && /fetch failed|ECONNRESET|socket|statement timeout/i.test(`${error.message} ${error.details}`)) continue;
    assert.equal(error, null, error?.message);
    return data;
  }
};

// ---- fixtures -------------------------------------------------------------------------------------------------------------------------------------------
const rowOfOffer = (o, categoryOf, itemsOf, auto) => ({
  restaurant_id: TENANT, code: o.code, title: `OA ${o.code}`, description: '', kind: o.kind, percent_off: o.percentOffBps / 100,
  min_subtotal: o.minSubtotalPaise / 100, max_discount: o.maxDiscountPaise === null ? null : o.maxDiscountPaise / 100, is_active: true, auto_apply: auto,
  buy_qty: o.kind === 'buy_get' ? o.buyQty : null, get_qty: o.kind === 'buy_get' ? o.getQty : null,
  scope_kind: o.kind === 'buy_get' ? o.scope.type : 'all', scope_category_id: o.kind === 'buy_get' && o.scope.type === 'category' ? categoryOf(o.scope.categoryId) : null,
  scope_item_ids: o.kind === 'buy_get' && o.scope.type === 'items' ? o.scope.itemIds.flatMap(itemsOf) : [],
  max_redemptions: o.redemptionsLeft === null ? null : 1, redeemed_count: o.redemptionsLeft === null ? 0 : 1 - o.redemptionsLeft, created_at: o.createdAt,
});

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

describe('automatic offers in the database', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup)' }, () => {
  let catA;
  let catB;
  let originalTax;
  let savedOffers = [];
  const dishes = [];

  const setTax = async (bps) => assert.equal((await admin.from('restaurants').update({ tax_rate_bps: bps }).eq('id', TENANT)).error, null);
  const clearOffers = async () => assert.equal((await admin.from('offers').delete().eq('restaurant_id', TENANT)).error, null);
  const addDish = async (row) => {
    const { data, error } = await admin.from('menu_items').insert({ restaurant_id: TENANT, translations: {}, ...row }).select('id').single();
    assert.equal(error, null, error?.message);
    dishes.push(data.id);
    return data.id;
  };

  before(async () => {
    const cats = (await admin.from('categories').select('id').eq('restaurant_id', TENANT).order('sort_order').limit(2)).data;
    [catA, catB] = [cats[0].id, cats[1].id];
    originalTax = (await admin.from('restaurants').select('tax_rate_bps').eq('id', TENANT).single()).data.tax_rate_bps;
    // The tenant's own offers (the seeded SAVE10, which tests/e2e/live-orders.spec.ts orders with) are put back when this file is done.
    savedOffers = (await admin.from('offers').select('*').eq('restaurant_id', TENANT)).data ?? [];
    await clearOffers();
  });

  after(async () => {
    await clearOffers();
    if (savedOffers.length) assert.equal((await admin.from('offers').insert(savedOffers)).error, null, 'the tenant offers are put back');
    await setTax(originalTax);
    await admin.from('restaurant_modules').update({ is_enabled: true }).eq('restaurant_id', TENANT).eq('module_key', 'offers');
    if (dishes.length) await admin.from('menu_items').delete().in('id', dishes);
    await admin.from('orders').delete().eq('restaurant_id', TENANT).like('guest_key', `${GUEST_PREFIX}%`);
  });

  describe('the hand-computed truth table, through the real place_order', () => {
    test('all rows', async () => {
      for (const row of truth.orderCases) {
        await clearOffers();
        await setTax(row.taxBps);
        const idsByItem = new Map(); // truth item id -> dish ids
        const dishFor = new Map(); // `${item}@${unit}` -> dish id
        for (const [item, cat, unit] of row.lines) {
          const key = `${item}@${unit}`;
          if (!dishFor.has(key)) {
            const id = await addDish({ category_id: cat === 'cA' ? catA : catB, name: `OA ${stamp} ${dishes.length}`, price: unit / 100, options: [] });
            dishFor.set(key, id);
            idsByItem.set(item, [...(idsByItem.get(item) ?? []), id]);
          }
        }
        const categoryOf = (c) => (c === 'cA' ? catA : catB);
        const itemsOf = (i) => idsByItem.get(i) ?? [];
        const names = [...new Set([row.typed, ...row.auto].filter(Boolean))];
        for (const name of names) assert.equal((await admin.from('offers').insert(rowOfOffer(truth.offers[name], categoryOf, itemsOf, row.auto.includes(name) && name !== row.typed))).error, null, `${row.name}: offer ${name}`);
        const lines = row.lines.map(([item, , unit, qty]) => ({ itemId: dishFor.get(`${item}@${unit}`), quantity: qty }));
        const got = await place(lines, row.typed ? truth.offers[row.typed].code : null);
        if (!row.expect.ok) {
          assert.deepEqual([got.ok, got.reason], [false, 'rejected'], row.name);
          continue;
        }
        assert.equal(got.ok, true, `${row.name}: ${JSON.stringify(got)}`);
        const t = got.order.totals;
        assert.deepEqual(
          { subtotalPaise: Math.round(t.subtotal * 100), discountPaise: Math.round(t.discount * 100), taxPaise: Math.round(t.tax * 100), totalPaise: Math.round(t.total * 100), offerId: got.order.offer ? Object.keys(truth.offers).find((k) => truth.offers[k].code === got.order.offer.code) : null },
          { subtotalPaise: row.expect.subtotalPaise, discountPaise: row.expect.discountPaise, taxPaise: row.expect.taxPaise, totalPaise: row.expect.totalPaise, offerId: row.expect.offerId },
          row.name,
        );
      }
    });
  });

  describe('1,800 random baskets against the blind oracle', () => {
    test('options, several automatic offers and a typed code', async () => {
      await clearOffers();
      const rand = prng(20261210);
      const pool = [];
      const prices = [4500, 8000, 12000, 15000, 22000, 9900, 35000, 5000, 18000, 2500, 60000, 3000];
      const size = (n) => ({ id: `size${n}0001`.slice(0, 10), name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: `reg${n}0001`.slice(0, 10), name: { en: 'Regular' }, delta: 0, available: true }, { id: `lrg${n}0001`.slice(0, 10), name: { en: 'Large' }, delta: 30, available: true }, { id: `jum${n}0001`.slice(0, 10), name: { en: 'Jumbo' }, delta: 60, available: false }] });
      const extras = (n) => ({ id: `xtra${n}0001`.slice(0, 10), name: { en: 'Extras' }, kind: 'multi', min: 0, max: 2, choices: [{ id: `but${n}0001`.slice(0, 10), name: { en: 'Butter' }, delta: 10, available: true }, { id: `chz${n}0001`.slice(0, 10), name: { en: 'Cheese' }, delta: 20.5, available: true }, { id: `chu${n}0001`.slice(0, 10), name: { en: 'Chutney' }, delta: 5, available: true }] });
      for (let i = 0; i < prices.length; i += 1) {
        const options = i % 3 === 0 ? [size(i), extras(i)] : [];
        const id = await addDish({ category_id: i % 2 === 0 ? catA : catB, name: `OA pool ${stamp} ${i}`, price: prices[i] / 100, options });
        pool.push({ id, cat: i % 2 === 0 ? catA : catB, pricePaise: prices[i], options: options.map((g) => ({ id: g.id, kind: g.kind, min: g.min, max: g.max, choices: g.choices.map((c) => ({ id: c.id, deltaPaise: Math.round(c.delta * 100), available: c.available })) })) });
      }
      const o = (id, over) => ({ id, code: id, kind: 'percent', percentOffBps: 1000, buyQty: 1, getQty: 1, scope: { type: 'all' }, minSubtotalPaise: 0, maxDiscountPaise: null, createdAt: '2026-01-01T00:00:00Z', redemptionsLeft: null, ...over });
      const autoOffers = [
        o('ATENA'), o('ATENB'),
        o('AFIVE', { percentOffBps: 500, minSubtotalPaise: 50000, createdAt: '2026-01-05T00:00:00Z' }),
        o('ABOGO', { kind: 'buy_get', percentOffBps: 10000, createdAt: '2026-02-01T00:00:00Z' }),
        o('AB2G1CA', { kind: 'buy_get', percentOffBps: 10000, buyQty: 2, getQty: 1, scope: { type: 'category', categoryId: catA }, createdAt: '2026-02-02T00:00:00Z' }),
        o('ABGHALF', { kind: 'buy_get', percentOffBps: 5000, scope: { type: 'items', itemIds: [pool[0].id, pool[1].id] }, createdAt: '2026-02-03T00:00:00Z' }),
        o('AEXHAUST', { kind: 'buy_get', percentOffBps: 10000, createdAt: '2026-02-04T00:00:00Z', redemptionsLeft: 0 }),
      ];
      const typedOffers = [
        o('TCAP20', { percentOffBps: 2000, maxDiscountPaise: 10000, createdAt: '2026-03-01T00:00:00Z' }),
        o('TPCT125', { percentOffBps: 1250, createdAt: '2026-03-02T00:00:00Z' }),
        o('TBOGOCB', { kind: 'buy_get', percentOffBps: 10000, scope: { type: 'category', categoryId: catB }, createdAt: '2026-03-03T00:00:00Z' }),
        o('TBOGOI3', { kind: 'buy_get', percentOffBps: 10000, scope: { type: 'items', itemIds: [pool[3].id] }, createdAt: '2026-03-04T00:00:00Z' }),
        o('TB1G2', { kind: 'buy_get', percentOffBps: 10000, buyQty: 1, getQty: 2, createdAt: '2026-03-05T00:00:00Z' }),
        o('TMIN300', { percentOffBps: 1500, minSubtotalPaise: 30000, createdAt: '2026-03-06T00:00:00Z' }),
        o('TEXHAUST', { redemptionsLeft: 0, createdAt: '2026-03-07T00:00:00Z' }),
        o('TBGHALF', { kind: 'buy_get', percentOffBps: 5000, createdAt: '2026-03-08T00:00:00Z' }),
      ];
      const categoryOf = (c) => c;
      for (const offer of autoOffers) assert.equal((await admin.from('offers').insert(rowOfOffer(offer, categoryOf, (i) => [i], true))).error, null, offer.id);
      for (const offer of typedOffers) assert.equal((await admin.from('offers').insert(rowOfOffer(offer, categoryOf, (i) => [i], false))).error, null, offer.id);

      const pick = (list) => list[Math.floor(rand() * list.length)];
      function randomChoices(dish) {
        const chosen = [];
        for (const g of dish.options) {
          const available = g.choices.filter((c) => c.available);
          const count = Math.min(available.length, g.min + Math.floor(rand() * (g.max - g.min + 1)));
          const copy = [...available];
          for (let k = 0; k < count; k += 1) chosen.push(copy.splice(Math.floor(rand() * copy.length), 1)[0].id);
        }
        return chosen;
      }

      const cases = [];
      for (let i = 0; i < 1800; i += 1) {
        const lineCount = 1 + Math.floor(rand() * 5);
        const lines = Array.from({ length: lineCount }, () => {
          const dish = pick(pool);
          return { dish, choices: randomChoices(dish), qty: 1 + Math.floor(rand() * 6) };
        });
        const typed = rand() < 0.5 ? pick(typedOffers) : null;
        cases.push({ lines, typed });
      }

      let withDiscount = 0;
      let autoWon = 0;
      let typedWon = 0;
      let rejected = 0;
      const taxes = [0, 500, 1800];
      for (let start = 0; start < cases.length; start += 25) {
        const taxBps = taxes[(start / 25) % taxes.length];
        await setTax(taxBps);
        const batch = cases.slice(start, start + 25);
        const results = await Promise.all(batch.map(async (c) => {
          const lines = c.lines.map((l) => ({ itemId: l.dish.id, quantity: l.qty, options: l.choices }));
          return place(lines, c.typed ? c.typed.code : null);
        }));
        batch.forEach((c, k) => {
          const oracleLines = c.lines.map((l) => {
            const item = { pricePaise: l.dish.pricePaise, isAvailable: true, options: l.dish.options };
            const resolved = resolveLine(item, l.choices);
            assert.equal(resolved.ok, true, 'the generator only picks valid choices');
            return { itemId: l.dish.id, categoryId: l.dish.cat, unitPaise: resolved.unitPaise, qty: l.qty };
          });
          const expected = priceOrder({ lines: oracleLines, taxBps, typedOffer: c.typed, autoOffers });
          const got = results[k];
          const label = `case ${start + k}: ${JSON.stringify({ lines: c.lines.map((l) => [l.dish.pricePaise, l.choices, l.qty]), typed: c.typed?.id, taxBps })}`;
          if (!expected.ok) {
            rejected += 1;
            assert.deepEqual([got.ok, got.reason], [false, 'rejected'], label);
            return;
          }
          assert.equal(got.ok, true, `${label}: ${JSON.stringify(got)}`);
          const t = got.order.totals;
          assert.deepEqual(
            { subtotalPaise: Math.round(t.subtotal * 100), discountPaise: Math.round(t.discount * 100), taxPaise: Math.round(t.tax * 100), totalPaise: Math.round(t.total * 100), offerId: got.order.promoCode },
            { subtotalPaise: expected.subtotalPaise, discountPaise: expected.discountPaise, taxPaise: expected.taxPaise, totalPaise: expected.totalPaise, offerId: expected.offerId },
            label,
          );
          if (expected.discountPaise > 0) withDiscount += 1;
          if (expected.offerId && expected.offerId === c.typed?.id) typedWon += 1;
          else if (expected.offerId) autoWon += 1;
        });
      }
      assert.ok(withDiscount > 900, `most baskets should get an offer (got ${withDiscount})`);
      assert.ok(typedWon > 50 && autoWon > 200, `both a typed code and an automatic offer must win often (typed ${typedWon}, automatic ${autoWon})`);
      assert.ok(rejected > 20, `some typed codes must be refused (got ${rejected})`);
    });
  });

  describe('what only a database shows', () => {
    test('a limited automatic offer is redeemed exactly as often as its limit under ten simultaneous orders; the rest fall back', async () => {
      await clearOffers();
      await setTax(0);
      const dish = await addDish({ category_id: catA, name: `OA limit ${stamp}`, price: 100, options: [] });
      const base = { restaurant_id: TENANT, title: 'OA', description: '', is_active: true, auto_apply: true, min_subtotal: 0, max_discount: null, created_at: '2026-01-01T00:00:00Z' };
      assert.equal((await admin.from('offers').insert({ ...base, code: 'LIMBOGO', kind: 'buy_get', buy_qty: 1, get_qty: 1, percent_off: 100, max_redemptions: 3, scope_kind: 'all' })).error, null);
      assert.equal((await admin.from('offers').insert({ ...base, code: 'FALLBACK', kind: 'percent', percent_off: 10, created_at: '2026-01-02T00:00:00Z' })).error, null);
      const results = await Promise.all(Array.from({ length: 10 }, () => place([{ itemId: dish, quantity: 2 }])));
      assert.ok(results.every((r) => r.ok), JSON.stringify(results.find((r) => !r.ok)));
      const winners = results.map((r) => r.order.promoCode);
      assert.equal(winners.filter((w) => w === 'LIMBOGO').length, 3, JSON.stringify(winners));
      assert.equal(winners.filter((w) => w === 'FALLBACK').length, 7);
      assert.equal(results.filter((r) => r.order.promoCode === 'LIMBOGO').every((r) => r.order.totals.discount === 100), true);
      assert.equal(results.filter((r) => r.order.promoCode === 'FALLBACK').every((r) => r.order.totals.discount === 20), true);
      const counted = (await admin.from('offers').select('code, redeemed_count').eq('restaurant_id', TENANT)).data;
      assert.deepEqual(Object.fromEntries(counted.map((c) => [c.code, c.redeemed_count])), { LIMBOGO: 3, FALLBACK: 7 }, 'only the winner is counted');
    });

    test('the order remembers which offer was applied, and whether it was automatic', async () => {
      await clearOffers();
      const dish = await addDish({ category_id: catA, name: `OA snap ${stamp}`, price: 100, options: [] });
      const base = { restaurant_id: TENANT, description: '', is_active: true, min_subtotal: 0, max_discount: null, kind: 'percent', percent_off: 10 };
      await admin.from('offers').insert({ ...base, code: 'AUTOSNAP', title: 'Auto snap', auto_apply: true });
      await admin.from('offers').insert({ ...base, code: 'TYPEDSNAP', title: 'Typed snap', auto_apply: false, percent_off: 50, created_at: '2026-01-01T00:00:00Z' });
      const auto = (await place([{ itemId: dish, quantity: 1 }])).order;
      assert.deepEqual([auto.offer.code, auto.offer.auto, auto.offer.kind, auto.offer.title.en], ['AUTOSNAP', true, 'percent', 'Auto snap']);
      const typed = (await place([{ itemId: dish, quantity: 1 }], 'typedsnap')).order;
      assert.deepEqual([typed.offer.code, typed.offer.auto, typed.promoCode], ['TYPEDSNAP', false, 'TYPEDSNAP'], 'a typed code wins here (50 percent) and is not automatic');
      const none = (await place([{ itemId: dish, quantity: 1 }], null)).order;
      assert.equal(none.offer.code, 'AUTOSNAP');
    });

    test('guest_offers returns what the app needs to find the same winner', async () => {
      await clearOffers();
      const dish = await addDish({ category_id: catA, name: `OA scope ${stamp}`, price: 100, options: [] });
      await admin.from('offers').insert({ restaurant_id: TENANT, code: 'SCOPEIT', title: 'Scoped', description: '', kind: 'buy_get', buy_qty: 2, get_qty: 1, percent_off: 100, scope_kind: 'items', scope_item_ids: [dish], auto_apply: true });
      const offers = (await anon.rpc('guest_offers', { p_restaurant: TENANT })).data;
      assert.equal(offers.length, 1);
      const [offer] = offers;
      assert.deepEqual([offer.code, offer.kind, offer.buyQty, offer.getQty, offer.autoApply, offer.percentOff], ['SCOPEIT', 'buy_get', 2, 1, true, 100]);
      assert.deepEqual(offer.scope, { type: 'items', itemIds: [dish] });
      assert.ok(offer.createdAt);
    });

    test('with the offers module off, automatic offers stop and a typed code is refused', async () => {
      await clearOffers();
      const dish = await addDish({ category_id: catA, name: `OA module ${stamp}`, price: 100, options: [] });
      await admin.from('offers').insert({ restaurant_id: TENANT, code: 'AUTOMOD', title: 'Auto', description: '', kind: 'percent', percent_off: 10, auto_apply: true });
      await admin.from('offers').insert({ restaurant_id: TENANT, code: 'TYPEDMOD', title: 'Typed', description: '', kind: 'percent', percent_off: 10, auto_apply: false });
      assert.equal((await place([{ itemId: dish, quantity: 1 }])).order.promoCode, 'AUTOMOD', 'on: the automatic offer applies');
      const off = await admin.from('restaurant_modules').update({ is_enabled: false }).eq('restaurant_id', TENANT).eq('module_key', 'offers');
      assert.equal(off.error, null, off.error?.message);
      try {
        const without = await place([{ itemId: dish, quantity: 1 }]);
        assert.equal(without.ok, true);
        assert.equal(without.order.promoCode, null, 'off: no automatic offer');
        assert.deepEqual((await anon.rpc('guest_offers', { p_restaurant: TENANT })).data, []);
        assert.deepEqual([(await place([{ itemId: dish, quantity: 1 }], 'TYPEDMOD')).ok], [false]);
      } finally {
        await admin.from('restaurant_modules').update({ is_enabled: true }).eq('restaurant_id', TENANT).eq('module_key', 'offers');
      }
    });

    test('bad offer settings are refused by the database', async () => {
      const bad = async (over) => (await admin.from('offers').insert({ restaurant_id: TENANT, code: `BAD${Math.floor(Math.random() * 1e6)}`, title: 'Bad', description: '', percent_off: 10, ...over })).error;
      assert.ok(await bad({ kind: 'bogus' }));
      assert.ok(await bad({ kind: 'buy_get' }), 'buy_get needs buy_qty and get_qty');
      assert.ok(await bad({ kind: 'buy_get', buy_qty: 0, get_qty: 1 }));
      assert.ok(await bad({ kind: 'buy_get', buy_qty: 1, get_qty: 21 }));
      assert.ok(await bad({ scope_kind: 'category' }), 'a category scope needs a category');
      assert.ok(await bad({ scope_kind: 'items' }), 'an items scope needs dishes');
      assert.ok(await bad({ scope_kind: 'everything' }));
    });
  });
});
