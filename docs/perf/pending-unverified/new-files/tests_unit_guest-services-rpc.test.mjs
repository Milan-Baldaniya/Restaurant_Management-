// guest-rpc.ts is a plain fetch to PostgREST. It must call the right URL with the right headers and body for each guest function, and map results and
// errors the way callRpc (supabase/rpc.ts, via postgrest-js) does.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-for-test';
const store = new Map();
globalThis.window = {
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k) },
  crypto: globalThis.crypto,
  addEventListener() {},
  removeEventListener() {},
};
registerAtAlias();
const { guestRpc } = await import('../../src/lib/services/guest-rpc.ts');
const { getGuestServices, guestDetailsRequired } = await import('../../src/lib/services/guest.ts');
const { ServiceError } = await import('../../src/lib/services/service-error.ts');
const { demoServices } = await import('../../src/lib/services/demo-facade.ts');

const calls = [];
let reply = () => new Response('null', { status: 200 });
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  return reply();
};
beforeEach(() => {
  calls.length = 0;
  reply = () => new Response('null', { status: 200 });
});

const restaurant = { id: 'r1', slug: 'x' };
const line = { key: 'k', itemId: 'd1', quantity: 2, options: [], name: 'x', unitPrice: 1, imageUrl: null, dietary: null };

test('a call is one POST with apikey, bearer anon key, JSON content type and the args as the body', async () => {
  reply = () => new Response(JSON.stringify([{ id: 'c1' }]), { status: 200 });
  const data = await guestRpc('guest_menu', { p_restaurant: 'r1' });
  assert.deepEqual(data, [{ id: 'c1' }]);
  assert.equal(calls[0].url, 'https://example.supabase.co/rest/v1/rpc/guest_menu');
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(calls[0].init.headers, { apikey: 'anon-key-for-test', Authorization: 'Bearer anon-key-for-test', 'Content-Type': 'application/json' });
  assert.deepEqual(JSON.parse(calls[0].init.body), { p_restaurant: 'r1' });
});

test('each guest method calls its database function with the arguments supabase/index.ts sends', async () => {
  const live = getGuestServices('some-live-restaurant');
  reply = () => new Response(JSON.stringify({ status: 'ok', restaurant }), { status: 200 });
  await live.menu.resolveEntry('x', '3', 'tok');
  reply = () => new Response('[]', { status: 200 });
  await live.menu.getMenu('r1');
  await live.menu.getOffers('r1');
  await live.orders.listOrders(restaurant, [{ id: 'o1' }, { id: 'o2' }]);
  reply = () => new Response(JSON.stringify({ ok: true }), { status: 200 });
  await live.waiter.call(restaurant, { number: 4 });
  reply = () => new Response(JSON.stringify({ ok: false, reason: 'unavailable' }), { status: 200 });
  const placed = await live.orders.placeOrder({
    restaurant, table: { number: 4 }, lines: [line], instructions: 'less spicy', offer: null, paymentMethod: 'cash', guest: { name: 'A', mobile: '9' }, idempotencyKey: 'idem-1',
  });
  assert.deepEqual(placed, { ok: false, reason: 'unavailable' });

  assert.deepEqual(calls.map((c) => c.url.split('/rpc/')[1]), ['guest_entry', 'guest_menu', 'guest_offers', 'guest_orders', 'call_waiter', 'place_order']);
  assert.deepEqual(JSON.parse(calls[0].init.body), { p_slug: 'x', p_table: 3, p_token: 'tok' });
  assert.deepEqual(JSON.parse(calls[1].init.body), { p_restaurant: 'r1' });
  assert.deepEqual(JSON.parse(calls[2].init.body), { p_restaurant: 'r1' });
  const orders = JSON.parse(calls[3].init.body);
  assert.deepEqual([orders.p_restaurant, orders.p_ids], ['r1', ['o1', 'o2']]);
  assert.equal(typeof orders.p_guest_key, 'string');
  assert.deepEqual(JSON.parse(calls[4].init.body), { p_restaurant: 'r1', p_table: 4 });
  const place = JSON.parse(calls[5].init.body);
  assert.deepEqual(Object.keys(place).sort(), ['p_guest_key', 'p_guest_mobile', 'p_guest_name', 'p_idempotency', 'p_instructions', 'p_lines', 'p_payment', 'p_promo', 'p_restaurant', 'p_table']);
  assert.equal(place.p_restaurant, 'r1');
  assert.equal(place.p_table, 4);
  assert.equal(place.p_idempotency, 'idem-1');
  assert.equal(place.p_payment, 'cash');
  assert.equal(place.p_guest_name, 'A');
});

test('errors: a PostgREST error body becomes ServiceError(message, code); a text body is the message', async () => {
  reply = () => new Response(JSON.stringify({ code: 'P0001', message: 'slug-taken', details: null, hint: null }), { status: 400 });
  await assert.rejects(guestRpc('x'), (e) => e instanceof ServiceError && e.message === 'slug-taken' && e.code === 'P0001' && e.name === 'ServiceError');
  reply = () => new Response(JSON.stringify({ message: 'no code' }), { status: 400 });
  await assert.rejects(guestRpc('x'), (e) => e.message === 'no code' && e.code === null);
  reply = () => new Response('Bad gateway', { status: 502 });
  await assert.rejects(guestRpc('x'), (e) => e.message === 'Bad gateway' && e.code === null);
});

test('an empty 404 is no data, an array on a 404 is [], an empty 2xx is null, a 2xx that is not JSON is an error', async () => {
  reply = () => new Response('', { status: 404 });
  assert.equal(await guestRpc('x'), null);
  reply = () => new Response('[]', { status: 404 });
  assert.deepEqual(await guestRpc('x'), []);
  reply = () => new Response('', { status: 200 });
  assert.equal(await guestRpc('x'), null);
  reply = () => new Response('not json', { status: 200 });
  await assert.rejects(guestRpc('x'), (e) => e.message === 'not json' && e.code === null);
});

test('a network failure is ServiceError("<Name>: <message>", ""); place_order and call_waiter turn any failure into reason network', async () => {
  reply = () => {
    throw new TypeError('Failed to fetch');
  };
  await assert.rejects(guestRpc('x'), (e) => e.message === 'TypeError: Failed to fetch' && e.code === '');
  const live = getGuestServices('some-live-restaurant');
  assert.deepEqual(await live.waiter.call(restaurant, { number: 1 }), { ok: false, reason: 'network' });
  const input = { restaurant, table: null, lines: [line], instructions: '', offer: null, paymentMethod: 'cash', guest: null, idempotencyKey: 'i' };
  assert.deepEqual(await live.orders.placeOrder(input), { ok: false, reason: 'network' });
  assert.deepEqual(await live.orders.placeOrder({ ...input, lines: [] }), { ok: false, reason: 'empty' });
  await assert.rejects(live.menu.getMenu('r1'), (e) => e.message === 'TypeError: Failed to fetch');
});

test('demo slugs use the demo facade, other slugs the live adapter; guestDetailsRequired keeps its answer', () => {
  assert.equal(getGuestServices('demo'), demoServices);
  assert.notEqual(getGuestServices('raju'), demoServices);
  assert.equal(getGuestServices('raju'), getGuestServices('another'));
  assert.equal(guestDetailsRequired('raju'), false);
  assert.equal(guestDetailsRequired('demo'), false);
});
