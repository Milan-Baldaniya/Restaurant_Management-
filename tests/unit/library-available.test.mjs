// src/lib/food-library/available.ts: what the dish editor may offer from the image library. Only pictures that really exist are suggested or browsed, whatever the
// catalogue lists; the manifest is read once and a bad or missing one shows nothing; the matcher is used over the whole catalogue first so a dish with a picture is
// never crowded out by better matches that have none. Also: the messages of the editor's part (en, hi, gu) say the same things.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FOOD_LIBRARY, GROUP_ORDER } from '../../src/lib/food-library/catalog.ts';
import { matchLibrary } from '../../src/lib/food-library/match.ts';
import { MANIFEST_URL, availableKeys, browse, entryOf, keysFromManifest, loadAvailableKeys, resetAvailableKeys, suggest, suggestAny } from '../../src/lib/food-library/available.ts';
import { adminLibraryMessages } from '../../src/i18n/messages/modules/adminLibrary.ts';

const keysOf = (matches) => matches.map((match) => match.entry.key);
const groupsOf = (sections) => sections.map((section) => [section.group, section.entries.map((entry) => entry.key)]);
const SOME = new Set(['masala_dosa', 'dhokla', 'khaman', 'paneer_tikka']);

// ── The manifest ───────────────────────────────────────────────────────────────────────────────────────────────────────────
test('the real manifest lists only catalogue dishes whose picture file is there', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../../public/food-library/manifest.json', import.meta.url), 'utf8'));
  const keys = keysFromManifest(manifest);
  assert.equal(keys.size, manifest.entries.length, 'every row of the file is a catalogue dish (none is dropped)');
  for (const key of keys) {
    assert.ok(entryOf(key), `${key} is in the catalogue`);
    assert.ok(fs.existsSync(new URL(`../../public/food-library/${key}.webp`, import.meta.url)), `${key}.webp is in public/food-library`);
  }
});

test('a manifest is read defensively: unknown keys, junk rows, and a file that is not a manifest give no pictures and no error', () => {
  assert.deepEqual([...keysFromManifest({ version: 1, entries: [{ key: 'masala_dosa', bytes: 100 }, { key: 'dhokla' }] })].sort(), ['dhokla', 'masala_dosa']);
  assert.deepEqual([...keysFromManifest({ entries: [{ key: 'masala_dosa' }, { key: 'masala_dosa' }] })], ['masala_dosa'], 'a key twice is one picture');
  assert.deepEqual([...keysFromManifest({ entries: [{ key: 'not_a_dish' }, { key: 5 }, { bytes: 3 }, null, 'masala_dosa', [], { key: 'MASALA_DOSA' }] })], [], 'only exact catalogue keys count');
  for (const junk of [null, undefined, 3, 'x', [], {}, { entries: 'masala_dosa' }, { entries: {} }, { entries: null }]) assert.equal(keysFromManifest(junk).size, 0);
});

test('the manifest is read once per page, remembered, and a failed read is retried', async () => {
  resetAvailableKeys();
  assert.equal(availableKeys().size, 0, 'nothing is known before the read');
  const calls = [];
  const ok = async (url) => {
    calls.push(url);
    return { ok: true, json: async () => ({ version: 1, entries: [{ key: 'masala_dosa', bytes: 1 }] }) };
  };
  const [first, second] = await Promise.all([loadAvailableKeys(ok), loadAvailableKeys(ok)]);
  assert.deepEqual([...first], ['masala_dosa']);
  assert.equal(first, second, 'two editors opened together share one answer');
  assert.deepEqual(calls, [MANIFEST_URL], 'one request');
  assert.equal(MANIFEST_URL, '/food-library/manifest.json');
  await loadAvailableKeys(ok);
  assert.equal(calls.length, 1, 'later calls make no request');
  assert.deepEqual([...availableKeys()], ['masala_dosa']);

  resetAvailableKeys();
  let attempts = 0;
  const flaky = async () => {
    attempts += 1;
    if (attempts === 1) throw new TypeError('Failed to fetch');
    if (attempts === 2) return { ok: false, json: async () => ({}) };
    if (attempts === 3) return { ok: true, json: async () => { throw new SyntaxError('Unexpected token <'); } };
    return { ok: true, json: async () => ({ entries: [{ key: 'dhokla' }] }) };
  };
  for (let i = 0; i < 3; i += 1) assert.equal((await loadAvailableKeys(flaky)).size, 0, `read ${i + 1} failed: no pictures, no exception`);
  assert.deepEqual([...(await loadAvailableKeys(flaky))], ['dhokla'], 'the next call tries again and now succeeds');
  assert.equal(attempts, 4);
  resetAvailableKeys();
});

// ── suggest ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('a name suggests only a dish that has a picture, in English, Hindi and Gujarati', () => {
  assert.deepEqual(keysOf(suggest('dosa', SOME)), ['masala_dosa'], 'the other dosas have no picture');
  assert.deepEqual(keysOf(suggest('Masala Dosa', SOME)), ['masala_dosa']);
  assert.deepEqual(keysOf(suggest('masaladosa', SOME)), ['masala_dosa'], 'spaces ignored');
  assert.deepEqual(keysOf(suggest('मसाला डोसा', SOME)), ['masala_dosa'], 'Hindi');
  assert.deepEqual(keysOf(suggest('મસાલા ઢોસા', SOME)), ['masala_dosa'], 'Gujarati');
  assert.deepEqual(keysOf(suggest('paneer', SOME)), ['paneer_tikka'], 'the other paneer dishes have none');
  assert.deepEqual(keysOf(suggest('dhokal', SOME)), ['dhokla'], 'a typo still finds it');
});

test('a dish without a picture, an unknown name, an empty name and an empty library suggest nothing', () => {
  assert.deepEqual(suggest('pani puri', SOME), [], 'pani puri is a catalogue dish with no picture here');
  assert.ok(matchLibrary('pani puri').length > 0, 'the premise: the matcher alone does find it');
  assert.deepEqual(suggest('xyzzy', SOME), []);
  assert.deepEqual(suggest('', SOME), []);
  assert.deepEqual(suggest('  ', SOME), []);
  assert.deepEqual(suggest('d', SOME), [], 'one letter is not a name yet');
  assert.deepEqual(suggest('dosa', new Set()), []);
  assert.deepEqual(suggest('dosa', SOME, 0), []);
  assert.deepEqual(suggest('dosa'), [], 'with nothing read from the manifest yet, nothing is suggested');
});

test('a dish with a picture is not crowded out by better matches that have none', () => {
  const everyPaneer = matchLibrary('paneer', FOOD_LIBRARY.length);
  assert.ok(everyPaneer.length > 6, 'the premise: more matches than the default limit');
  const last = everyPaneer[everyPaneer.length - 1].entry.key;
  assert.deepEqual(keysOf(suggest('paneer', new Set([last]))), [last]);
});

test('suggestions are best first and limited', () => {
  const dals = new Set(['dal_makhani', 'dal_tadka', 'dal_dhokli']);
  const found = suggest('dal', dals, 2);
  assert.equal(found.length, 2);
  assert.ok(found[0].score >= found[1].score);
  assert.equal(suggest('dal', dals, 10).length, 3);
});

test('a dish named in several languages is suggested once, at its best score', () => {
  const found = suggestAny(['', 'मसाला डोसा', 'dosa', 'Masala Dosa'], SOME);
  assert.deepEqual(keysOf(found), ['masala_dosa']);
  assert.equal(found[0].score, Math.max(...['मसाला डोसा', 'dosa', 'Masala Dosa'].map((name) => suggest(name, SOME)[0].score)));
  assert.deepEqual(keysOf(suggestAny(['dhokla', 'paneer tikka'], SOME)).sort(), ['dhokla', 'paneer_tikka']);
  assert.deepEqual(suggestAny(['', ' '], SOME), []);
  assert.deepEqual(suggestAny([], SOME), []);
  assert.equal(suggestAny(['dhokla', 'khaman', 'paneer tikka'], SOME, 2).length, 2);
});

// ── browse ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('browse groups the pictures that exist in the catalogue order and leaves out a group with none', () => {
  assert.deepEqual(groupsOf(browse(SOME)), [
    ['gujarati', ['dhokla', 'khaman']],
    ['north-veg', ['paneer_tikka']],
    ['south-indian', ['masala_dosa']],
  ]);
  const order = browse(new Set(FOOD_LIBRARY.map((entry) => entry.key))).map((section) => section.group);
  assert.deepEqual(order, [...GROUP_ORDER], 'with every picture present the groups come in GROUP_ORDER');
  assert.equal(browse(new Set(FOOD_LIBRARY.map((entry) => entry.key))).reduce((sum, section) => sum + section.entries.length, 0), 120);
  assert.deepEqual(browse(new Set()), []);
  assert.deepEqual(browse(), [], 'nothing read yet: nothing to browse');
});

test('browse searches by name, alias and script, and a short text is not a search', () => {
  assert.deepEqual(groupsOf(browse(SOME, 'dosa')), [['south-indian', ['masala_dosa']]]);
  assert.deepEqual(groupsOf(browse(SOME, '  Masala  Dosa ')), [['south-indian', ['masala_dosa']]]);
  assert.deepEqual(groupsOf(browse(SOME, 'ढोकला')), [['gujarati', ['dhokla']]], 'Hindi');
  assert.deepEqual(groupsOf(browse(SOME, 'ખમણ')), [['gujarati', ['khaman']]], 'Gujarati');
  assert.deepEqual(groupsOf(browse(SOME, 'tandoori paneer')), [['north-veg', ['paneer_tikka']]], 'an alias');
  assert.deepEqual(browse(SOME, 'pani puri'), [], 'a dish with no picture is not listed');
  assert.deepEqual(browse(SOME, 'zzzz'), []);
  assert.deepEqual(groupsOf(browse(SOME, 'd')), groupsOf(browse(SOME)), 'one letter shows everything');
  assert.deepEqual(groupsOf(browse(SOME, '')), groupsOf(browse(SOME)));
});

// ── The words ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const placeholders = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
const flatten = (node, path = []) => Object.entries(node).flatMap(([name, value]) => (typeof value === 'string' ? [[[...path, name].join('.'), value]] : flatten(value, [...path, name])));

test('the editor messages are complete in English, Hindi and Gujarati and name the same things', () => {
  const english = new Map(flatten(adminLibraryMessages.en));
  assert.ok(english.size >= 20);
  for (const lang of ['hi', 'gu']) {
    const other = new Map(flatten(adminLibraryMessages[lang]));
    assert.deepEqual([...other.keys()].sort(), [...english.keys()].sort(), `${lang} has exactly the English keys`);
    for (const [key, text] of other) {
      assert.ok(text.trim().length > 0, `${lang} ${key} is not empty`);
      assert.notEqual(text, english.get(key), `${lang} ${key} is translated`);
      assert.deepEqual(placeholders(text), placeholders(english.get(key)), `${lang} ${key} uses the same placeholders`);
    }
  }
  // Hindi and Gujarati are written in their own scripts, not Latin.
  assert.match(adminLibraryMessages.hi.suggest.use, /[ऀ-ॿ]/);
  assert.match(adminLibraryMessages.gu.suggest.use, /[઀-૿]/);
  assert.equal(adminLibraryMessages.en.suggest.use, 'Use the {name} picture?');
});

test('every library group has a name in every language', () => {
  const camel = (id) => id.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
  for (const lang of ['en', 'hi', 'gu']) {
    const names = adminLibraryMessages[lang].group;
    assert.deepEqual(Object.keys(names).sort(), GROUP_ORDER.map(camel).sort(), `${lang}: one name per group id`);
  }
});
