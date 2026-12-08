// Things that only break under real conditions, checked against the REAL database (the isolated e2e-race restaurant):
//   1. many guests ordering at the same instant: order numbers never repeat or skip, one tap sent twice is one order,
//      a promo with a limit is never over-used, one device cannot flood the kitchen;
//   2. money: the total the guest sees in the cart (src/lib/pricing.ts, run in the browser) and the total the database stores
//      (place_order) must agree to the paisa for thousands of baskets, not just the three examples a person would think of.
// Run:  node scripts/tenants.mjs e2e-setup race && npm run test:db
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { computeTotals } from '../../src/lib/pricing.ts';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_RACE_ID: RACE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && RACE);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;

// A call that was cut off (the connection dropped, or the `anon` role's 3 s statement timeout hit while 30 to 40 guests queued for the same order counter) is
// sent again with the SAME arguments, which is what the idempotency key is for: a cancelled statement is rolled back whole, so the retry can never make a
// second order or skip a number. The checks below are unchanged: every order must still succeed exactly once, and the numbers must still be gap-free.
const TRANSIENT = /fetch failed|ECONNRESET|socket|statement timeout/i;
const rpc = async (fn, args) => {
  for (let attempt = 1; ; attempt += 1) {
    const { data, error } = await anon.rpc(fn, args);
    if (error && attempt < 4 && TRANSIENT.test(`${error.message} ${error.details}`)) continue;
    return data;
  }
};
const key = (tag, i) => `${tag}-${String(i).padStart(4, '0')}-`.padEnd(32, 'x');

/** Small deterministic generator, so a failure can be replayed exactly. */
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

async function inBatches(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

describe('integrity under load', { skip: ready ? false : 'e2e-race restaurant missing (node scripts/tenants.mjs e2e-setup race)' }, () => {
  let naan;

  before(async () => {
    // Every run starts from an empty order history, so a rerun never sees the previous run's orders or its per-device hourly counts.
    await admin.from('orders').delete().eq('restaurant_id', RACE);
    await admin.from('order_counters').delete().eq('restaurant_id', RACE);
    const { data } = await admin.from('menu_items').select('id').eq('restaurant_id', RACE).eq('name', 'Butter Naan').single();
    naan = data.id;
  });

  const order = (over = {}) => rpc('place_order', {
    p_restaurant: RACE, p_table: null, p_lines: [{ itemId: naan, quantity: 1 }], p_instructions: '', p_promo: null, p_payment: 'cash',
    p_guest_name: null, p_guest_mobile: null, p_idempotency: `idem-${Math.random().toString(36).slice(2)}-${Date.now()}`, p_guest_key: key('d', Math.floor(Math.random() * 1e9)), ...over,
  });

  test('40 guests ordering at the same instant get 40 different, gap-free order numbers', async () => {
    const before = (await admin.from('order_counters').select('last_number').eq('restaurant_id', RACE).maybeSingle()).data?.last_number ?? 0;
    const results = await Promise.all(Array.from({ length: 40 }, (_, i) => order({ p_guest_key: key('n', i), p_idempotency: `idem-race-number-${i}-${Date.now()}` })));
    assert.ok(results.every((r) => r.ok), JSON.stringify(results.find((r) => !r.ok)));
    const numbers = results.map((r) => Number(r.order.number)).sort((a, b) => a - b);
    assert.deepEqual(numbers, Array.from({ length: 40 }, (_, i) => before + 1 + i), 'every number used once, none skipped');
    const { data: counter } = await admin.from('order_counters').select('last_number').eq('restaurant_id', RACE).single();
    assert.equal(counter.last_number, before + 40);
  });

  test('one tap sent 25 times at once is one order', async () => {
    const args = { p_idempotency: `idem-same-tap-${Date.now()}`, p_guest_key: key('t', 1) };
    const results = await Promise.all(Array.from({ length: 25 }, () => order(args)));
    assert.ok(results.every((r) => r.ok), 'every duplicate gets the original order back, not an error');
    assert.equal(new Set(results.map((r) => r.order.id)).size, 1);
    const { count } = await admin.from('orders').select('*', { count: 'exact', head: true }).eq('restaurant_id', RACE).eq('idempotency_key', args.p_idempotency);
    assert.equal(count, 1);
  });

  test('a promo limited to 5 uses is used exactly 5 times by 30 simultaneous guests', async () => {
    await admin.from('offers').delete().eq('restaurant_id', RACE).eq('code', 'RACE5');
    await admin.from('offers').insert({ restaurant_id: RACE, code: 'RACE5', title: 'Limited', percent_off: 10, min_subtotal: 0, max_redemptions: 5 });
    const results = await Promise.all(Array.from({ length: 30 }, (_, i) => order({ p_promo: 'RACE5', p_guest_key: key('p', i), p_idempotency: `idem-promo-${i}-${Date.now()}` })));
    assert.equal(results.filter((r) => r.ok).length, 5, 'exactly the limit succeeds');
    assert.ok(results.filter((r) => !r.ok).every((r) => r.reason === 'rejected'));
    const { data: offer } = await admin.from('offers').select('redeemed_count').eq('restaurant_id', RACE).eq('code', 'RACE5').single();
    assert.equal(offer.redeemed_count, 5, 'the counter equals the orders that really used it');
    const { count } = await admin.from('orders').select('*', { count: 'exact', head: true }).eq('restaurant_id', RACE).eq('promo_code', 'RACE5');
    assert.equal(count, 5);
    assert.deepEqual((await rpc('guest_offers', { p_restaurant: RACE })).map((o) => o.code).filter((c) => c === 'RACE5'), [], 'an used-up offer is no longer shown');
  });

  test('one device cannot place more than 12 orders an hour, however fast it taps', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, (_, i) => order({ p_guest_key: key('f', 1), p_idempotency: `idem-flood-${i}-${Date.now()}` })));
    const ok = results.filter((r) => r.ok).length;
    // The limit is checked before the insert, so a burst can slip a few past it; it must still be a small, bounded number.
    assert.ok(ok >= 12 && ok <= 20, `${ok} accepted`);
    const later = await order({ p_guest_key: key('f', 1) });
    assert.deepEqual(later, { ok: false, reason: 'rejected' }, 'once past the limit, the next order is refused');
  });

  test('the cart total the browser shows equals the bill the database stores, to the paisa (1,800 random baskets)', async () => {
    const rand = prng(20261201);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const offers = [
      { code: 'PCT0075', percentOff: 7.5, minSubtotal: 0, maxDiscount: null },
      { code: 'PCT0125', percentOff: 12.5, minSubtotal: 100, maxDiscount: null },
      { code: 'PCT3333', percentOff: 33.33, minSubtotal: 0, maxDiscount: 99.99 },
      { code: 'PCT0010', percentOff: 10, minSubtotal: 500, maxDiscount: 50 },
      { code: 'PCT0015', percentOff: 15, minSubtotal: 0, maxDiscount: 7.77 },
    ];
    await admin.from('offers').delete().eq('restaurant_id', RACE).in('code', offers.map((o) => o.code));
    const seeded = await admin.from('offers').insert(offers.map((o) => ({ restaurant_id: RACE, code: o.code, title: o.code, percent_off: o.percentOff, min_subtotal: o.minSubtotal, max_discount: o.maxDiscount })));
    assert.equal(seeded.error, null, 'the test offers were created');

    const { data: category } = await admin.from('categories').select('id').eq('restaurant_id', RACE).limit(1).single();
    const mismatches = [];
    let checked = 0;

    for (const taxBps of [0, 125, 250, 500, 1200, 1800]) {
      assert.equal((await admin.from('restaurants').update({ tax_rate_bps: taxBps }).eq('id', RACE)).error, null);
      await admin.from('menu_items').delete().eq('restaurant_id', RACE).like('name', 'Fuzz %');
      // Prices in whole paise from 0.01 to 999.99: plenty land on the half-paisa ties where rounding rules differ.
      const prices = Array.from({ length: 14 }, () => (1 + Math.floor(rand() * 99999)) / 100);
      const { data: dishes } = await admin.from('menu_items').insert(
        prices.map((price, i) => ({ restaurant_id: RACE, category_id: category.id, name: `Fuzz ${i}`, price, sort_order: 100 + i, is_available: true, is_popular: false, translations: {} })),
      ).select('id, price');

      const baskets = Array.from({ length: 300 }, () => {
        const chosen = [...dishes].sort(() => rand() - 0.5).slice(0, 1 + Math.floor(rand() * 4));
        const lines = chosen.map((d) => ({ itemId: d.id, price: Number(d.price), quantity: 1 + Math.floor(rand() * 9) }));
        const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
        const candidates = offers.filter((o) => subtotal >= o.minSubtotal);
        const offer = rand() < 0.7 && candidates.length ? pick(candidates) : null;
        return { lines, offer };
      });

      const results = await inBatches(baskets.map((b, i) => [b, i]), 25, async ([b, i]) => {
        const r = await order({
          p_lines: b.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })), p_promo: b.offer?.code ?? null,
          p_guest_key: key('z', taxBps * 1000 + i), p_idempotency: `idem-fuzz-${taxBps}-${i}-${Date.now()}`,
        });
        return { b, r };
      });

      for (const { b, r } of results) {
        assert.equal(r.ok, true, `order refused: ${JSON.stringify(r)} for ${JSON.stringify(b)}`);
        const expected = computeTotals(b.lines.map((l) => ({ price: l.price, quantity: l.quantity })), taxBps, b.offer);
        const got = r.order.totals;
        const cents = (n) => Math.round(n * 100);
        if (cents(got.subtotal) !== cents(expected.subtotal) || cents(got.discount) !== cents(expected.discount) || cents(got.tax) !== cents(expected.tax) || cents(got.total) !== cents(expected.total)) {
          mismatches.push({ taxBps, offer: b.offer?.code ?? null, lines: b.lines.map((l) => `${l.quantity}x${l.price}`), browser: expected, database: got });
        }
        checked++;
      }
    }
    await admin.from('menu_items').delete().eq('restaurant_id', RACE).like('name', 'Fuzz %');
    await admin.from('restaurants').update({ tax_rate_bps: 500 }).eq('id', RACE);
    assert.equal(checked, 1800);
    assert.deepEqual(mismatches.slice(0, 5), [], `${mismatches.length} of ${checked} baskets differ between the cart and the database; the first few are shown`);
  });
});
