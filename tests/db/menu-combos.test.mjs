// Combos made of the menu's own dishes, checked against the REAL database (the isolated e2e-menu restaurant, with its own dishes, offers and orders, all removed
// at the end): docs/menu/combo-spec.md, section 7, row by row.
//   node --experimental-strip-types --no-warnings --test tests/db/menu-combos.test.mjs
// What it proves: the links of a dish are checked when it is written (same restaurant, not itself, not a combo, not a dish that other combos use, a count of 1 to
// 10), `guest_menu` returns every linked choice with the dish's LIVE names, picture and availability and leaves unlisted dishes out, `place_order` prices a combo as
// its own price plus the chosen deltas and stores `itemId` and `qty` on the order line with the names as they were at order time, an unlisted dish cannot be
// ordered alone, a sold-out or deleted part is unavailable and never free, and a buy-X-get-Y offer on a dish does not count that dish inside a combo.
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
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_MENU_ID: TENANT, E2E_BISTRO_ID: OTHER } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && TENANT && OTHER);
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
const guest = ready ? createClient(URL_, ANON, clientOptions) : null;
const owner = ready ? createClient(URL_, ANON, clientOptions) : null;
const admin = ready ? createClient(URL_, SERVICE, clientOptions) : null;

const stamp = Date.now().toString(36);
const GUEST_PREFIX = `cb-guest-${stamp}-`;
let counter = 0;

const place = async (lines, promo = null) => {
  counter += 1;
  const args = {
    p_restaurant: TENANT, p_table: null, p_lines: lines, p_instructions: '', p_promo: promo, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null,
    p_idempotency: `cb-${stamp}-${counter}`.padEnd(16, 'x'), p_guest_key: `${GUEST_PREFIX}${counter}`.padEnd(32, 'x'),
  };
  // A call cut off by a dropped connection or the `anon` role's 3 s statement timeout is sent again with the SAME idempotency key (it was rolled back whole).
  for (let attempt = 1; ; attempt += 1) {
    const { data, error } = await guest.rpc('place_order', args);
    if (error && attempt < 4 && /fetch failed|ECONNRESET|socket|statement timeout/i.test(`${error.message} ${error.details}`)) continue;
    assert.equal(error, null, error?.message);
    return data;
  }
};

const menuItems = async () => {
  const { data, error } = await guest.rpc('guest_menu', { p_restaurant: TENANT });
  assert.equal(error, null, error?.message);
  return new Map(data.flatMap((category) => category.items).map((item) => [item.id, item]));
};

const choiceOf = (item, choiceId) => item.options.flatMap((group) => group.choices).find((choice) => choice.id === choiceId);

describe('combos made of the menu dishes, in the database', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup)' }, () => {
  let category;
  const made = []; // dish ids, parts last so a combo goes before the dishes it uses
  const offerCodes = [];
  let chips;
  let aloo;
  let veg;
  let cheese;
  let coke;
  let sprite;
  let combo;
  let otherRestaurantDish;

  const addDish = async (row) => {
    const { data, error } = await admin.from('menu_items').insert({ restaurant_id: TENANT, category_id: category, translations: {}, price: 50, ...row }).select('id').single();
    assert.equal(error, null, error?.message);
    made.unshift(data.id);
    return data.id;
  };
  const link = (id, dish, over = {}) => ({ id, name: { en: `cache ${id}` }, delta: 0, available: true, itemId: dish, ...over });
  const group = (id, name, kind, min, max, choices) => ({ id, name: { en: name }, kind, min, max, choices });
  const comboOptions = () => [
    group('incchips', 'Chips', 'single', 1, 1, [link('chipsch01', chips, { isDefault: true })]),
    group('burger01', 'Burger', 'single', 1, 1, [link('aloobu001', aloo), link('vegbu0001', veg), link('cheesebu01', cheese, { delta: 20 })]),
    group('drink001', 'Cold drink', 'single', 1, 1, [link('cokedr001', coke), link('spritedr01', sprite)]),
  ];
  const setAvailable = async (dish, value) => assert.equal((await admin.from('menu_items').update({ is_available: value }).eq('id', dish)).error, null);

  before(async () => {
    const signedIn = await owner.auth.signInWithPassword({ email: 'owner@e2e-menu.test', password: PASSWORD });
    assert.equal(signedIn.error, null, signedIn.error?.message);
    category = (await admin.from('categories').select('id').eq('restaurant_id', TENANT).limit(1).single()).data.id;
    otherRestaurantDish = (await admin.from('menu_items').select('id').eq('restaurant_id', OTHER).limit(1).single()).data.id;

    chips = await addDish({ name: `CB Chips ${stamp}`, price: 40, dietary: 'veg', is_listed: false });
    aloo = await addDish({ name: `CB Aloo burger ${stamp}`, price: 60, dietary: 'veg', translations: { hi: { name: 'आलू बर्गर' }, gu: { name: 'આલુ બર્ગર' } } });
    veg = await addDish({ name: `CB Veg burger ${stamp}`, price: 60, dietary: 'veg' });
    cheese = await addDish({ name: `CB Cheese burger ${stamp}`, price: 70, dietary: 'veg' });
    coke = await addDish({ name: `CB Coke ${stamp}`, price: 30, dietary: 'veg' });
    sprite = await addDish({ name: `CB Sprite ${stamp}`, price: 30, dietary: 'veg' });
    // The combo is written by the owner, through row-level security and the links trigger, as the back office does.
    const { data, error } = await owner.from('menu_items').insert({ restaurant_id: TENANT, category_id: category, name: `CB Burger combo ${stamp}`, price: 99, translations: {}, badges: ['combo'], options: comboOptions() }).select('id').single();
    assert.equal(error, null, error?.message);
    combo = data.id;
    made.unshift(combo);
  });

  after(async () => {
    await admin.from('orders').delete().eq('restaurant_id', TENANT).like('guest_key', `${GUEST_PREFIX}%`);
    if (offerCodes.length) await admin.from('offers').delete().eq('restaurant_id', TENANT).in('code', offerCodes);
    // Combos first (nothing stops a dish being deleted, but a clean order keeps the log tidy).
    for (const id of made) await admin.from('menu_items').delete().eq('id', id);
  });

  describe('the links are checked when a dish is written (row 7, 8)', () => {
    const tryCombo = async (options, over = {}) => owner.from('menu_items').insert({ restaurant_id: TENANT, category_id: category, name: `CB bad ${stamp}-${Math.random()}`, price: 10, translations: {}, options, ...over });

    test('a dish of another restaurant, a dish that is not there and a count outside 1 to 10 are refused', async () => {
      const bad = await tryCombo([group('badgrp001', 'X', 'single', 1, 1, [link('badch0001', otherRestaurantDish)])]);
      assert.match(bad.error?.message ?? '', /menu-link-missing/);
      const ghost = await tryCombo([group('badgrp002', 'X', 'single', 1, 1, [link('badch0002', '00000000-0000-4000-8000-000000000000')])]);
      assert.match(ghost.error?.message ?? '', /menu-link-missing/);
      const eleven = await tryCombo([group('badgrp003', 'X', 'single', 1, 1, [link('badch0003', coke, { qty: 11 })])]);
      assert.match(eleven.error?.message ?? '', /menu_items_options_valid/);
      const zero = await tryCombo([group('badgrp004', 'X', 'single', 1, 1, [link('badch0004', coke, { qty: 0 })])]);
      assert.match(zero.error?.message ?? '', /menu_items_options_valid/);
      const typedQty = await tryCombo([group('badgrp005', 'X', 'single', 1, 1, [{ id: 'badch0005', name: { en: 'Typed' }, delta: 0, available: true, qty: 2 }])]);
      assert.match(typedQty.error?.message ?? '', /menu_items_options_valid/, 'a count means nothing without a link');
      const notUuid = await tryCombo([group('badgrp006', 'X', 'single', 1, 1, [link('badch0006', 'not-a-dish')])]);
      // The trigger runs before the CHECK, so it names a link that is not a dish first; either way the write is refused.
      assert.match(notUuid.error?.message ?? '', /menu-link-missing|menu_items_options_valid/);
    });

    test('a dish cannot contain itself, another combo, or become a combo while another combo uses it', async () => {
      const self = await owner.from('menu_items').update({ options: [group('selfgrp01', 'X', 'single', 1, 1, [link('selfch001', coke)])] }).eq('id', coke);
      assert.match(self.error?.message ?? '', /menu-link-used/, 'Coke is part of the burger combo, so it cannot become a combo (row 8)');
      const nested = await tryCombo([group('nestgrp01', 'X', 'single', 1, 1, [link('nestch001', combo)])]);
      assert.match(nested.error?.message ?? '', /menu-link-nested/, 'a combo cannot contain a combo');
      const own = await owner.from('menu_items').update({ options: [group('owngrp001', 'X', 'single', 1, 1, [link('ownch0001', combo)])] }).eq('id', combo);
      assert.match(own.error?.message ?? '', /menu-link-self/);
    });
  });

  describe('what the guest menu returns (row 3, 5, 6)', () => {
    test('a linked choice carries the dish live names, picture mark, count and availability; an unlisted dish is not on the menu', async () => {
      const items = await menuItems();
      assert.equal(items.has(chips), false, 'Chips is unlisted: not in the guest menu (row 5)');
      assert.equal(items.has(combo), true);
      const burger = choiceOf(items.get(combo), 'aloobu001');
      assert.equal(burger.itemId, aloo);
      assert.equal(burger.name.en, `CB Aloo burger ${stamp}`, 'the name is the dish name, not the cache');
      assert.equal(burger.name.hi, 'आलू बर्गर', 'Hindi and Gujarati come with the dish');
      assert.equal(burger.name.gu, 'આલુ બર્ગર');
      assert.equal(burger.dietary, 'veg');
      assert.equal(burger.qty, 1);
      assert.equal(burger.available, true);
      const included = choiceOf(items.get(combo), 'chipsch01');
      assert.equal(included.available, true, 'an unlisted dish can still be a part');
      assert.equal(included.name.en, `CB Chips ${stamp}`);
      assert.equal(choiceOf(items.get(combo), 'cheesebu01').delta, 20);
    });

    test('a renamed dish is renamed in the combo at once, and an order placed before keeps the old name (row 6)', async () => {
      const before = await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'vegbu0001', 'cokedr001'] }]);
      assert.equal(before.ok, true, JSON.stringify(before));
      const snapshotName = before.order.lines[0].options.find((o) => o.choiceId === 'vegbu0001').choiceName.en;
      assert.equal(snapshotName, `CB Veg burger ${stamp}`);
      assert.equal((await admin.from('menu_items').update({ name: `CB Veggie burger ${stamp}` }).eq('id', veg)).error, null);
      const items = await menuItems();
      assert.equal(choiceOf(items.get(combo), 'vegbu0001').name.en, `CB Veggie burger ${stamp}`);
      const stored = (await admin.from('order_items').select('options').eq('order_id', before.order.id).single()).data;
      assert.equal(stored.options.find((o) => o.choiceId === 'vegbu0001').choiceName.en, `CB Veg burger ${stamp}`, 'the order keeps what the guest saw');
      assert.equal((await admin.from('menu_items').update({ name: `CB Veg burger ${stamp}` }).eq('id', veg)).error, null);
    });
  });

  describe('ordering a combo (row 1, 2, 3, 4, 5, 13)', () => {
    test('the bill is the combo price plus the deltas, and the snapshot names every part with itemId and qty', async () => {
      const plain = await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'cokedr001'] }]);
      assert.equal(plain.ok, true, JSON.stringify(plain));
      assert.equal(Number(plain.order.totals.subtotal), 99);
      const line = plain.order.lines[0];
      assert.equal(Number(line.price), 99);
      assert.deepEqual(line.options.map((o) => [o.choiceId, o.itemId, o.qty]), [['chipsch01', chips, 1], ['aloobu001', aloo, 1], ['cokedr001', coke, 1]]);
      assert.equal(line.options[1].choiceName.hi, 'आलू बर्गर');

      const cheesy = await place([{ itemId: combo, quantity: 2, options: ['chipsch01', 'cheesebu01', 'spritedr01'] }]);
      assert.equal(Number(cheesy.order.totals.subtotal), 238, '2 x (99 + 20)');
    });

    test('a sold-out choice is unavailable, the other choice of its group still orders, and a missing part is unavailable (row 3)', async () => {
      await setAvailable(coke, false);
      try {
        const items = await menuItems();
        assert.equal(choiceOf(items.get(combo), 'cokedr001').available, false);
        assert.equal(choiceOf(items.get(combo), 'spritedr01').available, true);
        assert.equal(items.get(combo).isAvailable, true, 'the combo itself stays on sale while Sprite is there');
        assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'cokedr001'] }])).reason, 'unavailable');
        assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'spritedr01'] }])).ok, true);
      } finally {
        await setAvailable(coke, true);
      }
      assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001'] }])).reason, 'unavailable', 'a required group left empty');
    });

    test('when the only choice of a required group is sold out, the combo cannot be ordered (row 4)', async () => {
      await setAvailable(chips, false);
      try {
        const items = await menuItems();
        assert.equal(choiceOf(items.get(combo), 'chipsch01').available, false);
        assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'cokedr001'] }])).reason, 'unavailable');
        assert.equal((await place([{ itemId: combo, quantity: 1, options: ['aloobu001', 'cokedr001'] }])).reason, 'unavailable');
      } finally {
        await setAvailable(chips, true);
      }
    });

    test('an unlisted dish cannot be ordered on its own, and the old payload still works (row 5, 13)', async () => {
      assert.equal((await place([{ itemId: chips, quantity: 1 }])).reason, 'unavailable');
      const plainOrder = await place([{ itemId: coke, quantity: 2 }]);
      assert.equal(plainOrder.ok, true);
      assert.equal(Number(plainOrder.order.totals.subtotal), 60);
      assert.deepEqual(plainOrder.order.lines[0].options, []);
    });

    test('a choice that is not part of the combo, or two of a single group, is rejected', async () => {
      assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'cokedr001', 'notachoice1'] }])).reason, 'rejected');
      assert.equal((await place([{ itemId: combo, quantity: 1, options: ['chipsch01', 'aloobu001', 'vegbu0001', 'cokedr001'] }])).reason, 'rejected');
    });
  });

  describe('counts and offers (row 10, 12)', () => {
    test('a count of 2 on a part is carried on the order line', async () => {
      const roti = await addDish({ name: `CB Roti ${stamp}`, price: 10, dietary: 'veg' });
      const thali = await owner.from('menu_items').insert({ restaurant_id: TENANT, category_id: category, name: `CB Thali ${stamp}`, price: 120, translations: {}, badges: ['thali'], options: [group('rotigrp01', 'Roti', 'single', 1, 1, [link('rotich001', roti, { qty: 2, isDefault: true })])] }).select('id').single();
      assert.equal(thali.error, null, thali.error?.message);
      made.unshift(thali.data.id);
      const order = await place([{ itemId: thali.data.id, quantity: 3, options: ['rotich001'] }]);
      assert.equal(order.ok, true, JSON.stringify(order));
      assert.deepEqual(order.order.lines[0].options.map((o) => [o.itemId, o.qty]), [[roti, 2]]);
      assert.equal(Number(order.order.totals.subtotal), 360);
    });

    test('a buy-1-get-1 offer on a dish does not count that dish inside a combo, and does count it alone', async () => {
      const code = `CBO${stamp}`.toUpperCase().slice(0, 16);
      offerCodes.push(code);
      const inserted = await admin.from('offers').insert({
        restaurant_id: TENANT, code, title: 'CB aloo bogo', description: '', kind: 'buy_get', buy_qty: 1, get_qty: 1, percent_off: 100, scope_kind: 'items', scope_item_ids: [aloo], auto_apply: true,
      });
      assert.equal(inserted.error, null, inserted.error?.message);
      const inCombo = await place([{ itemId: combo, quantity: 2, options: ['chipsch01', 'aloobu001', 'cokedr001'] }]);
      assert.equal(Number(inCombo.order.totals.discount), 0, 'two aloo burgers inside combos are not eligible units (row 12)');
      assert.equal(inCombo.order.offer, null);
      const alone = await place([{ itemId: aloo, quantity: 2 }]);
      assert.equal(Number(alone.order.totals.discount), 60, 'the control: two aloo burgers sold alone give one free');
      assert.equal(alone.order.offer.kind, 'buy_get');
    });
  });

  describe('a part that is gone is never free (row 9)', () => {
    test('a deleted dish leaves its choice unavailable, and the rest of the combo works', async () => {
      const temp = await addDish({ name: `CB Temp ${stamp}`, price: 20, dietary: 'veg' });
      const made2 = await owner.from('menu_items').insert({
        restaurant_id: TENANT, category_id: category, name: `CB Temp combo ${stamp}`, price: 50, translations: {},
        options: [group('tempgrp01', 'Pick', 'single', 1, 1, [link('tempch0001', temp), link('tempch0002', sprite)])],
      }).select('id').single();
      assert.equal(made2.error, null, made2.error?.message);
      made.unshift(made2.data.id);
      assert.equal((await admin.from('menu_items').delete().eq('id', temp)).error, null, 'the database does not stop a dish being deleted');
      const items = await menuItems();
      const gone = choiceOf(items.get(made2.data.id), 'tempch0001');
      assert.equal(gone.available, false, 'its choice is unavailable');
      assert.equal(gone.name.en, 'cache tempch0001', 'with only the cached name left to show');
      assert.equal((await place([{ itemId: made2.data.id, quantity: 1, options: ['tempch0001'] }])).reason, 'unavailable');
      assert.equal((await place([{ itemId: made2.data.id, quantity: 1, options: ['tempch0002'] }])).ok, true);
    });
  });
});
