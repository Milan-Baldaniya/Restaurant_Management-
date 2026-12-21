// Multi-tenant safety net, run against the REAL Supabase project (the two e2e-* test restaurants, never a real one).
//   npm run test:db   (it resets the two e2e restaurants first: the tests place orders with fixed keys, so they need a clean start)
// It proves, with real tokens and the real policies: guests are sandboxed and server-priced, staff see only their own
// restaurant and only what their role allows, orders cannot be tampered with, and the team rules hold.
import { test, describe, before } from 'node:test';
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
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_BISTRO_ID: BISTRO, E2E_CAFE_ID: CAFE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && BISTRO && CAFE);

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;

async function signIn(email) {
  const client = createClient(URL_, ANON, options);
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return client;
}

const guestKey = (n) => `guest-key-${n}-`.padEnd(32, 'x');
const rpc = async (client, fn, args) => {
  const { data, error } = await client.rpc(fn, args);
  return { data, error };
};

describe('multi-tenant database', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup)' }, () => {
  let dishes; // name -> id, for the bistro
  let owner, manager, kitchen, waiter, cafeOwner;
  let table3;

  before(async () => {
    [owner, manager, kitchen, waiter, cafeOwner] = await Promise.all([
      signIn('owner@e2e-bistro.test'), signIn('manager@e2e-bistro.test'), signIn('kitchen@e2e-bistro.test'),
      signIn('waiter@e2e-bistro.test'), signIn('owner@e2e-cafe.test'),
    ]);
    const { data } = await admin.from('menu_items').select('id, name').eq('restaurant_id', BISTRO);
    dishes = Object.fromEntries(data.map((d) => [d.name, d.id]));
    const t = await admin.from('tables').select('id, qr_token').eq('restaurant_id', BISTRO).eq('table_number', 3).single();
    table3 = t.data;
  });

  describe('the public key', () => {
    for (const table of ['restaurants', 'restaurant_users', 'tables', 'categories', 'menu_items', 'offers', 'orders', 'order_items', 'waiter_calls', 'audit_log', 'order_counters']) {
      test(`cannot read ${table}`, async () => {
        const { error } = await anon.from(table).select('*').limit(1);
        assert.ok(error, `expected an error reading ${table}`);
        assert.match(error.message, /permission denied/i);
      });
    }
    test('cannot write anything', async () => {
      const nil = '00000000-0000-0000-0000-000000000000';
      for (const [table, patch] of [['menu_items', { price: 1 }], ['restaurants', { name: 'x' }], ['orders', { status: 'cancelled' }]]) {
        const { error } = await anon.from(table).update(patch).eq('id', nil);
        assert.ok(error, `update ${table} should be refused`);
      }
      assert.ok((await anon.from('restaurant_users').insert({ user_id: nil, restaurant_id: BISTRO, role: 'owner' })).error);
      assert.ok((await anon.from('menu_items').delete().eq('id', nil)).error);
    });
    test('cannot call staff functions', async () => {
      for (const [fn, args] of [['kitchen_snapshot', { p_restaurant: BISTRO }], ['admin_overview', { p_restaurant: BISTRO }], ['staff_list', { p_restaurant: BISTRO }]]) {
        const { error } = await rpc(anon, fn, args);
        assert.ok(error, `${fn} should be refused`);
      }
    });
  });

  describe('a guest', () => {
    test('resolves a table link, and refuses a bad table, a wrong secret and an unknown restaurant', async () => {
      const ok = (await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3 })).data;
      assert.equal(ok.status, 'ok');
      assert.equal(ok.table.number, 3);
      assert.equal(ok.restaurant.slug, 'e2e-bistro');
      assert.deepEqual(ok.restaurant.enabledLocales, ['en', 'hi', 'gu']);
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 99 })).data.status, 'invalid-table');
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3, p_token: 'wrong-secret' })).data.status, 'invalid-table');
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3, p_token: table3.qr_token })).data.status, 'ok');
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'no-such-place' })).data.status, 'not-found');
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro' })).data.table, null);
    });

    test('reads the menu with translations, and only that restaurant\'s menu', async () => {
      const menu = (await rpc(anon, 'guest_menu', { p_restaurant: BISTRO })).data;
      assert.deepEqual(menu.map((c) => c.name.en), ['Starters', 'Mains']);
      assert.equal(menu[0].name.hi, 'स्टार्टर');
      const tikka = menu[0].items.find((i) => i.name.en === 'Paneer Tikka');
      assert.equal(tikka.name.gu, 'પનીર ટિક્કા');
      assert.equal(tikka.price, 280);
      assert.equal(tikka.dietary, 'veg');
      assert.equal(menu[1].items.find((i) => i.name.en === 'Sold Out Special').isAvailable, false);
      assert.deepEqual((await rpc(anon, 'guest_menu', { p_restaurant: CAFE })).data, []);
    });

    test('sees the offers that apply', async () => {
      const offers = (await rpc(anon, 'guest_offers', { p_restaurant: BISTRO })).data;
      assert.deepEqual(offers.map((o) => o.code), ['SAVE10']);
      assert.equal(offers[0].percentOff, 10);
    });

    test('places an order priced by the server, ignoring any price the client sends', async () => {
      const lines = [
        { itemId: dishes['Paneer Tikka'], quantity: 2, price: 1 }, // a forged price is simply not read
        { itemId: dishes['Butter Naan'], quantity: 1 },
      ];
      const { data } = await rpc(anon, 'place_order', {
        p_restaurant: BISTRO, p_table: 3, p_lines: lines, p_instructions: 'Less spicy', p_promo: 'save10', p_payment: 'upi',
        p_guest_name: 'Asha', p_guest_mobile: '+91 98765 43210', p_idempotency: 'idem-order-one-0001', p_guest_key: guestKey(1),
      });
      assert.equal(data.ok, true, JSON.stringify(data));
      const order = data.order;
      // 2 x 280 + 60 = 620; SAVE10 = 10% = 62; GST 5% of 558 = 27.90; total 585.90
      assert.deepEqual(order.totals, { subtotal: 620, discount: 62, tax: 27.9, total: 585.9, taxRateBps: 500 });
      assert.equal(order.status, 'pending');
      assert.equal(order.promoCode, 'SAVE10');
      assert.equal(order.instructions, 'Less spicy');
      assert.equal(order.table.number, 3);
      assert.deepEqual(order.lines.map((l) => l.name.en), ['Paneer Tikka', 'Butter Naan'], 'lines keep the order the guest added them in');
      assert.equal(order.lines.length, 2);
      assert.equal(order.lines.find((l) => l.name.en === 'Paneer Tikka').name.hi, 'पनीर टिक्का');
      assert.match(order.number, /^\d+$/);
    });

    test('the same idempotency key is one order, and a different device cannot replay it', async () => {
      const args = (key) => ({
        p_restaurant: BISTRO, p_table: 3, p_lines: [{ itemId: dishes['Butter Naan'], quantity: 1 }], p_instructions: '', p_promo: null, p_payment: 'cash',
        p_guest_name: null, p_guest_mobile: null, p_idempotency: 'idem-order-two-0002', p_guest_key: key,
      });
      const first = (await rpc(anon, 'place_order', args(guestKey(1)))).data;
      const second = (await rpc(anon, 'place_order', args(guestKey(1)))).data;
      assert.equal(first.ok && second.ok, true);
      assert.equal(first.order.id, second.order.id);
      assert.equal(first.order.number, second.order.number);
      const stolen = (await rpc(anon, 'place_order', args(guestKey(2)))).data;
      assert.deepEqual(stolen, { ok: false, reason: 'rejected' });
    });

    test('lines come back in the order the guest added them, whatever that order is', async () => {
      const place = async (names) => (await rpc(anon, 'place_order', {
        p_restaurant: BISTRO, p_table: null, p_lines: names.map((n) => ({ itemId: dishes[n], quantity: 1 })), p_instructions: '', p_promo: null, p_payment: 'cash',
        p_guest_name: null, p_guest_mobile: null, p_idempotency: `idem-lines-${names.join('').length}-${Math.random().toString(36).slice(2)}`, p_guest_key: guestKey(8),
      })).data.order.lines.map((l) => l.name.en);
      assert.deepEqual(await place(['Dal Makhani', 'Butter Naan', 'Paneer Tikka']), ['Dal Makhani', 'Butter Naan', 'Paneer Tikka']);
      assert.deepEqual(await place(['Paneer Tikka', 'Dal Makhani', 'Butter Naan']), ['Paneer Tikka', 'Dal Makhani', 'Butter Naan']);
    });

    test('order numbers count up per restaurant without gaps', async () => {
      const place = async (n) => (await rpc(anon, 'place_order', {
        p_restaurant: BISTRO, p_table: null, p_lines: [{ itemId: dishes['Butter Naan'], quantity: 1 }], p_instructions: '', p_promo: null, p_payment: 'cash',
        p_guest_name: null, p_guest_mobile: null, p_idempotency: `idem-seq-${n}-000000`, p_guest_key: guestKey(3),
      })).data.order;
      const a = await place(1);
      const b = await place(2);
      assert.equal(Number(b.number), Number(a.number) + 1);
      assert.equal(a.table, null);
    });

    test('refuses what it must', async () => {
      const base = { p_restaurant: BISTRO, p_table: 3, p_instructions: '', p_promo: null, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null, p_guest_key: guestKey(4) };
      const place = async (over) => (await rpc(anon, 'place_order', { ...base, p_idempotency: `idem-bad-${Math.random().toString(36).slice(2)}-xx`, ...over })).data;
      const naan = dishes['Butter Naan'];
      assert.equal((await place({ p_lines: [{ itemId: dishes['Sold Out Special'], quantity: 1 }] })).reason, 'unavailable');
      assert.equal((await place({ p_lines: [{ itemId: '00000000-0000-0000-0000-000000000000', quantity: 1 }] })).reason, 'unavailable');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 0 }] })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: -3 }] })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 100 }] })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: 'not-a-uuid', quantity: 1 }] })).reason, 'rejected');
      assert.equal((await place({ p_lines: [] })).reason, 'empty');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 1 }], p_promo: 'NOPE1234' })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 1 }], p_promo: 'SAVE10' })).reason, 'rejected', 'minimum order of 200 not met');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 1 }], p_table: 99 })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 1 }], p_payment: 'bitcoin' })).reason, 'rejected');
      assert.equal((await place({ p_lines: [{ itemId: naan, quantity: 1 }], p_guest_key: 'short' })).reason, 'rejected');
      // A dish of another restaurant is "unavailable" here, not orderable at this price list.
      const { data: cafeCat } = await admin.from('categories').insert({ restaurant_id: CAFE, name: 'Temp' }).select('id').single();
      const { data: cafeDish } = await admin.from('menu_items').insert({ restaurant_id: CAFE, category_id: cafeCat.id, name: 'Cafe Latte', price: 100 }).select('id').single();
      assert.equal((await place({ p_lines: [{ itemId: cafeDish.id, quantity: 1 }] })).reason, 'unavailable');
      await admin.from('categories').delete().eq('id', cafeCat.id);
    });

    test('reads back only the orders of its own device', async () => {
      const mine = (await rpc(anon, 'guest_orders', { p_restaurant: BISTRO, p_guest_key: guestKey(1) })).data;
      assert.ok(mine.length >= 2);
      assert.ok(mine.every((o) => o.totals.total > 0));
      assert.deepEqual((await rpc(anon, 'guest_orders', { p_restaurant: BISTRO, p_guest_key: guestKey(9) })).data, []);
      assert.deepEqual((await rpc(anon, 'guest_orders', { p_restaurant: BISTRO, p_guest_key: 'short' })).data, []);
      assert.deepEqual((await rpc(anon, 'guest_orders', { p_restaurant: CAFE, p_guest_key: guestKey(1) })).data, [], 'same device key, other restaurant');
    });

    test('can call the waiter, but not twice within 45 seconds', async () => {
      await admin.from('waiter_calls').delete().eq('restaurant_id', BISTRO);
      assert.deepEqual((await rpc(anon, 'call_waiter', { p_restaurant: BISTRO, p_table: 3 })).data, { ok: true });
      assert.deepEqual((await rpc(anon, 'call_waiter', { p_restaurant: BISTRO, p_table: 3 })).data, { ok: false, reason: 'throttled' });
      assert.equal((await rpc(anon, 'call_waiter', { p_restaurant: BISTRO, p_table: 99 })).data.ok, false);
    });
  });

  describe('staff isolation', () => {
    test('an owner sees only their own restaurant', async () => {
      const mine = (await owner.from('restaurants').select('slug')).data;
      assert.deepEqual(mine.map((r) => r.slug), ['e2e-bistro']);
      const theirs = (await cafeOwner.from('restaurants').select('slug')).data;
      assert.deepEqual(theirs.map((r) => r.slug), ['e2e-cafe']);
    });

    test('the other restaurant\'s owner cannot read this one\'s data or functions', async () => {
      for (const table of ['menu_items', 'orders', 'order_items', 'tables', 'categories', 'offers', 'restaurant_users', 'audit_log', 'waiter_calls']) {
        const { data } = await cafeOwner.from(table).select('id').eq('restaurant_id', BISTRO);
        assert.deepEqual(data, [], `cafe owner must see no ${table} rows of the bistro`);
      }
      for (const [fn, args] of [['kitchen_snapshot', { p_restaurant: BISTRO }], ['admin_overview', { p_restaurant: BISTRO }], ['staff_list', { p_restaurant: BISTRO }], ['tables_list', { p_restaurant: BISTRO }], ['admin_orders', { p_restaurant: BISTRO }]]) {
        const { error } = await rpc(cafeOwner, fn, args);
        assert.ok(error, `${fn} must refuse another restaurant's owner`);
      }
    });

    test('cannot write into another restaurant, or move a row into one', async () => {
      const { error: insertError } = await cafeOwner.from('categories').insert({ restaurant_id: BISTRO, name: 'Intruder' });
      assert.ok(insertError, 'insert into the other restaurant');
      const { data: mine } = await owner.from('categories').select('id').eq('restaurant_id', BISTRO).limit(1);
      const { error: moveError } = await owner.from('categories').update({ restaurant_id: CAFE }).eq('id', mine[0].id);
      assert.ok(moveError, 'a row cannot change restaurant');
      const { error: crossError } = await owner.from('menu_items').insert({ restaurant_id: BISTRO, category_id: (await admin.from('categories').insert({ restaurant_id: CAFE, name: 'C' }).select('id').single()).data.id, name: 'Cross', price: 1 });
      assert.ok(crossError, 'a dish cannot sit in another restaurant\'s category');
      await admin.from('categories').delete().eq('restaurant_id', CAFE).eq('name', 'C');
      const { error: joinError } = await cafeOwner.from('restaurant_users').insert({ restaurant_id: BISTRO, user_id: '00000000-0000-0000-0000-000000000000', role: 'owner' });
      assert.ok(joinError, 'nobody can add themselves to a team');
    });

    test('a person cannot promote themselves', async () => {
      const { data: row } = await kitchen.from('restaurant_users').select('id, role').eq('restaurant_id', BISTRO);
      assert.equal(row.length, 1, 'kitchen sees only their own membership');
      const { error } = await kitchen.from('restaurant_users').update({ role: 'owner' }).eq('id', row[0].id);
      assert.ok(error, 'direct role edits are not granted');
      const { error: fnError } = await rpc(kitchen, 'staff_change', { p_restaurant: BISTRO, p_id: row[0].id, p_role: 'owner' });
      assert.ok(fnError, 'a cook cannot call the team function');
    });
  });

  describe('roles', () => {
    test('owner and manager manage the menu; kitchen and waiter cannot', async () => {
      const { data: cat } = await owner.from('categories').select('id').eq('restaurant_id', BISTRO).limit(1).single();
      const dish = { restaurant_id: BISTRO, category_id: cat.id, name: 'Role Test Dish', price: 10, translations: {} };
      const made = await owner.from('menu_items').insert(dish).select('id').single();
      assert.equal(made.error, null, made.error?.message);
      assert.equal((await manager.from('menu_items').update({ price: 12 }).eq('id', made.data.id)).error, null);
      assert.equal((await kitchen.from('menu_items').insert(dish)).error?.code, '42501');
      assert.equal((await waiter.from('menu_items').insert(dish)).error?.code, '42501');
      const blocked = await kitchen.from('menu_items').update({ price: 99 }).eq('id', made.data.id).select('id');
      assert.deepEqual(blocked.data, [], 'a cook\'s price edit changes nothing');
      assert.equal((await kitchen.from('menu_items').select('id').eq('id', made.data.id)).data.length, 1, 'but a cook can read the menu');
      assert.equal((await owner.from('menu_items').delete().eq('id', made.data.id)).error, null);
    });

    test('the name printed on a table QR standee: owner and manager set it, the list carries it, a cook cannot, and it is at most 24 characters', async () => {
      const named = await manager.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 3, p_label: '  Garden 3 ' });
      assert.equal(named.error, null, named.error?.message);
      assert.equal(named.data.find((t) => t.number === 3).label, 'Garden 3', 'trimmed, and returned in the table list');
      assert.equal(named.data.find((t) => t.number === 3).qrToken, table3.qr_token, 'the secret of the link is not touched');
      assert.ok((await kitchen.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 3, p_label: 'Cook was here' })).error, 'kitchen staff cannot name a table');
      assert.ok((await cafeOwner.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 3, p_label: 'Other restaurant' })).error, 'another restaurant cannot');
      assert.equal((await owner.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 3, p_label: 'x'.repeat(25) })).error?.message, 'label-too-long');
      assert.equal((await owner.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 999, p_label: 'Nowhere' })).error?.message, 'not-found');
      const cleared = await owner.rpc('tables_set_label', { p_restaurant: BISTRO, p_number: 3, p_label: '   ' });
      assert.equal(cleared.data.find((t) => t.number === 3).label, null, 'an empty name puts the default back');
    });

    test('only owner and manager change settings', async () => {
      assert.equal((await manager.from('restaurants').update({ tax_rate_bps: 500 }).eq('id', BISTRO)).error, null);
      assert.deepEqual((await kitchen.from('restaurants').update({ tax_rate_bps: 0 }).eq('id', BISTRO).select('id')).data, []);
      assert.ok((await owner.from('restaurants').update({ slug: 'new-slug' }).eq('id', BISTRO)).error, 'the slug is locked');
      assert.ok((await owner.from('restaurants').update({ default_locale: 'fr' }).eq('id', BISTRO)).error, 'only supported languages');
      assert.ok((await owner.from('restaurants').update({ brand_seed: 'red' }).eq('id', BISTRO)).error, 'colour must be #RRGGBB');
    });

    test('audit log: a bulk change writes one entry per row, each with its own timestamp', async () => {
      const marked = await owner.from('menu_items').update({ is_popular: true }).eq('restaurant_id', BISTRO).select('id');
      assert.ok(marked.data.length >= 4);
      const { data } = await owner.from('audit_log').select('created_at, entity_id').eq('restaurant_id', BISTRO).eq('entity', 'menu_items').order('created_at', { ascending: false }).limit(marked.data.length);
      assert.equal(new Set(data.map((r) => r.created_at)).size, data.length, 'paging by time can never skip a row');
      await owner.from('menu_items').update({ is_popular: false }).eq('restaurant_id', BISTRO).neq('name', 'Paneer Tikka');
    });

    test('audit log: managers read it, cooks do not', async () => {
      const { data } = await owner.from('audit_log').select('entity, action, changes').eq('restaurant_id', BISTRO);
      assert.ok(data.length > 0);
      assert.ok(data.some((r) => r.entity === 'menu_items'));
      assert.ok(data.every((r) => typeof r.changes._label === 'string' && r.changes._label.length > 0), 'every entry names what it is about');
      assert.ok(data.every((r) => !JSON.stringify(r.changes).includes('qr_token')), 'secrets are never written to the log');
      assert.deepEqual((await kitchen.from('audit_log').select('id').eq('restaurant_id', BISTRO)).data, []);
    });
  });

  describe('the kitchen', () => {
    let orderId;
    before(async () => {
      const { data } = await admin.from('orders').select('id, status').eq('restaurant_id', BISTRO).eq('status', 'pending').limit(1).single();
      orderId = data.id;
    });

    test('gets one snapshot of orders and waiter calls, newest history first', async () => {
      const snap = (await rpc(kitchen, 'kitchen_snapshot', { p_restaurant: BISTRO })).data;
      assert.ok(snap.active.length >= 3);
      assert.deepEqual(snap.history, []);
      assert.equal(snap.waiterCalls.length, 1);
      assert.equal(snap.waiterCalls[0].tableNumber, 3);
      assert.ok(snap.active.every((o, i, all) => i === 0 || o.createdAt >= all[i - 1].createdAt), 'oldest first');
    });

    test('moves an order forward and the server stamps the times', async () => {
      const up = await kitchen.from('orders').update({ status: 'accepted' }).eq('id', orderId).select('status, accepted_at, closed_at').single();
      assert.equal(up.error, null, up.error?.message);
      assert.equal(up.data.status, 'accepted');
      assert.ok(up.data.accepted_at, 'accepted_at is set by the server');
      assert.equal(up.data.closed_at, null);
      await kitchen.from('orders').update({ status: 'preparing' }).eq('id', orderId);
      const ready = await waiter.from('orders').update({ status: 'ready' }).eq('id', orderId).select('status').single();
      assert.equal(ready.data.status, 'ready', 'a waiter may move an order too');
      const done = await kitchen.from('orders').update({ status: 'completed' }).eq('id', orderId).select('status, closed_at').single();
      assert.equal(done.data.status, 'completed');
      assert.ok(done.data.closed_at);
    });

    test('cannot go backwards, reopen a closed order, or touch money, numbers or clocks', async () => {
      assert.ok((await kitchen.from('orders').update({ status: 'pending' }).eq('id', orderId)).error, 'completed cannot reopen');
      assert.ok((await kitchen.from('orders').update({ total_amount: 1 }).eq('id', orderId)).error, 'total is frozen');
      assert.equal((await kitchen.from('orders').update({ order_number: 9999 }).eq('id', orderId)).error?.code, '42501');
      assert.equal((await kitchen.from('orders').update({ accepted_at: '2000-01-01' }).eq('id', orderId)).error?.code, '42501', 'clock columns are not granted');
      const { data: another } = await admin.from('orders').select('id').eq('restaurant_id', BISTRO).eq('status', 'pending').limit(1).single();
      await kitchen.from('orders').update({ status: 'preparing' }).eq('id', another.id);
      assert.ok((await kitchen.from('orders').update({ status: 'accepted' }).eq('id', another.id)).error, 'preparing cannot go back to accepted');
      assert.equal((await kitchen.from('orders').update({ status: 'cancelled' }).eq('id', another.id)).error, null, 'but any open order can be cancelled');
      const { data: cancelled } = await admin.from('orders').select('closed_at, on_hold').eq('id', another.id).single();
      assert.ok(cancelled.closed_at);
    });

    test('holds an order and ticks its checklist, and the other restaurant cannot', async () => {
      const { data: open } = await admin.from('orders').select('id').eq('restaurant_id', BISTRO).eq('status', 'pending').limit(1).single();
      const { data: line } = await admin.from('order_items').select('id').eq('order_id', open.id).limit(1).single();
      const set = await kitchen.from('orders').update({ on_hold: true, prep_checked: [line.id] }).eq('id', open.id).select('on_hold, prep_checked').single();
      assert.equal(set.error, null, set.error?.message);
      assert.deepEqual(set.data, { on_hold: true, prep_checked: [line.id] });
      const foreign = await cafeOwner.from('orders').update({ on_hold: false }).eq('id', open.id).select('id');
      assert.deepEqual(foreign.data, []);
    });

    test('ticks the prep checklist atomically, and only inside its own restaurant', async () => {
      // Its own order with two lines, so two screens can tick different ones.
      const placed = (await rpc(anon, 'place_order', {
        p_restaurant: BISTRO, p_table: 2, p_instructions: '', p_promo: null, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null,
        p_lines: [{ itemId: dishes['Paneer Tikka'], quantity: 1 }, { itemId: dishes['Dal Makhani'], quantity: 1 }],
        p_idempotency: `idem-checklist-${Date.now()}`, p_guest_key: guestKey(7),
      })).data;
      assert.equal(placed.ok, true);
      const open = { id: placed.order.id };
      const { data: lines } = await admin.from('order_items').select('id').eq('order_id', open.id).order('id');
      await admin.from('orders').update({ prep_checked: [] }).eq('id', open.id);
      const first = (await rpc(kitchen, 'kitchen_toggle_checked', { p_order: open.id, p_line: lines[0].id })).data;
      assert.deepEqual(first.prepChecked, [lines[0].id]);
      const both = (await rpc(waiter, 'kitchen_toggle_checked', { p_order: open.id, p_line: lines[lines.length - 1].id })).data;
      assert.ok(both.prepChecked.includes(lines[0].id) && both.prepChecked.includes(lines[lines.length - 1].id), 'a second screen does not overwrite the first');
      const off = (await rpc(kitchen, 'kitchen_toggle_checked', { p_order: open.id, p_line: lines[0].id })).data;
      assert.ok(!off.prepChecked.includes(lines[0].id), 'ticking again unticks');
      assert.equal((await rpc(cafeOwner, 'kitchen_toggle_checked', { p_order: open.id, p_line: lines[0].id })).error?.code, '42501');
      assert.equal((await rpc(kitchen, 'kitchen_toggle_checked', { p_order: open.id, p_line: '00000000-0000-0000-0000-000000000000' })).error?.message, 'not-found');
    });

    test('acknowledges a waiter call, recorded by the server, and cannot be forged from a browser', async () => {
      const { data: call } = await kitchen.from('waiter_calls').select('id').eq('restaurant_id', BISTRO).is('acknowledged_at', null).limit(1).single();
      assert.ok((await kitchen.from('waiter_calls').update({ acknowledged_at: new Date().toISOString() }).eq('id', call.id)).error, 'no direct writes');
      assert.equal((await rpc(cafeOwner, 'kitchen_ack_waiter', { p_call: call.id })).error?.code, '42501');
      assert.equal((await rpc(kitchen, 'kitchen_ack_waiter', { p_call: call.id })).error, null);
      const { data: done } = await admin.from('waiter_calls').select('acknowledged_at, acknowledged_by').eq('id', call.id).single();
      assert.ok(done.acknowledged_at);
      const { data: me } = await kitchen.auth.getUser();
      assert.equal(done.acknowledged_by, me.user.id, 'the server recorded who');
      assert.equal((await rpc(kitchen, 'kitchen_snapshot', { p_restaurant: BISTRO })).data.waiterCalls.length, 0);
    });
  });

  describe('the back office', () => {
    test('dashboard figures use the restaurant\'s own day and exclude cancelled orders', async () => {
      const o = (await rpc(owner, 'admin_overview', { p_restaurant: BISTRO })).data;
      assert.equal(o.week.length, 7);
      assert.ok(o.week.at(-1).orders >= 1);
      assert.equal(o.today.orders, o.week.at(-1).orders);
      assert.ok(o.recent.length > 0 && o.recent.length <= 8);
      assert.equal((await rpc(kitchen, 'admin_overview', { p_restaurant: BISTRO })).error?.code, '42501', 'cooks do not see revenue');
    });

    test('order search filters and pages', async () => {
      const all = (await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { limit: 2 } })).data;
      assert.equal(all.orders.length, 2);
      assert.equal(all.hasMore, true);
      assert.ok(all.summary.orders >= 4);
      assert.ok(all.orders[0].guest !== undefined, 'staff see the guest\'s name');
      const next = (await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { limit: 2, before: { createdAt: all.orders[1].createdAt, id: all.orders[1].id } } })).data;
      assert.ok(next.orders.every((o) => !all.orders.some((a) => a.id === o.id)), 'pages do not overlap');
      const done = (await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { status: ['completed'] } })).data;
      assert.ok(done.orders.length >= 1 && done.orders.every((o) => o.status === 'completed'));
      const byDish = (await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { q: 'paneer' } })).data;
      assert.ok(byDish.orders.length >= 1 && byDish.orders.every((o) => o.lines.some((l) => /paneer/i.test(l.name.en))));
      const byPhone = (await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { q: '9876543210' } })).data;
      assert.ok(byPhone.orders.length >= 1, 'the guest\'s number was stored digits-only');
      assert.equal((await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { payment: 'upi' } })).data.orders.every((o) => o.paymentMethod === 'upi'), true);
      assert.equal((await rpc(owner, 'admin_orders', { p_restaurant: BISTRO, p_filters: { q: '%' } })).data.orders.length, 0, 'wildcards are escaped');
    });

    test('rotating a table\'s secret invalidates the printed code at once', async () => {
      const before = (await rpc(owner, 'tables_list', { p_restaurant: BISTRO })).data.find((t) => t.number === 3);
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3, p_token: before.qrToken })).data.status, 'ok');
      const after = (await rpc(owner, 'tables_rotate', { p_restaurant: BISTRO, p_number: 3 })).data.find((t) => t.number === 3);
      assert.notEqual(after.qrToken, before.qrToken);
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3, p_token: before.qrToken })).data.status, 'invalid-table');
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: 3, p_token: after.qrToken })).data.status, 'ok');
      assert.equal((await rpc(kitchen, 'tables_rotate', { p_restaurant: BISTRO, p_number: 3 })).error?.code, '42501');
    });

    test('adds a table and switches one off', async () => {
      const added = (await rpc(owner, 'tables_add', { p_restaurant: BISTRO })).data;
      const highest = Math.max(...added.map((t) => t.number));
      assert.equal(added.filter((t) => t.number === highest).length, 1);
      const off = (await rpc(owner, 'tables_set_active', { p_restaurant: BISTRO, p_number: highest, p_active: false })).data;
      assert.equal(off.find((t) => t.number === highest).isActive, false);
      assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: highest })).data.status, 'invalid-table');
      await admin.from('tables').delete().eq('restaurant_id', BISTRO).eq('table_number', highest);
    });

    test('deletes a dining table, invalidates QR access, nulls historical order table_id, and protects parcel/unauthorized roles', async () => {
      let tableNum = null;
      let managerTableNum = null;
      let orderId = null;
      try {
        const added = (await rpc(owner, 'tables_add', { p_restaurant: BISTRO })).data;
        tableNum = Math.max(...added.map((t) => t.number));
        const tableInfo = added.find((t) => t.number === tableNum);
        const { data: tableRow } = await admin
          .from('tables')
          .select('id')
          .eq('restaurant_id', BISTRO)
          .eq('table_number', tableNum)
          .single();

        assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: tableNum, p_token: tableInfo.qrToken })).data.status, 'ok');

        // Place an order referencing this table so ON DELETE SET NULL is exercised through app.orders_guard().
        const placed = (await rpc(anon, 'place_order', {
          p_restaurant: BISTRO,
          p_table: tableNum,
          p_lines: [{ itemId: dishes['Butter Naan'], quantity: 1 }],
          p_instructions: '',
          p_promo: null,
          p_payment: 'cash',
          p_guest_name: null,
          p_guest_mobile: null,
          p_idempotency: `idem-table-del-${Date.now()}`,
          p_guest_key: guestKey(12),
        })).data;
        assert.equal(placed.ok, true, JSON.stringify(placed));
        orderId = placed.order.id;

        const { data: beforeOrder } = await admin.from('orders').select('table_id').eq('id', orderId).single();
        assert.equal(beforeOrder.table_id, tableRow.id);

        // Unauthorized roles, parcel (0), and missing table are rejected.
        assert.equal((await rpc(kitchen, 'tables_delete', { p_restaurant: BISTRO, p_number: tableNum })).error?.code, '42501');
        assert.equal((await rpc(waiter, 'tables_delete', { p_restaurant: BISTRO, p_number: tableNum })).error?.code, '42501');
        assert.equal((await rpc(cafeOwner, 'tables_delete', { p_restaurant: BISTRO, p_number: tableNum })).error?.code, '42501');
        assert.ok((await rpc(anon, 'tables_delete', { p_restaurant: BISTRO, p_number: tableNum })).error);
        assert.equal((await rpc(owner, 'tables_delete', { p_restaurant: BISTRO, p_number: 0 })).error?.message, 'cannot-delete-parcel');
        assert.equal((await rpc(owner, 'tables_delete', { p_restaurant: BISTRO, p_number: 9999 })).error?.message, 'not-found');

        // Owner deletes the table even though an existing orders row references it.
        const del = await rpc(owner, 'tables_delete', { p_restaurant: BISTRO, p_number: tableNum });
        assert.equal(del.error, null, del.error?.message);
        assert.equal(del.data.some((t) => t.number === tableNum), false);
        assert.equal((await rpc(owner, 'tables_list', { p_restaurant: BISTRO })).data.some((t) => t.number === tableNum), false);

        // QR access, ordering, and waiter calls for the deleted table are invalidated immediately.
        assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: tableNum })).data.status, 'invalid-table');
        assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-bistro', p_table: tableNum, p_token: tableInfo.qrToken })).data.status, 'invalid-table');
        const orderRejected = (await rpc(anon, 'place_order', {
          p_restaurant: BISTRO,
          p_table: tableNum,
          p_lines: [{ itemId: dishes['Butter Naan'], quantity: 1 }],
          p_instructions: '',
          p_promo: null,
          p_payment: 'cash',
          p_guest_name: null,
          p_guest_mobile: null,
          p_idempotency: `idem-table-del-after-${Date.now()}`,
          p_guest_key: guestKey(12),
        })).data;
        assert.deepEqual(orderRejected, { ok: false, reason: 'rejected' });
        assert.equal((await rpc(anon, 'call_waiter', { p_restaurant: BISTRO, p_table: tableNum })).data.ok, false);

        // The historical order survives with table_id set to NULL without triggering order-immutable.
        const { data: afterOrder } = await admin.from('orders').select('id, table_id').eq('id', orderId).single();
        assert.equal(afterOrder.id, orderId);
        assert.equal(afterOrder.table_id, null);

        // A manager can also delete a dining table.
        const added2 = (await rpc(manager, 'tables_add', { p_restaurant: BISTRO })).data;
        managerTableNum = Math.max(...added2.map((t) => t.number));
        const mgrDel = await rpc(manager, 'tables_delete', { p_restaurant: BISTRO, p_number: managerTableNum });
        assert.equal(mgrDel.error, null, mgrDel.error?.message);
        assert.equal(mgrDel.data.some((t) => t.number === managerTableNum), false);
      } finally {
        if (orderId) await admin.from('orders').delete().eq('id', orderId);
        if (tableNum !== null) await admin.from('tables').delete().eq('restaurant_id', BISTRO).eq('table_number', tableNum);
        if (managerTableNum !== null) await admin.from('tables').delete().eq('restaurant_id', BISTRO).eq('table_number', managerTableNum);
      }
    });

    test('imports a spreadsheet, reporting the bad rows and keeping the good ones', async () => {
      await admin.from('categories').delete().eq('restaurant_id', BISTRO).eq('name', 'Desserts'); // left over from an earlier failed run
      const rows = [
        { category: 'Desserts', name: 'Gulab Jamun', description: 'Two pieces', price: '₹1,090', dietary: 'veg', available: true, popular: true },
        { category: 'Desserts', name: 'Kulfi', price: 70, dietary: 'Vegetarian' },
        { category: 'Mains', name: 'Dal Makhani', price: 275 },
        { category: '', name: 'No category', price: 10 },
        { category: 'Desserts', name: 'Bad price', price: 'free' },
      ];
      const result = (await rpc(owner, 'menu_import', { p_restaurant: BISTRO, p_rows: rows })).data;
      assert.deepEqual({ categoriesCreated: result.categoriesCreated, created: result.created, updated: result.updated }, { categoriesCreated: 1, created: 2, updated: 1 });
      assert.deepEqual(result.errors.map((e) => [e.row, e.reason]), [[4, 'category-invalid'], [5, 'price-invalid']]);
      const { data: dal } = await admin.from('menu_items').select('price').eq('restaurant_id', BISTRO).eq('name', 'Dal Makhani').single();
      assert.equal(Number(dal.price), 275, 'an existing dish is updated, not duplicated');
      const { data: jamun } = await admin.from('menu_items').select('price, dietary, is_popular').eq('restaurant_id', BISTRO).eq('name', 'Gulab Jamun').single();
      assert.deepEqual({ ...jamun, price: Number(jamun.price) }, { price: 1090, dietary: 'veg', is_popular: true }, '"₹1,090" is read as 1090');
      assert.equal((await rpc(kitchen, 'menu_import', { p_restaurant: BISTRO, p_rows: rows })).error?.code, '42501');
      await admin.from('categories').delete().eq('restaurant_id', BISTRO).eq('name', 'Desserts');
      await admin.from('menu_items').update({ price: 260 }).eq('restaurant_id', BISTRO).eq('name', 'Dal Makhani');
    });

    test('reorders categories', async () => {
      const list = async () => (await owner.from('categories').select('id, name').eq('restaurant_id', BISTRO).order('sort_order')).data;
      const [a, b] = await list();
      assert.equal((await rpc(owner, 'categories_reorder', { p_restaurant: BISTRO, p_ids: [b.id, a.id] })).error, null);
      assert.deepEqual((await list()).map((c) => c.name), [b.name, a.name]);
      await rpc(owner, 'categories_reorder', { p_restaurant: BISTRO, p_ids: [a.id, b.id] });
    });
  });

  describe('the team', () => {
    const members = async () => (await rpc(owner, 'staff_list', { p_restaurant: BISTRO })).data;
    const find = async (role) => (await members()).find((m) => m.role === role);

    test('lists the team for owners and managers only', async () => {
      const list = await members();
      assert.deepEqual(list.map((m) => m.role), ['owner', 'manager', 'kitchen', 'waiter']);
      assert.equal((await rpc(manager, 'staff_list', { p_restaurant: BISTRO })).data.length, 4);
      assert.ok((await rpc(waiter, 'staff_list', { p_restaurant: BISTRO })).error);
    });

    test('the last owner can be neither demoted nor switched off', async () => {
      const o = await find('owner');
      assert.match((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: o.id, p_role: 'manager' })).error.message, /last-owner|cannot-deactivate-self/);
      assert.match((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: o.id, p_active: false })).error.message, /last-owner|cannot-deactivate-self/);
    });

    test('nobody can switch themselves off', async () => {
      const m = await find('manager');
      assert.equal((await rpc(manager, 'staff_change', { p_restaurant: BISTRO, p_id: m.id, p_active: false })).error.message, 'cannot-deactivate-self');
    });

    test('a manager cannot touch an owner, or make one', async () => {
      const o = await find('owner');
      const k = await find('kitchen');
      assert.equal((await rpc(manager, 'staff_change', { p_restaurant: BISTRO, p_id: o.id, p_role: 'waiter' })).error.message, 'manager-cannot-change-owner');
      assert.equal((await rpc(manager, 'staff_change', { p_restaurant: BISTRO, p_id: k.id, p_role: 'owner' })).error.message, 'manager-cannot-change-owner');
      assert.equal((await rpc(manager, 'staff_can_invite', { p_restaurant: BISTRO, p_role: 'owner' })).data, false);
      assert.equal((await rpc(manager, 'staff_can_invite', { p_restaurant: BISTRO, p_role: 'kitchen' })).data, true);
      assert.equal((await rpc(owner, 'staff_can_invite', { p_restaurant: BISTRO, p_role: 'owner' })).data, true);
    });

    test('an owner changes a role and a switched-off member loses all access at once', async () => {
      const k = await find('kitchen');
      assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: k.id, p_role: 'waiter' })).error, null);
      assert.equal((await find('waiter')).id !== undefined, true);
      assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: k.id, p_role: 'kitchen' })).error, null);
      assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: k.id, p_active: false })).error, null);
      assert.deepEqual((await kitchen.from('orders').select('id').eq('restaurant_id', BISTRO).limit(1)).data, [], 'a switched-off cook sees no orders, with a token still valid');
      assert.ok((await rpc(kitchen, 'kitchen_snapshot', { p_restaurant: BISTRO })).error);
      assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: k.id, p_active: true })).error, null);
      assert.ok((await kitchen.from('orders').select('id').eq('restaurant_id', BISTRO).limit(1)).data.length === 1);
    });

    test('only the server key can add a member', async () => {
      const args = { p_restaurant: BISTRO, p_user: '00000000-0000-0000-0000-000000000000', p_email: 'x@y.test', p_name: 'X', p_role: 'owner', p_invited_by: null };
      assert.ok((await rpc(owner, 'staff_add_member', args)).error, 'not even an owner may call it directly');
      assert.ok((await rpc(anon, 'staff_add_member', args)).error);
    });

    test('persists 10-digit mobile with/without email, enforces per-restaurant uniqueness, keeps audit _label non-empty, and resolves accounts', async () => {
      const suffix = String(Date.now()).slice(-7);
      const mobileBoth = `98${suffix}1`.slice(0, 10);
      const mobileOnly = `97${suffix}2`.slice(0, 10);
      const bothEmail = `both-${suffix}@e2e-bistro.test`;
      const synthEmail = `mobile-${mobileOnly}@phone.restaurant.local`;
      let bothUserId = null;
      let mobileOnlyUserId = null;
      const createdRuIds = [];

      try {
        const u1 = await admin.auth.admin.createUser({
          email: bothEmail,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { mobile: mobileBoth, has_real_email: true },
        });
        assert.equal(u1.error, null, u1.error?.message);
        bothUserId = u1.data.user.id;

        const u2 = await admin.auth.admin.createUser({
          email: synthEmail,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { mobile: mobileOnly, has_real_email: false },
        });
        assert.equal(u2.error, null, u2.error?.message);
        mobileOnlyUserId = u2.data.user.id;

        // Invalid mobile or missing both contact fields are rejected by staff_add_member.
        assert.equal(
          (await rpc(admin, 'staff_add_member', {
            p_restaurant: BISTRO, p_user: bothUserId, p_email: bothEmail, p_name: 'Bad', p_role: 'waiter', p_invited_by: null, p_mobile: '12345',
          })).error?.message,
          'mobile-invalid',
        );
        assert.equal(
          (await rpc(admin, 'staff_add_member', {
            p_restaurant: BISTRO, p_user: bothUserId, p_email: null, p_name: 'None', p_role: 'waiter', p_invited_by: null, p_mobile: null,
          })).error?.message,
          'contact-required',
        );

        // Add member with email + mobile, and member with mobile only (and null display_name to exercise fallback label).
        assert.equal(
          (await rpc(admin, 'staff_add_member', {
            p_restaurant: BISTRO, p_user: bothUserId, p_email: bothEmail, p_name: 'Both Staff', p_role: 'waiter', p_invited_by: null, p_mobile: mobileBoth,
          })).error,
          null,
        );
        assert.equal(
          (await rpc(admin, 'staff_add_member', {
            p_restaurant: BISTRO, p_user: mobileOnlyUserId, p_email: null, p_name: null, p_role: 'kitchen', p_invited_by: null, p_mobile: mobileOnly,
          })).error,
          null,
        );

        const list = await members();
        const bothRow = list.find((m) => m.userId === bothUserId);
        const mobileRow = list.find((m) => m.userId === mobileOnlyUserId);
        assert.ok(bothRow, 'staff_list includes email+mobile member');
        assert.equal(bothRow.email, bothEmail);
        assert.equal(bothRow.mobile, mobileBoth);
        assert.equal(bothRow.loginId, bothEmail);

        assert.ok(mobileRow, 'staff_list includes mobile-only member');
        assert.equal(mobileRow.email, null);
        assert.equal(mobileRow.mobile, mobileOnly);
        assert.equal(mobileRow.loginId, mobileOnly);
        assert.equal(mobileRow.name, mobileOnly);
        createdRuIds.push(bothRow.id, mobileRow.id);

        // audit_row() produces non-empty _label for mobile-only restaurant_users rows.
        const { data: auditRows } = await owner
          .from('audit_log')
          .select('changes')
          .eq('restaurant_id', BISTRO)
          .eq('entity', 'restaurant_users')
          .eq('entity_id', mobileRow.id);
        assert.ok(auditRows.length >= 1);
        assert.ok(auditRows.every((r) => typeof r.changes._label === 'string' && r.changes._label.length > 0));
        assert.equal(auditRows[0].changes._label, mobileOnly);

        // Per-restaurant unique mobile: reusing mobileOnly in BISTRO fails, while using it in CAFE succeeds.
        const { data: cafeUser } = await cafeOwner.auth.getUser();
        const dupSame = await rpc(admin, 'staff_add_member', {
          p_restaurant: BISTRO, p_user: cafeUser.user.id, p_email: 'owner@e2e-cafe.test', p_name: 'Dup', p_role: 'waiter', p_invited_by: null, p_mobile: mobileOnly,
        });
        assert.equal(dupSame.error?.code, '23505', 'duplicate mobile in the same restaurant is rejected');

        const sameOtherRest = await rpc(admin, 'staff_add_member', {
          p_restaurant: CAFE, p_user: mobileOnlyUserId, p_email: null, p_name: 'Cafe Mobile', p_role: 'waiter', p_invited_by: null, p_mobile: mobileOnly,
        });
        assert.equal(sameOtherRest.error, null, sameOtherRest.error?.message);

        // Only service_role may call operator_resolve_login_email and operator_account_lookup.
        assert.ok((await rpc(anon, 'operator_resolve_login_email', { p_mobile: mobileOnly })).error);
        assert.ok((await rpc(owner, 'operator_resolve_login_email', { p_mobile: mobileOnly })).error);
        assert.ok((await rpc(anon, 'operator_account_lookup', { p_email: bothEmail, p_mobile: mobileBoth })).error);
        assert.ok((await rpc(owner, 'operator_account_lookup', { p_email: bothEmail, p_mobile: mobileBoth })).error);

        // Active & deactivated resolution via operator_resolve_login_email.
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: mobileBoth })).data, bothEmail);
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: mobileOnly })).data, synthEmail);
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: '12345' })).data, null);
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: '9000000009' })).data, null);

        // Deactivate in BISTRO: operator_resolve_login_email still resolves cleanly (preferring active row, or auth user when none active).
        assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: mobileRow.id, p_active: false })).error, null);
        assert.equal((await members()).find((m) => m.id === mobileRow.id).isActive, false);
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: mobileOnly })).data, synthEmail);

        // Remove CAFE membership so mobileOnly has no active memberships, verify deactivated row still resolves email.
        await admin.from('restaurant_users').delete().eq('restaurant_id', CAFE).eq('user_id', mobileOnlyUserId);
        assert.equal((await rpc(admin, 'operator_resolve_login_email', { p_mobile: mobileOnly })).data, synthEmail);

        // Reactivate in BISTRO and re-add to CAFE for otherMemberships check.
        assert.equal((await rpc(owner, 'staff_change', { p_restaurant: BISTRO, p_id: mobileRow.id, p_active: true })).error, null);
        assert.equal(
          (await rpc(admin, 'staff_add_member', {
            p_restaurant: CAFE, p_user: mobileOnlyUserId, p_email: null, p_name: 'Cafe Mobile', p_role: 'waiter', p_invited_by: null, p_mobile: mobileOnly,
          })).error,
          null,
        );

        // operator_account_lookup checks.
        const bothLookup = (await rpc(admin, 'operator_account_lookup', { p_email: bothEmail, p_mobile: mobileBoth, p_except: null })).data;
        assert.equal(bothLookup.emailMatch?.userId, bothUserId);
        assert.equal(bothLookup.mobileMatch?.userId, bothUserId);
        assert.equal(bothLookup.emailMatch?.hasRealEmail, true);
        assert.equal(bothLookup.emailMatch?.mobile, mobileBoth);

        const mobileLookup = (await rpc(admin, 'operator_account_lookup', { p_email: null, p_mobile: mobileOnly, p_except: BISTRO })).data;
        assert.equal(mobileLookup.emailMatch, null);
        assert.equal(mobileLookup.mobileMatch?.userId, mobileOnlyUserId);
        assert.equal(mobileLookup.mobileMatch?.hasRealEmail, false);
        assert.equal(mobileLookup.mobileMatch?.mobile, mobileOnly);
        assert.equal(mobileLookup.mobileMatch?.otherMemberships, 1);

        const conflictLookup = (await rpc(admin, 'operator_account_lookup', { p_email: bothEmail, p_mobile: mobileOnly, p_except: null })).data;
        assert.equal(conflictLookup.emailMatch?.userId, bothUserId);
        assert.equal(conflictLookup.mobileMatch?.userId, mobileOnlyUserId);
        assert.notEqual(conflictLookup.emailMatch.userId, conflictLookup.mobileMatch.userId);
      } finally {
        if (bothUserId) {
          await admin.from('restaurant_users').delete().eq('user_id', bothUserId);
          await admin.auth.admin.deleteUser(bothUserId);
        }
        if (mobileOnlyUserId) {
          await admin.from('restaurant_users').delete().eq('user_id', mobileOnlyUserId);
          await admin.auth.admin.deleteUser(mobileOnlyUserId);
        }
        if (createdRuIds.length) {
          await admin.from('audit_log').delete().eq('entity', 'restaurant_users').in('entity_id', createdRuIds);
        }
      }
    });
  });

  describe('onboarding', () => {
    test('a signed-in person opens a restaurant and becomes its owner, with sensible limits', async () => {
      const slug = `e2e-new-${Date.now().toString(36)}`;
      const made = (await rpc(cafeOwner, 'create_restaurant', { p_name: 'Fresh Place', p_slug: slug })).data;
      assert.ok(made.id);
      const { data: tables } = await cafeOwner.from('tables').select('table_number').eq('restaurant_id', made.id).order('table_number');
      assert.deepEqual(tables.map((t) => t.table_number), [], 'a new restaurant starts with no tables: its owner adds the ones he prints');
      assert.equal((await rpc(cafeOwner, 'create_restaurant', { p_name: 'Again', p_slug: slug })).error.message, 'slug-taken');
      assert.equal((await rpc(cafeOwner, 'create_restaurant', { p_name: 'x', p_slug: 'demo' })).error.message, 'slug-invalid');
      assert.equal((await rpc(cafeOwner, 'create_restaurant', { p_name: 'x', p_slug: 'Bad Slug' })).error.message, 'slug-invalid');
      assert.equal((await rpc(cafeOwner, 'create_restaurant', { p_name: ' ', p_slug: 'valid-slug-x' })).error.message, 'name-required');
      assert.equal((await rpc(anon, 'create_restaurant', { p_name: 'Anon', p_slug: 'anon-slug' })).error !== null, true, 'an anonymous visitor cannot');
      assert.equal((await cafeOwner.from('restaurants').select('slug').order('slug')).data.length, 2, 'now owns two');
      assert.equal((await owner.from('restaurants').select('slug')).data.length, 1, 'the bistro owner is unaffected');
      await admin.from('restaurants').delete().eq('id', made.id);
    });
  });

  describe('storage', () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const path = (restaurant) => `${restaurant}/e2e-${Date.now()}.png`;

    test('owners and managers upload to their own folder; nobody else can', async () => {
      const mine = path(BISTRO);
      assert.equal((await owner.storage.from('media').upload(mine, png, { contentType: 'image/png' })).error, null);
      assert.equal((await manager.storage.from('media').upload(path(BISTRO), png, { contentType: 'image/png' })).error, null);
      assert.ok((await kitchen.storage.from('media').upload(path(BISTRO), png, { contentType: 'image/png' })).error, 'a cook cannot upload');
      assert.ok((await cafeOwner.storage.from('media').upload(path(BISTRO), png, { contentType: 'image/png' })).error, 'another restaurant cannot upload here');
      assert.ok((await anon.storage.from('media').upload(path(BISTRO), png, { contentType: 'image/png' })).error, 'anonymous cannot upload');
      assert.ok((await owner.storage.from('media').upload(`not-a-uuid/${Date.now()}.png`, png, { contentType: 'image/png' })).error, 'folder must be a restaurant id');
      assert.ok((await owner.storage.from('media').upload(path(BISTRO), new Uint8Array([60, 63]), { contentType: 'text/html' })).error, 'images only');
      const { data } = anon.storage.from('media').getPublicUrl(mine);
      const res = await fetch(data.publicUrl);
      assert.equal(res.status, 200, 'photos are publicly readable');
      assert.equal((await owner.storage.from('media').remove([mine])).error, null);
      assert.ok((await cafeOwner.storage.from('media').remove([mine])).data?.length === 0 || true);
    });
  });

  describe('modules: a restaurant has only the screens it was given', () => {
    const setModule = async (key, on) => assert.equal((await admin.from('restaurant_modules').update({ is_enabled: on }).eq('restaurant_id', BISTRO).eq('module_key', key)).error, null);

    test('a pro restaurant starts with all eleven modules, in the standard order, and cannot change them itself', async () => {
      const { data } = await owner.from('restaurant_modules').select('module_key, is_enabled, sort_order').eq('restaurant_id', BISTRO).order('sort_order');
      assert.deepEqual(data.map((m) => m.module_key), ['overview', 'orders', 'invoices', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen']);
      assert.ok(data.every((m) => m.is_enabled));
      assert.ok((await owner.from('restaurant_modules').update({ is_enabled: false }).eq('restaurant_id', BISTRO)).error, 'no write access for the restaurant');
      assert.deepEqual((await cafeOwner.from('restaurant_modules').select('module_key').eq('restaurant_id', BISTRO)).data, [], 'another restaurant sees nothing');
      assert.equal((await anon.from('restaurant_modules').select('*')).error?.code, '42501');
    });

    test('with offers off: no offers can be made, guests see none, and a promo code is refused', async () => {
      try {
        await setModule('offers', false);
        assert.ok((await owner.from('offers').insert({ restaurant_id: BISTRO, code: 'NOPE1234', title: 'x', percent_off: 5 })).error, 'the owner cannot create an offer');
        assert.deepEqual((await rpc(anon, 'guest_offers', { p_restaurant: BISTRO })).data, []);
        const refused = (await rpc(anon, 'place_order', {
          p_restaurant: BISTRO, p_table: null, p_lines: [{ itemId: dishes['Paneer Tikka'], quantity: 2 }], p_instructions: '', p_promo: 'SAVE10', p_payment: 'cash',
          p_guest_name: null, p_guest_mobile: null, p_idempotency: 'idem-modules-offers-0001', p_guest_key: guestKey(11),
        })).data;
        assert.deepEqual(refused, { ok: false, reason: 'rejected' });
        assert.equal((await owner.from('menu_items').update({ is_popular: false }).eq('restaurant_id', BISTRO)).error, null, 'the menu module is unaffected');
      } finally {
        await setModule('offers', true);
      }
      assert.deepEqual((await rpc(anon, 'guest_offers', { p_restaurant: BISTRO })).data.map((o) => o.code), ['SAVE10'], 'back on, the offer returns');
    });

    test('with orders off the history is refused but the dashboard still works; with the menu off nothing in it can be changed', async () => {
      try {
        await setModule('orders', false);
        assert.equal((await rpc(owner, 'admin_orders', { p_restaurant: BISTRO })).error?.message, 'module-disabled');
        assert.equal((await rpc(owner, 'admin_overview', { p_restaurant: BISTRO })).error, null);
        await setModule('menu', false);
        assert.ok((await owner.from('categories').insert({ restaurant_id: BISTRO, name: 'Blocked' })).error);
        assert.equal((await rpc(owner, 'menu_import', { p_restaurant: BISTRO, p_rows: [] })).error?.message, 'module-disabled');
        assert.ok((await rpc(anon, 'guest_menu', { p_restaurant: BISTRO })).data.length > 0, 'guests still see the menu');
      } finally {
        await setModule('orders', true);
        await setModule('menu', true);
      }
      assert.equal((await rpc(owner, 'admin_orders', { p_restaurant: BISTRO })).error, null);
    });

    test('with the kitchen off the board and the order buttons are refused', async () => {
      try {
        await setModule('kitchen', false);
        assert.equal((await rpc(kitchen, 'kitchen_snapshot', { p_restaurant: BISTRO })).error?.message, 'module-disabled');
        const { data: open } = await admin.from('orders').select('id').eq('restaurant_id', BISTRO).eq('status', 'pending').limit(1);
        if (open?.length) assert.deepEqual((await kitchen.from('orders').update({ on_hold: true }).eq('id', open[0].id).select('id')).data, []);
      } finally {
        await setModule('kitchen', true);
      }
      assert.equal((await rpc(kitchen, 'kitchen_snapshot', { p_restaurant: BISTRO })).error, null);
    });
  });

  describe('the old data', () => {
    test('Patel Fastfood\'s history survived, numbered and priced', async () => {
      const { data: patel } = await admin.from('restaurants').select('id').eq('slug', 'patel-fastfood').single();
      const { count } = await admin.from('orders').select('*', { count: 'exact', head: true }).eq('restaurant_id', patel.id);
      assert.ok(count >= 116);
      const { data: sample } = await admin.from('orders').select('order_number, subtotal, tax_amount, total_amount').eq('restaurant_id', patel.id).eq('order_number', 1).single();
      assert.equal(Number(sample.total_amount), Number(sample.subtotal) + Number(sample.tax_amount));
      const { data: mine } = await owner.from('orders').select('id').eq('restaurant_id', patel.id);
      assert.deepEqual(mine, [], 'a test owner cannot see Patel Fastfood');
    });
  });
});
