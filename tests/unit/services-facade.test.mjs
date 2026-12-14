// The demo services are loaded on demand (src/lib/services/demo-facade.ts): the facade must have exactly the shape of the real demo services,
// answer exactly what they answer, start a subscription only after the demo code has arrived (and never after a cancel), and nothing in the
// live app may import the demo's data statically (src/lib/demo/*, table-param, venue-errors are the neutral homes of what the live app needs).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerAtAlias } from './helpers/at-alias.mjs';

const store = new Map();
const listeners = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  addEventListener: (name, fn) => listeners.set(name, [...(listeners.get(name) ?? []), fn]),
  removeEventListener: (name, fn) => listeners.set(name, (listeners.get(name) ?? []).filter((f) => f !== fn)),
  dispatchEvent: (event) => {
    for (const fn of listeners.get(event.type) ?? []) fn(event);
    return true;
  },
  setInterval: (...args) => globalThis.setInterval(...args),
  clearInterval: (...args) => globalThis.clearInterval(...args),
};

registerAtAlias();
const { demoServices, SERVICES_SHAPE } = await import('../../src/lib/services/demo-facade.ts');
const { mockServices } = await import('../../src/lib/services/mock/index.ts');
const { DEMO_RESTAURANT } = await import('../../src/lib/services/mock/demo-data.ts');
const { isDemoSlug, DEMO_SLUG, DEMO_MENU_SLUG } = await import('../../src/lib/demo/slugs.ts');
const { parseTableParam } = await import('../../src/lib/table-param.ts');
const { SIGN_IN_TICKET_DISHES } = await import('../../src/lib/demo/sign-in-dishes.ts');
const { DEMO_MENU } = await import('../../src/lib/services/mock/demo-data.ts');

beforeEach(() => store.clear());

/** The dotted path of every function in a services object, with whether it is a plain function. */
const functionsOf = (node, prefix = '') =>
  Object.entries(node).flatMap(([name, value]) => {
    if (typeof value === 'function') return [`${prefix}${name}`];
    if (value && typeof value === 'object') return functionsOf(value, `${prefix}${name}.`);
    return [];
  });
const shapeFunctions = (node, prefix = '') =>
  Object.entries(node).flatMap(([name, value]) => (typeof value === 'string' ? [`${prefix}${name}`] : shapeFunctions(value, `${prefix}${name}.`)));

test('the facade has exactly the methods of the real demo services', () => {
  const real = functionsOf({ ...mockServices, capabilities: undefined });
  assert.deepEqual(shapeFunctions(SERVICES_SHAPE).sort(), real.sort());
  assert.deepEqual(functionsOf(demoServices).sort(), real.sort());
});

test('capabilities are the real demo\'s, and waiter and admin exist like they do for the demo', () => {
  assert.deepEqual(demoServices.capabilities, mockServices.capabilities);
  assert.ok(demoServices.waiter && demoServices.admin);
  assert.ok(mockServices.waiter && mockServices.admin);
});

test('only the two subscriptions return a value instead of a promise', () => {
  const sync = shapeFunctions(SERVICES_SHAPE).filter((p) => p.split('.').reduce((n, k) => n[k], SERVICES_SHAPE) === 'sync');
  assert.deepEqual(sync.sort(), ['kitchen.watch', 'orders.watchOrders']);
});

test('an async method gives the answer of the real service', async () => {
  const viaFacade = await demoServices.menu.getMenu(DEMO_RESTAURANT.id);
  const direct = await mockServices.menu.getMenu(DEMO_RESTAURANT.id);
  assert.deepEqual(viaFacade, direct);
  assert.ok(viaFacade.length > 0);
  const entry = await demoServices.menu.resolveEntry(DEMO_SLUG, '3', null);
  assert.equal(entry.status, 'ok');
  assert.equal(entry.table.number, 3);
  // A nested group (admin.settings.get) works too.
  const settings = await demoServices.admin.settings.get(DEMO_RESTAURANT);
  assert.equal(settings.slug, DEMO_SLUG);
});

test('a subscription starts after the demo code arrives, answers at once with a working unsubscribe, and stops', async () => {
  const seen = [];
  const stop = demoServices.kitchen.watch(DEMO_RESTAURANT, (snapshot) => seen.push(snapshot));
  assert.equal(typeof stop, 'function');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.ok(seen.length >= 1, 'the snapshot arrives once the demo is loaded');
  stop();
  const count = seen.length;
  // The demo database changing no longer reaches it.
  window.dispatchEvent({ type: 'rm:demo-db-changed' });
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(seen.length, count);
});

test('a subscription cancelled before the demo code arrived never starts', async () => {
  const seen = [];
  const stop = demoServices.kitchen.watch(DEMO_RESTAURANT, (snapshot) => seen.push(snapshot));
  stop();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(seen.length, 0);
});

test('slugs: both demos are demos, nothing else is', () => {
  assert.equal(isDemoSlug(DEMO_SLUG), true);
  assert.equal(isDemoSlug(DEMO_MENU_SLUG), true);
  assert.equal(isDemoSlug('raju'), false);
  assert.equal(isDemoSlug('demo-menu2'), false);
});

test('table parameter parsing is unchanged', () => {
  assert.equal(parseTableParam(null), 'none');
  assert.equal(parseTableParam(''), 'none');
  assert.equal(parseTableParam('parcel'), 0);
  assert.equal(parseTableParam('PARCEL'), 0);
  assert.equal(parseTableParam('12'), 12);
  assert.equal(parseTableParam('007'), 7);
  assert.equal(parseTableParam('1234'), 'invalid');
  assert.equal(parseTableParam('abc'), 'invalid');
  assert.equal(parseTableParam('-1'), 'invalid');
});

test('the three dishes beside the sign-in form are still the demo menu\'s own dishes', () => {
  const dishes = new Map(DEMO_MENU.flatMap((category) => category.items).map((item) => [item.id, item]));
  assert.deepEqual(Object.keys(SIGN_IN_TICKET_DISHES).sort(), ['dal-makhani', 'garlic-naan', 'sweet-lassi']);
  for (const [id, dish] of Object.entries(SIGN_IN_TICKET_DISHES)) {
    assert.deepEqual(dish.name, dishes.get(id).name, `${id} name`);
    assert.equal(dish.dietary, dishes.get(id).dietary, `${id} dietary`);
  }
});

// ── The guard: the live app does not pull the demo's data in statically ────────────────────────────────────────────────────────
const SRC = path.resolve(import.meta.dirname, '../../src');
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.(ts|tsx)$/.test(d.name) ? [path.join(dir, d.name)] : []));
const MOCK_DIR = path.join(SRC, 'lib/services/mock');

test('no file outside the demo imports the demo services or data statically', () => {
  const offenders = [];
  for (const file of walk(SRC)) {
    if (file.startsWith(MOCK_DIR) ) continue;
    const text = fs.readFileSync(file, 'utf8');
    // A static import or re-export has `from '<path>'`; a dynamic import() is how the demo is loaded on demand and is allowed.
    for (const m of text.matchAll(/\bfrom\s+['"]([^'"]*\/mock(?:\/[^'"]*)?)['"]/g)) offenders.push(`${path.relative(SRC, file)}: ${m[1]}`);
  }
  assert.deepEqual(offenders, []);
});

test('the neutral modules the live app uses do not import the demo', () => {
  for (const file of ['lib/demo/slugs.ts', 'lib/demo/events.ts', 'lib/demo/sign-in-dishes.ts', 'lib/table-param.ts', 'lib/venue-errors.ts', 'lib/services/demo-facade.ts', 'lib/services/index.ts']) {
    const text = fs.readFileSync(path.join(SRC, file), 'utf8');
    const statics = [...text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]).filter((spec) => /mock|demo-data/.test(spec));
    assert.deepEqual(statics, [], file);
  }
});
