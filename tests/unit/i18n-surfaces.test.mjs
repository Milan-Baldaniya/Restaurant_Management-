// The files that tell each part of the app which words to carry (src/i18n/surfaces/*, written by scripts/i18n-surfaces.mjs) are up to date with
// the code, the catalog agrees with the folders, and `getSurfaceMessages` (what a server-rendered page hands to the client) returns exactly the
// keys the surface uses, with the same words the dictionary has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { registerAtAlias } from './helpers/at-alias.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');

test('scripts/i18n-surfaces.mjs --check passes: generated files are current, no namespace is used by a surface that did not register it', () => {
  const run = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'scripts/i18n-surfaces.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.match(run.stdout, /i18n check: ok/);
});

registerAtAlias();
const { getSurfaceMessages, resolveLocaleFromRequest, SURFACES } = await import('../../src/i18n/server.ts');
const { SURFACE_KEYS } = await import('../../src/i18n/surfaces/keys.generated.ts');
const { SURFACE_NAMESPACES, BASE_NAMESPACES } = await import('../../src/i18n/surfaces/meta.ts');

const valueAt = (tree, parts) => parts.reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), tree);

test('the five surfaces exist and each lists the namespaces its keys belong to', () => {
  assert.deepEqual([...SURFACES], ['guest', 'admin', 'kitchen', 'platform', 'auth']);
  for (const surface of SURFACES) {
    const namespaces = new Set(SURFACE_NAMESPACES[surface]);
    for (const key of SURFACE_KEYS[surface]) assert.ok(namespaces.has(key.split('.')[0]), `${surface}: ${key} belongs to a listed namespace`);
    for (const ns of namespaces) assert.ok(SURFACE_KEYS[surface].some((k) => k.startsWith(`${ns}.`)), `${surface}: ${ns} is really used`);
  }
  for (const ns of BASE_NAMESPACES) assert.ok(SURFACE_NAMESPACES.guest.includes(ns) || ns === 'notFound' || SURFACE_NAMESPACES.admin.includes(ns), `${ns} is a base namespace`);
});

test('getSurfaceMessages(guest): only the keys the guest code uses, in the language asked, with the dictionary\'s own words', async () => {
  const en = await getSurfaceMessages('guest', 'en');
  const hi = await getSurfaceMessages('guest', 'hi');
  const gu = await getSurfaceMessages('guest', 'gu');
  for (const dictionary of [en, hi, gu]) {
    assert.deepEqual(Object.keys(dictionary).sort(), [...SURFACE_KEYS.guest].sort(), 'exactly the surface\'s keys, every one translated');
    assert.ok(Object.values(dictionary).every((v) => typeof v === 'string' && v.length > 0));
  }
  // Nothing from the back office.
  assert.ok(!Object.keys(en).some((k) => k.startsWith('adminCatalog.') || k.startsWith('platform.') || k.startsWith('kds.')));
  // The words are the dictionary's.
  const cartHi = (await import('../../src/i18n/messages/ns/cart/hi.ts')).default;
  const cartGu = (await import('../../src/i18n/messages/ns/cart/gu.ts')).default;
  const menuEn = (await import('../../src/i18n/messages/ns/menu/en.ts')).default;
  assert.equal(hi['cart.title'], cartHi.title);
  assert.equal(gu['cart.title'], cartGu.title);
  assert.equal(en['menu.add'], menuEn.add);
  for (const [key, value] of Object.entries(hi)) {
    const [ns, ...rest] = key.split('.');
    const tree = (await import(`../../src/i18n/messages/ns/${ns}/hi.ts`)).default;
    assert.equal(value, valueAt(tree, rest), key);
  }
  // Small enough to ride in the page: the guest's words as JSON.
  assert.ok(JSON.stringify(en).length < 12_000, `English guest dictionary is ${JSON.stringify(en).length} bytes`);
});

test('getSurfaceMessages is cached and read-only', async () => {
  const first = await getSurfaceMessages('kitchen', 'en');
  const second = await getSurfaceMessages('kitchen', 'en');
  assert.equal(first, second);
  assert.ok(Object.isFrozen(first));
});

test('every surface can be asked for in every language', async () => {
  for (const surface of SURFACES) {
    for (const locale of ['en', 'hi', 'gu']) {
      const dictionary = await getSurfaceMessages(surface, locale);
      assert.equal(Object.keys(dictionary).length, SURFACE_KEYS[surface].length, `${surface}/${locale}`);
    }
  }
});

test('the request resolver and the surface list are exported from the server module', () => {
  assert.equal(typeof resolveLocaleFromRequest, 'function');
  // server.ts is importable from a Server Component: it must not be a client module and must not import React.
  const text = fs.readFileSync(path.join(ROOT, 'src/i18n/server.ts'), 'utf8');
  assert.ok(!/^\s*['"]use client['"]/m.test(text));
  assert.ok(!/from ['"]react['"]/.test(text));
});
