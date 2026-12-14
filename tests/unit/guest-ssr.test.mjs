// The pure parts of the server-drawn guest menu (docs/perf G4/G5): when the server stays out of a visit, the first-paint colour rule, "is this the same menu?" for the silent
// refresh, and the revalidate hook's debounce. The pieces that need a server (the page itself, the cache) are covered by tests/e2e/guest-ssr.spec.ts.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const { ssrOptOut, firstParam } = await import('../../src/lib/guest/ssr-optout.ts');
const { isEqualJson } = await import('../../src/lib/guest/structural.ts');
const { guestFirstPaintCss, guestSeedOf } = await import('../../src/lib/guest/theme-css.ts');
const { generateTheme } = await import('../../src/design-system/theme/hct.ts');
const { menuThemeOf } = await import('../../src/components/guest/v2/menu-theme.ts');

test('the server stays out of ?menu=v1 and ?ssr=0, and of nothing else', () => {
  assert.equal(ssrOptOut({}), null);
  assert.equal(ssrOptOut({ menu: 'v2', table: '2', t: 'abc' }), null);
  assert.equal(ssrOptOut({ menu: 'v1' }), 'menu-v1');
  assert.equal(ssrOptOut({ ssr: '0' }), 'ssr-0');
  assert.equal(ssrOptOut({ ssr: '1' }), null);
  assert.equal(ssrOptOut({ menu: ['v1', 'v2'] }), 'menu-v1', 'the first of repeated values counts, as in the browser');
  assert.equal(ssrOptOut({ menu: ['v2', 'v1'] }), null);
  assert.equal(firstParam(undefined), undefined);
});

test('isEqualJson: same meaning is equal whatever the key order; any real difference is not', () => {
  const menu = () => [{ id: 'c1', name: { en: 'Mains', hi: 'x' }, items: [{ id: 'd1', price: 250, isAvailable: true, badges: ['new'], options: [] }] }];
  assert.equal(isEqualJson(menu(), menu()), true);
  const reordered = [{ items: [{ options: [], badges: ['new'], isAvailable: true, price: 250, id: 'd1' }], name: { hi: 'x', en: 'Mains' }, id: 'c1' }];
  assert.equal(isEqualJson(menu(), reordered), true);
  const priced = menu();
  priced[0].items[0].price = 260;
  assert.equal(isEqualJson(menu(), priced), false);
  const soldOut = menu();
  soldOut[0].items[0].isAvailable = false;
  assert.equal(isEqualJson(menu(), soldOut), false);
  assert.equal(isEqualJson(menu(), [...menu(), ...menu()]), false);
  assert.equal(isEqualJson({ a: 1, b: undefined }, { a: 1 }), true, 'an absent key is an undefined one');
  assert.equal(isEqualJson({ a: null }, { a: undefined }), false, 'null is a value');
  assert.equal(isEqualJson([], {}), false);
  assert.equal(isEqualJson(null, null), true);
});

test('guestSeedOf: only a valid colour that is not the app orange needs a rule of its own', () => {
  assert.equal(guestSeedOf(null), null);
  assert.equal(guestSeedOf(undefined), null);
  assert.equal(guestSeedOf('not-a-colour'), null);
  assert.equal(guestSeedOf('#F7761A'), null);
  assert.equal(guestSeedOf('#f7761a'), null);
  assert.equal(guestSeedOf('#4470e3'), '#4470E3');
});

test('guestFirstPaintCss: empty for the app orange; otherwise the very values the browser will apply, gated and important', () => {
  assert.equal(guestFirstPaintCss(null), '');
  assert.equal(guestFirstPaintCss('#F7761A'), '');
  const seed = '#4470E3';
  const css = guestFirstPaintCss(seed);
  assert.ok(css.length > 1000);
  assert.equal(guestFirstPaintCss(seed), css, 'memoised: the same text');
  assert.equal(guestFirstPaintCss('#4470e3'), css, 'any spelling of the same colour');
  assert.ok(css.startsWith(':root:not([data-guest-seed]){'));
  assert.ok(css.includes('@media (prefers-color-scheme:dark){'));
  // Every declaration beats the inline ones (the menu root's own --menu-*, the theme script's colours on <html>).
  const declarations = css.match(/--[\w-]+:[^;}]*/g) ?? [];
  assert.ok(declarations.length > 100);
  assert.ok(declarations.every((d) => d.endsWith('!important')), 'every declaration is important');

  const scheme = generateTheme({ brandPrimaryHex: seed });
  const lightPrimary = `--md-sys-color-primary:${scheme.light.hex.primary}!important`;
  const darkPrimary = `--md-sys-color-primary:${scheme.dark.hex.primary}!important`;
  assert.ok(css.indexOf(lightPrimary) > -1 && css.indexOf(lightPrimary) < css.indexOf('@media'), 'the light scheme comes first');
  assert.ok(css.indexOf(darkPrimary) > css.indexOf('@media'), 'the dark scheme is under the media query');
  for (const [name, value] of Object.entries(menuThemeOf(seed, false).vars)) assert.ok(css.includes(`${name}:${value}!important`), `light ${name}`);
  for (const [name, value] of Object.entries(menuThemeOf(seed, true).vars)) assert.ok(css.includes(`${name}:${value}!important`), `dark ${name}`);
  // Nothing in a style element may end it early.
  assert.ok(!/<\/style/i.test(css));
});

test('kickRevalidate: calls for one restaurant within half a second are one request; each restaurant has its own; it never throws', async (t) => {
  const sent = [];
  const listeners = {};
  globalThis.window = { addEventListener: (type, fn) => (listeners[`window:${type}`] = fn) };
  globalThis.document = { visibilityState: 'visible', addEventListener: (type, fn) => (listeners[`document:${type}`] = fn) };
  globalThis.fetch = (url, init) => {
    sent.push({ url, body: JSON.parse(init.body), keepalive: init.keepalive });
    return Promise.resolve({ ok: true });
  };
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { kickRevalidate } = await import('../../src/lib/services/supabase/revalidate.ts');

  for (let i = 0; i < 20; i++) kickRevalidate('r1'); // a bulk import
  kickRevalidate('r2');
  assert.equal(sent.length, 0, 'nothing is sent before the quiet half second');
  t.mock.timers.tick(499);
  assert.equal(sent.length, 0);
  kickRevalidate('r1'); // the half second starts again for r1
  t.mock.timers.tick(1);
  assert.deepEqual(sent.map((s) => s.body.restaurantId), ['r2'], 'r2 had its quiet half second');
  t.mock.timers.tick(500);
  assert.deepEqual(sent.map((s) => s.body.restaurantId), ['r2', 'r1']);
  assert.ok(sent.every((s) => s.url === '/api/admin/revalidate-menu' && s.keepalive === true));

  // Leaving the page sends what is waiting at once.
  kickRevalidate('r3');
  document.visibilityState = 'hidden';
  listeners['document:visibilitychange']();
  assert.deepEqual(sent.map((s) => s.body.restaurantId), ['r2', 'r1', 'r3']);
  t.mock.timers.tick(1000);
  assert.equal(sent.length, 3, 'the flushed timer does not send twice');

  // A broken network layer never reaches the caller.
  globalThis.fetch = () => {
    throw new Error('no network');
  };
  kickRevalidate('r4');
  t.mock.timers.tick(500);
  globalThis.fetch = () => Promise.reject(new Error('offline'));
  kickRevalidate('r5');
  t.mock.timers.tick(500);
  await new Promise((resolve) => setImmediate(resolve));
  assert.doesNotThrow(() => kickRevalidate(''));
  mock.reset();
  delete globalThis.window;
  delete globalThis.document;
});
