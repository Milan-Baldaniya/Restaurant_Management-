#!/usr/bin/env node
// Prepares the data the speed harness measures against. Everything here happens in the dummy-data Supabase project, to the isolated
// `e2e-perf` test restaurant (never to a real one), with the service-role key from .env.local. It prints no secrets.
//
//   node scripts/perf/setup.mjs            make sure e2e-perf exists, holds a copy of Raju's menu (7 categories, 25 dishes with photos) and has
//                                          a standard kitchen board (4 new, 2 in progress, 1 ready tickets + 40 closed orders of history)
//   node scripts/perf/setup.mjs --kitchen  only put the kitchen board back to that standard state
//
// WHY ITS OWN TENANT. The e2e-live/menu/orders tenants are used by other work at the same time (the e2e specs, DB tests) and the kitchen
// scenario changes orders; e2e-perf is only ours, so a measurement never races a test and the numbers stay comparable between runs. Raju's
// real menu is copied (not referenced) so /admin/menu and the kitchen have a realistic size; its photo addresses are reused (public storage).
// Tear it down with `node scripts/tenants.mjs e2e-teardown perf`.
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { ROOT, loadEnv, parseArgs } from './lib/env.mjs';

const RAJU_SLUG = 'raju';
export const PERF_SLUG = 'e2e-perf';
export const KITCHEN_STANDARD = { fresh: 4, preparing: 2, ready: 1, history: 40 };

const ok = (result, what) => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
};

function clients() {
  const env = loadEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  return {
    env,
    admin: createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, options),
    anon: () => createClient(url, anon, options),
  };
}

export const perfAccount = (role) => ({ email: `${role}@${PERF_SLUG}.test`, password: loadEnv().E2E_PASSWORD });

/** Makes sure the e2e-perf restaurant exists; creates it with the repo's own tool when it does not. */
export async function ensurePerfTenant() {
  const { admin } = clients();
  let row = ok(await admin.from('restaurants').select('id').eq('slug', PERF_SLUG).maybeSingle(), 'find e2e-perf');
  if (!row) {
    execFileSync(process.execPath, ['scripts/tenants.mjs', 'e2e-setup', 'perf'], { cwd: ROOT, stdio: 'inherit' });
    row = ok(await admin.from('restaurants').select('id').eq('slug', PERF_SLUG).maybeSingle(), 'find e2e-perf');
  }
  if (!row) throw new Error('e2e-perf could not be created');
  return row.id;
}

/** Copies Raju's categories and dishes into e2e-perf unless it already holds a copy of the same size. */
export async function ensurePerfMenu(perfId) {
  const { admin } = clients();
  const raju = ok(await admin.from('restaurants').select('id').eq('slug', RAJU_SLUG).maybeSingle(), 'find raju');
  if (!raju) throw new Error('The restaurant "raju" does not exist in this project.');
  const srcCats = ok(await admin.from('categories').select('*').eq('restaurant_id', raju.id).order('sort_order'), 'raju categories');
  const srcItems = ok(await admin.from('menu_items').select('*').eq('restaurant_id', raju.id).order('sort_order'), 'raju dishes');
  const haveItems = ok(await admin.from('menu_items').select('name').eq('restaurant_id', perfId), 'perf dishes');
  const sameMenu = haveItems.length === srcItems.length && srcItems.every((s) => haveItems.some((h) => h.name === s.name));
  if (sameMenu) return { copied: false, categories: srcCats.length, dishes: srcItems.length };

  ok(await admin.from('menu_items').delete().eq('restaurant_id', perfId), 'clear perf dishes');
  ok(await admin.from('categories').delete().eq('restaurant_id', perfId), 'clear perf categories');
  const newCats = ok(
    await admin
      .from('categories')
      .insert(srcCats.map((c) => ({ restaurant_id: perfId, name: c.name, sort_order: c.sort_order, translations: c.translations ?? {}, icon: c.icon ?? null })))
      .select('id, name'),
    'copy categories',
  );
  const catOf = new Map(srcCats.map((c) => [c.id, newCats.find((n) => n.name === c.name).id]));
  ok(
    await admin.from('menu_items').insert(
      srcItems.map((i) => ({
        restaurant_id: perfId,
        category_id: catOf.get(i.category_id),
        name: i.name,
        description: i.description,
        price: i.price,
        image_url: i.image_url,
        is_available: i.is_available,
        translations: i.translations ?? {},
        dietary: i.dietary,
        is_popular: i.is_popular,
        spice_level: i.spice_level,
        prep_minutes: i.prep_minutes,
        sort_order: i.sort_order,
        options: i.options ?? [],
        badges: i.badges ?? [],
        is_listed: i.is_listed ?? true,
      })),
    ),
    'copy dishes',
  );
  return { copied: true, categories: srcCats.length, dishes: srcItems.length };
}

async function guestAndCook(perfId) {
  const { anon, admin } = clients();
  const guest = anon();
  const menu = ok(await guest.rpc('guest_menu', { p_restaurant: perfId }), 'guest_menu');
  const dishes = [];
  for (const category of menu) for (const item of category.items) if (item.isAvailable && !(item.options?.length > 0) && !item.combo) dishes.push(item.id);
  if (dishes.length === 0) throw new Error('e2e-perf has no plain dish to order.');
  const cook = anon();
  const { email, password } = perfAccount('kitchen');
  ok(await cook.auth.signInWithPassword({ email, password }), 'cook sign-in');
  return { guest, cook, dishes, admin };
}

let orderSerial = 0;
async function placeOrder(ctx, perfId, table = 1 + (orderSerial++ % 5)) {
  const lines = [0, 1].map((n) => ({ itemId: ctx.dishes[(orderSerial + n * 3) % ctx.dishes.length], quantity: 1 + ((orderSerial + n) % 2) }));
  const placed = ok(
    await ctx.guest.rpc('place_order', {
      p_restaurant: perfId,
      p_table: table,
      p_lines: lines,
      p_instructions: orderSerial % 4 === 0 ? 'Less spicy, no onion' : '',
      p_promo: null,
      p_payment: orderSerial % 2 === 0 ? 'cash' : 'upi',
      p_guest_name: `perf ${Date.now().toString(36)} ${orderSerial}`,
      p_guest_mobile: `9${String(Date.now() + orderSerial).slice(-9)}`,
      p_idempotency: randomUUID(),
      p_guest_key: `${randomUUID()}${randomUUID()}`.slice(0, 40),
    }),
    'place_order',
  );
  if (!placed.ok) throw new Error(`place_order refused: ${JSON.stringify(placed).slice(0, 200)}`);
  return placed.order.id;
}

async function moveOrder(ctx, perfId, id, statuses) {
  for (const status of statuses) ok(await ctx.cook.from('orders').update({ status }).eq('id', id).eq('restaurant_id', perfId), `order -> ${status}`);
}

const LADDER = ['accepted', 'preparing', 'ready', 'completed'];

/**
 * Puts the e2e-perf kitchen into its standard state: `fresh` pending tickets, `preparing` in progress, `ready` ready, and `history` closed
 * orders. With reset=true every open ticket is closed first (the start of a run); without it only missing tickets are added, which is what
 * a scenario that consumes a pending ticket needs between samples.
 */
export async function prepareKitchen({ reset = false, fresh = KITCHEN_STANDARD.fresh, preparing = KITCHEN_STANDARD.preparing, ready = KITCHEN_STANDARD.ready, history = KITCHEN_STANDARD.history } = {}) {
  const perfId = await ensurePerfTenant();
  const ctx = await guestAndCook(perfId);
  const countOf = async (status) => (await ctx.admin.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', perfId).eq('status', status)).count ?? 0;

  if (reset) {
    const open = ok(await ctx.admin.from('orders').select('id, status').eq('restaurant_id', perfId).in('status', ['pending', 'accepted', 'preparing', 'ready']), 'open orders');
    for (const o of open) await moveOrder(ctx, perfId, o.id, LADDER.slice(Math.max(0, LADDER.indexOf(o.status) + 1)));
  }
  let closed = await countOf('completed');
  for (; closed < history; closed++) await moveOrder(ctx, perfId, await placeOrder(ctx, perfId), LADDER);

  const have = { pending: await countOf('pending'), preparing: await countOf('preparing'), ready: await countOf('ready') };
  for (let n = have.ready; n < ready; n++) await moveOrder(ctx, perfId, await placeOrder(ctx, perfId), ['accepted', 'preparing', 'ready']);
  for (let n = have.preparing; n < preparing; n++) await moveOrder(ctx, perfId, await placeOrder(ctx, perfId), ['accepted', 'preparing']);
  for (let n = have.pending; n < fresh; n++) await placeOrder(ctx, perfId);
  return { pending: await countOf('pending'), preparing: await countOf('preparing'), ready: await countOf('ready'), completed: await countOf('completed') };
}

/** The path of Raju's table-2 QR link as a printed code carries it. The secret `t=` token is read from the database at run time and is never stored in results. */
export async function rajuEntryPath(table = 2) {
  const { admin } = clients();
  const raju = ok(await admin.from('restaurants').select('id').eq('slug', RAJU_SLUG).maybeSingle(), 'find raju');
  const row = ok(await admin.from('tables').select('qr_token').eq('restaurant_id', raju.id).eq('table_number', table).maybeSingle(), 'raju table');
  if (!row) throw new Error(`raju has no table ${table}`);
  return `/r/raju?menu=v2&table=${table}${row.qr_token ? `&t=${row.qr_token}` : ''}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = parseArgs();
  try {
    const id = await ensurePerfTenant();
    if (!args.kitchen) console.log('menu:', await ensurePerfMenu(id));
    console.log('kitchen:', await prepareKitchen({ reset: Boolean(args.reset) }));
    console.log(`e2e-perf is ready (restaurant ${id}).`);
  } catch (error) {
    console.error(`setup failed: ${error.message}`);
    process.exit(1);
  }
}
