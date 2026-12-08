// Dish options, tags and the order line, checked against the REAL database (the isolated e2e-bistro restaurant).
//   node scripts/tenants.mjs e2e-setup bistro cafe i18n platform && node --experimental-strip-types --no-warnings --test tests/db/menu-options.test.mjs
// What it proves: the validators refuse bad options and tags (also for an owner writing through row-level security), guest_menu returns options and
// badges, place_order prices the choices on the server (ignoring anything the client claims), merges and splits lines the way the spec says, refuses
// unknown / other-restaurant / too many / sold-out / missing-required choices with the right reason, still works for the old payload, keeps the plan
// and offers-module refusals, and that `app.resolve_options` equals the BLIND ORACLE (tests/oracle/offer-oracle.mjs, written from
// docs/menu/offer-rules-spec.md alone) on hundreds of random dishes and choice sets.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { resolveLine as oracleResolve } from '../oracle/offer-oracle.mjs';
import { sql } from '../../scripts/lib/management-api.mjs';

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
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, clientOptions) : null;
const admin = ready ? createClient(URL_, SERVICE, clientOptions) : null;

async function signIn(email) {
  const client = createClient(URL_, ANON, clientOptions);
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return client;
}

let counter = 0;
const stamp = Date.now().toString(36);
const place = async (lines, restaurant = BISTRO) => {
  counter += 1;
  const { data, error } = await anon.rpc('place_order', {
    p_restaurant: restaurant, p_table: null, p_lines: lines, p_instructions: '', p_promo: null, p_payment: 'cash', p_guest_name: null, p_guest_mobile: null,
    p_idempotency: `mo-${stamp}-${counter}`.padEnd(16, 'x'), p_guest_key: `mo-guest-${stamp}-${counter}`.padEnd(32, 'x'),
  });
  assert.equal(error, null, error?.message);
  return data;
};

// ---- A dish with a required size group (one sold-out choice) and an extras group -------------------------------------------------------------------------
const SIZE = {
  id: 'size0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1,
  choices: [
    { id: 'reg00001', name: { en: 'Regular' }, delta: 0, available: true, default: true },
    { id: 'large001', name: { en: 'Large', hi: 'बड़ा' }, delta: 30, available: true },
    { id: 'jumbo001', name: { en: 'Jumbo' }, delta: 60, available: false },
  ],
};
const EXTRAS = {
  id: 'xtra0001', name: { en: 'Extras' }, kind: 'multi', min: 0, max: 2,
  choices: [
    { id: 'butter01', name: { en: 'Extra butter' }, delta: 10, available: true },
    { id: 'cheese01', name: { en: 'Extra cheese' }, delta: 20, available: true },
    { id: 'chutney1', name: { en: 'Extra chutney' }, delta: 5, available: true },
  ],
};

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

describe('dish options in the database', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup)' }, () => {
  let owner;
  let category;
  let cafeCategory;
  let burger; // id of the dish with options
  let plain; // id of a dish without options
  const made = [];

  const addDish = async (row, client = admin, restaurant = BISTRO, categoryId = category) => {
    const { data, error } = await client.from('menu_items').insert({ restaurant_id: restaurant, category_id: categoryId, name: `MO ${stamp} ${made.length}`, price: 100, translations: {}, ...row }).select('id').single();
    if (data) made.push(data.id);
    return { data, error };
  };

  before(async () => {
    owner = await signIn('owner@e2e-bistro.test');
    category = (await admin.from('categories').select('id').eq('restaurant_id', BISTRO).limit(1).single()).data.id;
    cafeCategory = (await admin.from('categories').select('id').eq('restaurant_id', CAFE).limit(1)).data?.[0]?.id;
    if (!cafeCategory) cafeCategory = (await admin.from('categories').insert({ restaurant_id: CAFE, name: 'MO cafe', sort_order: 99 }).select('id').single()).data.id;
    burger = (await addDish({ name: `MO Burger ${stamp}`, price: 100, options: [SIZE, EXTRAS], badges: ['best_seller', 'new'] })).data.id;
    plain = (await addDish({ name: `MO Plain ${stamp}`, price: 70 })).data.id;
  });

  after(async () => {
    if (made.length) await admin.from('menu_items').delete().in('id', made);
  });

  describe('the validators', () => {
    const bad = async (options, badges) => (await addDish({ ...(options ? { options } : {}), ...(badges ? { badges } : {}) }, owner)).error;
    test('an owner can save good options and tags, and they come back unchanged', async () => {
      const { data, error } = await addDish({ options: [SIZE, EXTRAS], badges: ['chef_special', 'thali'] }, owner);
      assert.equal(error, null, error?.message);
      const row = (await admin.from('menu_items').select('options, badges').eq('id', data.id).single()).data;
      assert.deepEqual(row.options, [SIZE, EXTRAS]);
      assert.deepEqual(row.badges, ['chef_special', 'thali']);
    });

    test('bad options are refused (also through row-level security)', async () => {
      assert.ok(await bad([{ ...SIZE, max: 2 }]), 'a single group with max 2');
      assert.ok(await bad([{ ...EXTRAS, min: 3, max: 2 }]), 'min above max');
      assert.ok(await bad([{ ...EXTRAS, max: 9 }]), 'max above the number of choices');
      assert.ok(await bad([{ ...SIZE, id: 'Size' }]), 'an id with capitals');
      assert.ok(await bad([SIZE, { ...EXTRAS, id: 'size0001' }]), 'a duplicate id');
      assert.ok(await bad([{ ...SIZE, choices: [] }]), 'no choices');
      assert.ok(await bad([{ ...SIZE, name: { en: '  ' } }]), 'an empty English name');
      assert.ok(await bad([{ ...SIZE, choices: [{ ...SIZE.choices[0], delta: -1 }, SIZE.choices[1]] }]), 'a negative delta');
      assert.ok(await bad([{ ...SIZE, choices: [{ ...SIZE.choices[0], delta: 10001 }, SIZE.choices[1]] }]), 'a delta above the limit');
      assert.ok(await bad([{ ...SIZE, choices: [{ ...SIZE.choices[0], delta: 1.005 }, SIZE.choices[1]] }]), 'a delta with 3 decimals');
      assert.ok(await bad([{ ...SIZE, choices: [{ ...SIZE.choices[0], available: 'yes' }, SIZE.choices[1]] }]), 'available must be a boolean');
      assert.ok(await bad({ not: 'a list' }), 'not an array');
      assert.ok(await bad(Array.from({ length: 9 }, (_, i) => ({ ...EXTRAS, id: `grp0000${i}`, choices: EXTRAS.choices.map((c) => ({ ...c, id: `c${i}${c.id}`.slice(0, 12) })) }))), 'nine groups');
    });

    test('bad tags are refused', async () => {
      assert.ok(await bad(null, ['not_a_tag']));
      assert.ok(await bad(null, ['new', 'new']), 'a repeated tag');
      assert.ok(await bad(null, ['new', 'combo', 'thali', 'must_try']), 'four tags');
    });

    test('the order line snapshot must be a list', async () => {
      const row = (await admin.from('order_items').select('id').limit(1)).data?.[0];
      if (row) assert.ok((await admin.from('order_items').update({ options: { x: 1 } }).eq('id', row.id)).error);
    });
  });

  describe('what a guest reads', () => {
    test('guest_menu returns the options and the badges of a dish', async () => {
      const menu = (await anon.rpc('guest_menu', { p_restaurant: BISTRO })).data;
      const dish = menu.flatMap((c) => c.items).find((i) => i.id === burger);
      assert.deepEqual(dish.options, [SIZE, EXTRAS]);
      assert.deepEqual(dish.badges, ['best_seller', 'new']);
      const other = menu.flatMap((c) => c.items).find((i) => i.id === plain);
      assert.deepEqual(other.options, []);
      assert.deepEqual(other.badges, []);
    });
  });

  describe('placing an order with options', () => {
    test('the server prices the choices and returns the snapshot', async () => {
      const result = await place([{ itemId: burger, quantity: 2, options: ['large001', 'butter01', 'cheese01'], price: 1 }]); // a forged price is not read
      assert.equal(result.ok, true, JSON.stringify(result));
      const line = result.order.lines[0];
      assert.equal(line.price, 160, 'unit = 100 + 30 + 10 + 20');
      assert.equal(line.quantity, 2);
      assert.equal(line.menuItemId, burger);
      assert.deepEqual(line.options.map((o) => [o.groupId, o.choiceId, o.delta]), [['size0001', 'large001', 30], ['xtra0001', 'butter01', 10], ['xtra0001', 'cheese01', 20]]);
      assert.equal(line.options[0].choiceName.hi, 'बड़ा');
      assert.equal(result.order.totals.subtotal, 320);
      const t = result.order.totals;
      assert.equal(Math.round((t.subtotal - t.discount + t.tax) * 100), Math.round(t.total * 100), 'subtotal - discount + tax = total');
    });

    test('the same dish and choices merge; other choices are another line; the snapshot follows the menu order', async () => {
      const result = await place([
        { itemId: burger, quantity: 1, options: ['reg00001'] },
        { itemId: burger, quantity: 2, options: ['reg00001'] },
        { itemId: burger, quantity: 1, options: ['cheese01', 'large001'] },
        { itemId: plain, quantity: 1 },
      ]);
      assert.equal(result.ok, true, JSON.stringify(result));
      const lines = result.order.lines;
      assert.equal(lines.length, 3);
      assert.deepEqual(lines.map((l) => [l.quantity, l.price]), [[3, 100], [1, 150], [1, 70]]);
      assert.deepEqual(lines[1].options.map((o) => o.choiceId), ['large001', 'cheese01'], 'menu order, not the order sent');
      assert.equal(result.order.totals.subtotal, 300 + 150 + 70);
      assert.equal(new Set(lines.map((l) => l.itemId)).size, 3, 'every line has its own id (the kitchen checklist key)');
    });

    test('a duplicated choice id counts once', async () => {
      const result = await place([{ itemId: burger, quantity: 1, options: ['large001', 'large001'] }]);
      assert.equal(result.ok, true);
      assert.equal(result.order.lines[0].price, 130);
      assert.equal(result.order.lines[0].options.length, 1);
    });

    test('refusals carry the reason of the spec', async () => {
      const reason = async (options, dish = burger) => (await place([{ itemId: dish, quantity: 1, options }])).reason;
      assert.equal(await reason(['nope0001']), 'rejected', 'an unknown choice');
      assert.equal(await reason(['large001', 'nope0001']), 'rejected');
      assert.equal(await reason(['large001', 'reg00001']), 'rejected', 'two choices in a single group');
      assert.equal(await reason(['reg00001', 'butter01', 'cheese01', 'chutney1']), 'rejected', 'more than max in a multi group');
      assert.equal(await reason(['jumbo001']), 'unavailable', 'a sold-out choice');
      assert.equal(await reason(['jumbo001', 'nope0001']), 'rejected', 'unknown outranks sold-out');
      assert.equal(await reason([]), 'unavailable', 'the required size is missing (a stale cart)');
      assert.equal(await reason(['whatever'], plain), 'rejected', 'a dish without options takes no choices');
      const cafeDish = (await addDish({ options: [{ ...SIZE, id: 'cafesize1', choices: SIZE.choices.map((c) => ({ ...c, id: `cafe${c.id}`.slice(0, 12) })) }] }, admin, CAFE, cafeCategory)).data.id;
      assert.equal(await reason(['cafereg00001'.slice(0, 12)]), 'rejected', 'a choice of another restaurant is unknown here');
      assert.ok(cafeDish);
    });

    test('the old payload without options still works for a dish without options', async () => {
      const result = await place([{ itemId: plain, quantity: 3 }]);
      assert.equal(result.ok, true);
      assert.equal(result.order.lines[0].price, 70);
      assert.deepEqual(result.order.lines[0].options, []);
    });

    test('a malformed payload is refused, not crashed on', async () => {
      assert.equal((await place([{ itemId: burger, quantity: 1, options: 'large001' }])).reason, 'rejected');
      assert.equal((await place([{ itemId: burger, quantity: 1, options: [1, 2] }])).reason, 'rejected');
      assert.equal((await place([{ itemId: burger, quantity: 1, options: Array.from({ length: 33 }, (_, i) => `choice${i}`) }])).reason, 'rejected');
      assert.equal((await place(['not-an-object'])).reason, 'rejected');
      assert.equal((await place([{ itemId: burger, quantity: 100, options: ['reg00001'] }])).reason, 'rejected', 'quantity above 99');
    });
  });

  describe('the live function keeps its two older guards', () => {
    test('place_order still refuses a Free plan and an offers-module-off promo (text and behaviour)', async (t) => {
      let def;
      try {
        def = (await sql("select pg_get_functiondef('public.place_order(uuid,integer,jsonb,text,text,text,text,text,text,text)'::regprocedure) as d"))[0].d;
      } catch {
        return t.skip('no management token to read the function text');
      }
      assert.ok(def.includes("r.plan <> 'pro'"), 'the plan check is there');
      assert.ok(def.includes("app.module_enabled(r.id, 'offers')"), 'the offers-module gate is there');
      const free = (await admin.from('restaurants').select('id, plan').eq('id', CAFE).single()).data;
      if (free.plan !== 'pro') assert.equal((await place([{ itemId: plain, quantity: 1 }], CAFE)).reason, 'unavailable');
    });
  });

  describe('the SQL equals the blind oracle on random dishes', () => {
    test('300 random choice sets on 30 random dishes', async () => {
      const rand = prng(20261209);
      const used = new Set();
      const id = (prefix) => {
        for (;;) {
          const value = `${prefix}${Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0')}`.slice(0, 8);
          if (!used.has(value)) return (used.add(value), value);
        }
      };
      const dishes = [];
      for (let d = 0; d < 30; d += 1) {
        const groups = [];
        const groupCount = Math.floor(rand() * 4);
        for (let g = 0; g < groupCount; g += 1) {
          const kind = rand() < 0.5 ? 'single' : 'multi';
          const count = 1 + Math.floor(rand() * 5);
          const choices = Array.from({ length: count }, () => ({ id: id('c'), name: { en: 'Choice' }, delta: Math.floor(rand() * 5000) / 100, available: rand() < 0.85 }));
          const min = kind === 'single' ? Math.floor(rand() * 2) : Math.floor(rand() * Math.min(count, 3));
          const max = kind === 'single' ? 1 : Math.min(count, Math.max(min, 1 + Math.floor(rand() * count)));
          groups.push({ id: id('g'), name: { en: 'Group' }, kind, min, max, choices });
        }
        const pricePaise = 100 + Math.floor(rand() * 90000);
        const row = (await addDish({ price: pricePaise / 100, is_available: rand() < 0.95, options: groups })).data;
        assert.ok(row, 'the random dish must satisfy the validator');
        dishes.push({ id: row.id, pricePaise, isAvailable: true, groups });
      }
      const flags = (await admin.from('menu_items').select('id, is_available').in('id', dishes.map((d) => d.id))).data;
      const available = new Map(flags.map((f) => [f.id, f.is_available]));
      let valid = 0;
      for (let i = 0; i < 300; i += 1) {
        const dish = dishes[i % dishes.length];
        const all = dish.groups.flatMap((g) => g.choices.map((c) => c.id));
        const picked = all.filter(() => rand() < 0.35);
        if (rand() < 0.1) picked.push(picked[0] ?? 'nope0001');
        if (rand() < 0.05) picked.push('nope0001');
        const item = {
          pricePaise: dish.pricePaise, isAvailable: available.get(dish.id),
          options: dish.groups.map((g) => ({ id: g.id, kind: g.kind, min: g.min, max: g.max, choices: g.choices.map((c) => ({ id: c.id, deltaPaise: Math.round(c.delta * 100), available: c.available })) })),
        };
        const expected = oracleResolve(item, picked);
        const got = await place([{ itemId: dish.id, quantity: 1, options: picked }]);
        if (expected.ok) {
          valid += 1;
          assert.equal(got.ok, true, `case ${i}: ${JSON.stringify({ item, picked, got })}`);
          const line = got.order.lines[0];
          assert.equal(Math.round(line.price * 100), expected.unitPaise, `case ${i}: unit price`);
          assert.deepEqual(line.options.map((o) => [o.groupId, o.choiceId, Math.round(o.delta * 100)]), expected.options.map((o) => [o.groupId, o.choiceId, o.deltaPaise]), `case ${i}: snapshot`);
        } else {
          assert.deepEqual([got.ok, got.reason], [false, expected.reason], `case ${i}: ${JSON.stringify({ item, picked })}`);
        }
      }
      assert.ok(valid > 30, `the generator must produce valid choice sets too (got ${valid})`);
    });
  });
});
