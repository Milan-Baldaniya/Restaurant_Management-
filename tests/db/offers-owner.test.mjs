// The owner's way of saving an offer, against the REAL database: the live adapter (src/lib/services/supabase/admin.ts) writes the offers table with the owner's own
// sign-in, through the rule-field helpers of src/lib/services/offer-fields.ts. This file does the same write the same way (the helpers are imported, not copied), then
// reads the offer back the way a guest's phone does (`guest_offers`) and orders against it, so the whole path owner -> row -> guest -> order is checked once for a
// percent offer, a buy-1-get-1 offer on a category, and an offer that is turned from automatic to code-only.
//   node --experimental-strip-types --no-warnings --test tests/db/offers-owner.test.mjs
// It runs in the isolated e2e-menu restaurant, with its own offer codes, and removes everything it made (offers, orders) even when a check fails.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { offerRuleFields, ruleColumns } from '../../src/lib/services/offer-fields.ts';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_MENU_ID: TENANT, E2E_PASSWORD: PASSWORD } = env;
const ready = Boolean(URL_ && ANON && SERVICE && TENANT && PASSWORD);
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
const guest = ready ? createClient(URL_, ANON, clientOptions) : null;
const owner = ready ? createClient(URL_, ANON, clientOptions) : null;
const admin = ready ? createClient(URL_, SERVICE, clientOptions) : null;

const stamp = Date.now().toString(36).toUpperCase();
const CODES = { percent: `OWP${stamp}`, bogo: `OWB${stamp}`, typed: `OWT${stamp}` };
const GUEST_PREFIX = `ow-guest-${stamp}-`;
let counter = 0;

/** The same row `offers.save` of the live adapter writes: the visible fields plus the rule columns. */
const rowOf = (offer) => ({
  restaurant_id: TENANT,
  code: offer.code,
  title: offer.title,
  description: '',
  translations: {},
  percent_off: offer.percentOff,
  min_subtotal: offer.minSubtotal ?? 0,
  max_discount: offer.maxDiscount ?? null,
  ...ruleColumns(offerRuleFields(offer, null)),
});

const place = async (lines, promo = null) => {
  counter += 1;
  const args = {
    p_restaurant: TENANT, p_table: null, p_lines: lines, p_instructions: '', p_promo: promo, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null,
    p_idempotency: `ow-${stamp}-${counter}`.padEnd(16, 'x'), p_guest_key: `${GUEST_PREFIX}${counter}`.padEnd(32, 'x'),
  };
  // A dropped connection under load is retried with the SAME idempotency key (a retry never makes a second order).
  for (let attempt = 1; ; attempt += 1) {
    const { data, error } = await guest.rpc('place_order', args);
    if (error && attempt < 4 && /fetch failed|ECONNRESET|socket|statement timeout/i.test(`${error.message} ${error.details}`)) continue;
    assert.equal(error, null, error?.message);
    return data;
  }
};

const liveOffer = async (code) => {
  const { data, error } = await guest.rpc('guest_offers', { p_restaurant: TENANT });
  assert.equal(error, null, error?.message);
  return data.find((o) => o.code === code);
};

describe('the owner saves offers the way the live back office does', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup)' }, () => {
  let category;
  let dish;

  const cleanOffers = async () => owner.from('offers').delete().eq('restaurant_id', TENANT).in('code', Object.values(CODES));

  before(async () => {
    const signedIn = await owner.auth.signInWithPassword({ email: 'owner@e2e-menu.test', password: PASSWORD });
    assert.equal(signedIn.error, null, signedIn.error?.message);
    // A priced dish of the tenant's own sample menu, with its category (read with the service key; nothing of it is changed).
    const dishes = (await admin.from('menu_items').select('id, category_id, price, name').eq('restaurant_id', TENANT).eq('is_available', true).eq('name', 'Butter Naan')).data;
    assert.ok(dishes?.length, 'the sample dish Butter Naan exists in e2e-menu');
    dish = dishes[0];
    category = dish.category_id;
    await cleanOffers();
  });

  after(async () => {
    await cleanOffers();
    await admin.from('orders').delete().eq('restaurant_id', TENANT).like('guest_key', `${GUEST_PREFIX}%`);
  });

  test('an automatic percent offer: saved by the owner, listed for the guest, applied without a code', async () => {
    const saved = await owner.from('offers').insert(rowOf({ code: CODES.percent, title: 'Owner percent', percentOff: 10, minSubtotal: 0, maxDiscount: null, kind: 'percent', autoApply: true }));
    assert.equal(saved.error, null, saved.error?.message);
    const listed = await liveOffer(CODES.percent);
    assert.ok(listed, 'the guest sees it');
    assert.equal(listed.kind, 'percent');
    assert.equal(listed.autoApply, true);
    assert.deepEqual(listed.scope, { type: 'all' });
    assert.ok(listed.createdAt, 'it carries when it was made');

    const placed = await place([{ itemId: dish.id, quantity: 2 }]);
    assert.equal(placed.ok, true);
    const subtotal = Number(dish.price) * 2;
    assert.equal(Number(placed.order.totals.subtotal), subtotal);
    assert.equal(Number(placed.order.totals.discount), subtotal / 10, 'ten percent, with no code typed');
    assert.equal(placed.order.promoCode, CODES.percent);
    assert.equal(placed.order.offer.auto, true);
    assert.equal(Number((subtotal - placed.order.totals.discount + Number(placed.order.totals.tax)).toFixed(2)), Number(placed.order.totals.total), 'subtotal - discount + tax = total');
    await cleanOffers();
  });

  test('buy 1 get 1 free on a category: the second unit is free, and a single unit is not', async () => {
    const saved = await owner.from('offers').insert(rowOf({ code: CODES.bogo, title: 'Owner buy one get one', percentOff: 100, kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'category', categoryId: category }, autoApply: true }));
    assert.equal(saved.error, null, saved.error?.message);
    const listed = await liveOffer(CODES.bogo);
    assert.equal(listed.kind, 'buy_get');
    assert.equal(listed.buyQty, 1);
    assert.equal(listed.getQty, 1);
    assert.deepEqual(listed.scope, { type: 'category', categoryId: category });

    const two = await place([{ itemId: dish.id, quantity: 2 }]);
    assert.equal(Number(two.order.totals.discount), Number(dish.price), 'one of the two units is free');
    assert.equal(two.order.offer.kind, 'buy_get');
    const one = await place([{ itemId: dish.id, quantity: 1 }]);
    assert.equal(Number(one.order.totals.discount), 0, 'one unit alone is not enough');
    assert.equal(one.order.offer, null);
    await cleanOffers();
  });

  test('the owner turns an automatic offer into a code-only one: it stops applying by itself and applies when typed', async () => {
    assert.equal((await owner.from('offers').insert(rowOf({ code: CODES.typed, title: 'Owner code', percentOff: 20, kind: 'percent', autoApply: true }))).error, null);
    const auto = await place([{ itemId: dish.id, quantity: 1 }]);
    assert.equal(Number(auto.order.totals.discount), Number(dish.price) / 5);

    // The edit, as `offers.save` makes it: the same code, the rule columns settled again with autoApply off.
    const edit = await owner.from('offers').update(ruleColumns(offerRuleFields({ kind: 'percent', autoApply: false }, null))).eq('restaurant_id', TENANT).eq('code', CODES.typed);
    assert.equal(edit.error, null, edit.error?.message);
    const plain = await place([{ itemId: dish.id, quantity: 1 }]);
    assert.equal(Number(plain.order.totals.discount), 0, 'no longer by itself');
    const typed = await place([{ itemId: dish.id, quantity: 1 }], CODES.typed);
    assert.equal(Number(typed.order.totals.discount), Number(dish.price) / 5, 'applies when the guest types the code');
    assert.equal(typed.order.offer.auto, false);
    await cleanOffers();
  });

  test('a buy-get offer without its counts is refused before the database, and the database refuses it too', async () => {
    assert.throws(() => offerRuleFields({ kind: 'buy_get', buyQty: null, getQty: 1, scope: { type: 'all' }, autoApply: true }, null), /offer-buy-get-invalid/);
    assert.throws(() => offerRuleFields({ kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'category', categoryId: '' }, autoApply: true }, null), /offer-scope-invalid/);
    // The same row written past the helper still cannot get in: the table's own check names it.
    const bad = await owner.from('offers').insert({ ...rowOf({ code: CODES.bogo, title: 'Bad', percentOff: 100, kind: 'percent', autoApply: true }), kind: 'buy_get', buy_qty: null, get_qty: null });
    assert.ok(bad.error, 'the database refuses a buy-get offer with no counts');
    assert.match(bad.error.message, /offers_buy_get_qty/);
  });
});
