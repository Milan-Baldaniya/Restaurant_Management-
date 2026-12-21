// QR scan analytics against the REAL database (the e2e-free, e2e-cafe and e2e-platform fixtures).
//   node scripts/tenants.mjs e2e-setup free cafe platform && node --test tests/db/qr-scans.test.mjs
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_FREE_ID: FREE, E2E_CAFE_ID: CAFE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && FREE && CAFE);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;
const signIn = async (email) => {
  const c = createClient(URL_, ANON, options);
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return c;
};
const visitor = (n) => `scan-visitor-${n}-`.padEnd(40, 'x');
const scan = (args) => anon.rpc('record_qr_scan', { p_restaurant: FREE, p_table: 2, p_token: null, p_visitor: visitor(1), ...args });
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

describe('qr scans', { skip: ready ? false : 'fixtures missing (node scripts/tenants.mjs e2e-setup free cafe platform)' }, () => {
  let ops, freeOwner, tokenOf2;
  const wipe = () => admin.from('qr_scans').delete().in('restaurant_id', [FREE, CAFE]);

  before(async () => {
    [ops, freeOwner] = await Promise.all([signIn('ops@e2e-platform.test'), signIn('owner@e2e-free.test')]);
    tokenOf2 = (await admin.from('tables').select('qr_token').eq('restaurant_id', FREE).eq('table_number', 2).single()).data.qr_token;
    await wipe();
  });
  after(async () => {
    await admin.from('tables').update({ is_active: true }).eq('restaurant_id', FREE).eq('table_number', 3);
    await wipe();
  });

  test('a valid table link counts once; the same device again within 30 minutes does not; another table and another device do', async () => {
    assert.deepEqual((await scan({})).data, { ok: true, counted: true });
    assert.deepEqual((await scan({})).data, { ok: true, counted: false, reason: 'repeat' });
    assert.equal((await scan({ p_table: 1 })).data.counted, true, 'another table');
    assert.equal((await scan({ p_visitor: visitor(2) })).data.counted, true, 'another device');
    assert.equal((await admin.from('qr_scans').select('id', { count: 'exact', head: true }).eq('restaurant_id', FREE)).count, 3);
  });

  test('the device key is never stored as it was sent', async () => {
    const rows = (await admin.from('qr_scans').select('visitor_hash').eq('restaurant_id', FREE)).data;
    assert.ok(rows.length > 0);
    for (const r of rows) {
      assert.match(r.visitor_hash, /^[0-9a-f]{64}$/);
      assert.ok(!r.visitor_hash.includes('scan-visitor'));
    }
  });

  test('a table that does not exist, one that is switched off, a wrong secret and a bad device key do not count', async () => {
    assert.equal((await scan({ p_table: 987, p_visitor: visitor(3) })).data.reason, 'unavailable');
    assert.equal((await scan({ p_token: 'not-the-secret', p_visitor: visitor(3) })).data.reason, 'unavailable');
    assert.equal((await scan({ p_visitor: 'short' })).data.reason, 'invalid');
    assert.equal((await scan({ p_table: null, p_visitor: visitor(3) })).data.reason, 'invalid');
    await admin.from('tables').update({ is_active: false }).eq('restaurant_id', FREE).eq('table_number', 3);
    assert.equal((await scan({ p_table: 3, p_visitor: visitor(3) })).data.reason, 'unavailable');
    await admin.from('tables').update({ is_active: true }).eq('restaurant_id', FREE).eq('table_number', 3);
    assert.equal((await scan({ p_table: 987, p_visitor: visitor(3) })).data.ok, false);
  });

  test('the right secret counts, and another restaurant\'s table does not count for this one', async () => {
    assert.equal((await scan({ p_token: tokenOf2, p_visitor: visitor(4) })).data.counted, true);
    const cafeSeen = (await admin.from('qr_scans').select('id', { count: 'exact', head: true }).eq('restaurant_id', CAFE)).count;
    assert.equal(cafeSeen, 0);
  });

  test('a script-running robot is ignored', async () => {
    const robot = createClient(URL_, ANON, { ...options, global: { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } } });
    const before = (await admin.from('qr_scans').select('id', { count: 'exact', head: true }).eq('restaurant_id', FREE)).count;
    const { data } = await robot.rpc('record_qr_scan', { p_restaurant: FREE, p_table: 4, p_token: null, p_visitor: visitor(5) });
    assert.deepEqual(data, { ok: true, counted: false, reason: 'robot' });
    assert.equal((await admin.from('qr_scans').select('id', { count: 'exact', head: true }).eq('restaurant_id', FREE)).count, before);
  });

  test('more than 120 scans of one table in an hour are not all counted', async () => {
    const rows = Array.from({ length: 120 }, (_, i) => ({ restaurant_id: FREE, table_number: 5, visitor_hash: String(i).padStart(64, '0') }));
    assert.equal((await admin.from('qr_scans').insert(rows)).error, null);
    assert.deepEqual((await scan({ p_table: 5, p_visitor: visitor(6) })).data, { ok: true, counted: false, reason: 'throttled' });
    await admin.from('qr_scans').delete().eq('restaurant_id', FREE).eq('table_number', 5);
  });

  test('nobody but the company reads the scans: not a guest, not an owner', async () => {
    assert.equal((await anon.from('qr_scans').select('id')).error?.code, '42501');
    assert.equal((await freeOwner.from('qr_scans').select('id')).error?.code, '42501');
    for (const [fn, args] of [['platform_qr_scans', { p_from: today(), p_to: today(), p_restaurant: null }], ['platform_qr_scans_live', {}]]) {
      assert.equal((await freeOwner.rpc(fn, args)).error?.code, '42501', `${fn} refuses an owner`);
      assert.ok((await anon.rpc(fn, args)).error, `${fn} refuses a guest`);
    }
  });

  test('the analysis has every day of the range, zero where nothing happened, and the totals add up', async () => {
    const from = new Date(Date.now() + 5.5 * 3600_000 - 6 * 86400_000).toISOString().slice(0, 10);
    const { data, error } = await ops.rpc('platform_qr_scans', { p_from: from, p_to: today(), p_restaurant: null });
    assert.equal(error, null);
    assert.equal(data.range.days, 7);
    assert.equal(data.daily.length, 7);
    assert.equal(data.daily[0].date, from);
    assert.equal(data.daily.at(-1).date, today());
    assert.equal(data.daily.slice(0, 6).reduce((n, d) => n + d.scans, 0), data.totals.scans - data.daily.at(-1).scans, 'the sum of the days is the total');
    assert.equal(data.daily.at(-1).scans, 4, 'the four scans of this test, all today');
    assert.equal(data.hourly.length, 24);
    assert.equal(data.monthly.length, 12);
    assert.equal(data.hourly.reduce((n, h) => n + h.scans, 0), data.totals.scans);
    assert.equal(data.totals.visitors, 3, 'three devices: one of them scanned two tables');
    assert.ok(data.previous && 'scans' in data.previous);
    const free = data.byRestaurant.find((r) => r.id === FREE);
    assert.equal(free.scans, 4);
    assert.equal(free.tables, 2);
    assert.deepEqual(data.byTable, [], 'no per-table list without a restaurant');
  });

  test('one restaurant narrows everything and adds the per-table list; a bad range is refused', async () => {
    const { data } = await ops.rpc('platform_qr_scans', { p_from: today(), p_to: today(), p_restaurant: FREE });
    assert.equal(data.byRestaurant.length, 1);
    assert.deepEqual(data.byTable, [{ table: 1, scans: 1 }, { table: 2, scans: 3 }]);
    assert.equal(data.totals.activeRestaurants, 1);
    assert.equal((await ops.rpc('platform_qr_scans', { p_from: today(), p_to: '2000-01-01', p_restaurant: null })).error?.code, '22023');
    assert.equal((await ops.rpc('platform_qr_scans', { p_from: '2020-01-01', p_to: today(), p_restaurant: null })).error?.code, '22023');
  });

  test('the live view has thirty minutes minute by minute and the latest scans', async () => {
    const { data, error } = await ops.rpc('platform_qr_scans_live');
    assert.equal(error, null);
    assert.equal(data.perMinute.length, 30);
    assert.ok(data.perMinute.reduce((n, m) => n + m.scans, 0) >= 4);
    assert.ok(data.today >= 4);
    assert.ok(data.lastHour >= 4);
    assert.ok(data.recent.length > 0 && data.recent.length <= 20);
    assert.deepEqual(Object.keys(data.recent[0]).sort(), ['at', 'restaurant', 'slug', 'table']);
    assert.ok(new Date(data.recent[0].at) >= new Date(data.recent.at(-1).at), 'newest first');
  });
});
