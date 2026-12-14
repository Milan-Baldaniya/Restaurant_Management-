// The dictionary store (src/i18n/registry.ts): namespaces are registered per surface, English is static and the other languages load on demand,
// a language that is not loaded reads as English, a seeded dictionary is authoritative for its language, a missing key reads as the key.
// Plus the real dictionary: hi and gu have every key of en, in every namespace.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const registry = await import('../../src/i18n/registry.ts');
const { registerSurface, wantLocale, isLocaleReady, translate, getRegistryVersion, subscribeRegistry, resetRegistryForTests } = registry;

beforeEach(() => resetRegistryForTests());

const EN = { menu: { add: 'Add', addLabel: 'Add {name} to your order' }, cart: { title: 'Your order', itemMany: '{count} items' } };
const HI = { menu: { add: 'जोड़ें', addLabel: '{name} को ऑर्डर में जोड़ें' }, cart: { title: 'आपका ऑर्डर' } };

test('English is available as soon as a surface is registered; variables are filled; unknown placeholders stay', () => {
  registerSurface('s', EN);
  assert.equal(translate('en', 'menu.add'), 'Add');
  assert.equal(translate('en', 'menu.addLabel', { name: 'Dosa' }), 'Add Dosa to your order');
  assert.equal(translate('en', 'cart.itemMany', { other: 1 }), '{count} items');
  assert.equal(translate('en', 'cart.itemMany', { count: 3 }), '3 items');
});

test('a language that is not loaded reads as English; its loader is not called until the language is wanted', async () => {
  let loads = 0;
  registerSurface('s', EN, { hi: async () => ((loads += 1), { default: HI }) });
  assert.equal(loads, 0, 'registering does not fetch other languages');
  assert.equal(translate('hi', 'menu.add'), 'Add');
  assert.equal(isLocaleReady('hi'), false);
  const versionBefore = getRegistryVersion();
  const seen = [];
  const off = subscribeRegistry(() => seen.push(getRegistryVersion()));
  await wantLocale('hi');
  off();
  assert.equal(loads, 1);
  assert.equal(isLocaleReady('hi'), true);
  assert.equal(translate('hi', 'menu.add'), 'जोड़ें');
  assert.equal(translate('hi', 'menu.addLabel', { name: 'डोसा' }), 'डोसा को ऑर्डर में जोड़ें');
  assert.ok(getRegistryVersion() > versionBefore && seen.length >= 1, 'listeners hear that words arrived');
  // A key the language does not have falls back to English, key by key (Hindi has no cart.itemMany in this fixture).
  assert.equal(translate('hi', 'cart.itemMany', { count: 2 }), '2 items');
  await wantLocale('hi');
  assert.equal(loads, 1, 'a language is fetched once');
});

test('a surface registered after the language is wanted loads it at once', async () => {
  registerSurface('a', EN, { hi: async () => ({ default: HI }) });
  await wantLocale('hi');
  let late = 0;
  // Registering needs `window` to start loading by itself; the explicit call is what the provider does when it switches language.
  registerSurface('b', { extra: { word: 'Extra' } }, { hi: async () => ((late += 1), { default: { extra: { word: 'अतिरिक्त' } } }) });
  assert.equal(isLocaleReady('hi'), false, 'the new surface has not arrived yet');
  await wantLocale('hi');
  assert.equal(late, 1);
  assert.equal(translate('hi', 'extra.word'), 'अतिरिक्त');
  assert.equal(isLocaleReady('hi'), true);
});

test('a failed load keeps English, does not throw, and is retried by the next request', async () => {
  let attempts = 0;
  registerSurface('s', EN, {
    hi: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error('offline');
      return { default: HI };
    },
  });
  await wantLocale('hi');
  assert.equal(translate('hi', 'menu.add'), 'Add');
  assert.equal(isLocaleReady('hi'), false);
  await wantLocale('hi');
  assert.equal(translate('hi', 'menu.add'), 'जोड़ें');
});

test('a seeded dictionary is the whole of its language; keys it lacks read as English, never as the registry\'s copy', async () => {
  registerSurface('s', EN, { hi: async () => ({ default: HI }) });
  await wantLocale('hi');
  const seed = { locale: 'hi', dictionary: { 'menu.add': 'डालें' } };
  assert.equal(translate('hi', 'menu.add', undefined, seed), 'डालें');
  assert.equal(translate('hi', 'cart.title', undefined, seed), 'Your order', 'not "आपका ऑर्डर": server HTML and client first render must read alike');
  // Another language ignores the seed.
  assert.equal(translate('en', 'menu.add', undefined, seed), 'Add');
  // An English seed serves English even when no surface registered the namespace.
  resetRegistryForTests();
  assert.equal(translate('hi', 'menu.add', undefined, { locale: 'en', dictionary: { 'menu.add': 'Add (seed)' } }), 'Add (seed)');
});

test('a key that exists nowhere reads as the key; a path that is not a leaf is not a string', () => {
  registerSurface('s', EN);
  const original = console.error;
  const errors = [];
  console.error = (...args) => errors.push(args.join(' '));
  try {
    assert.equal(translate('en', 'menu.nope'), 'menu.nope');
    assert.equal(translate('en', 'menu'), 'menu');
    assert.equal(translate('en', 'unregistered.word'), 'unregistered.word');
    assert.equal(translate('en', 'unregistered.word'), 'unregistered.word');
  } finally {
    console.error = original;
  }
  // Development names the problem once per key / namespace.
  assert.equal(errors.filter((e) => e.includes('unregistered')).length, 1);
  assert.ok(errors.some((e) => e.includes("t('menu.nope')") && e.includes('no such key')));
});

// ── The real dictionary ──────────────────────────────────────────────────────────────────────────────────────────────────────
const NS_DIR = path.resolve(import.meta.dirname, '../../src/i18n/messages/ns');
const flatten = (tree, prefix = '') => Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [`${prefix}${k}`] : flatten(v, `${prefix}${k}.`)));
const namespaces = fs.readdirSync(NS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

test('every namespace has en, hi and gu, and hi and gu have exactly the keys of en', async () => {
  assert.ok(namespaces.length >= 27);
  for (const ns of namespaces) {
    const [en, hi, gu] = await Promise.all(['en', 'hi', 'gu'].map(async (l) => (await import(`../../src/i18n/messages/ns/${ns}/${l}.ts`)).default));
    const keys = flatten(en).sort();
    assert.ok(keys.length > 0, `${ns} has keys`);
    assert.deepEqual(flatten(hi).sort(), keys, `${ns}: hi keys`);
    assert.deepEqual(flatten(gu).sort(), keys, `${ns}: gu keys`);
  }
});

test('the generated surface files register their namespaces; base + guest answer a guest screen in English, then in Hindi once wanted', async () => {
  await import('../../src/i18n/surfaces/base.ts');
  await import('../../src/i18n/surfaces/guest.ts');
  const meta = await import('../../src/i18n/surfaces/meta.ts');
  assert.ok(meta.SURFACE_NAMESPACES.guest.includes('cart'));
  const cartEn = (await import('../../src/i18n/messages/ns/cart/en.ts')).default;
  const cartHi = (await import('../../src/i18n/messages/ns/cart/hi.ts')).default;
  const menuHi = (await import('../../src/i18n/messages/ns/menu/hi.ts')).default;
  assert.equal(translate('en', 'cart.title'), cartEn.title);
  assert.equal(translate('en', 'menu.add'), 'Add');
  assert.equal(translate('hi', 'cart.title'), cartEn.title, 'Hindi is not loaded yet: English, as the very first render always was');
  await wantLocale('hi');
  assert.equal(translate('hi', 'cart.title'), cartHi.title);
  assert.equal(translate('hi', 'menu.add'), menuHi.add);
  // Namespaces of other surfaces were not pulled in.
  assert.equal(translate('en', 'adminCatalog.shared.save'), 'adminCatalog.shared.save');
});
