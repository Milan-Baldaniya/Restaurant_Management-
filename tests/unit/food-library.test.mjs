// src/lib/food-library/{catalog,match}.ts: the catalogue equals docs/menu/image-library-dishes.md row for row, the aliases do not collide, and the name matcher
// finds the right dish for the spellings an owner types (English, Hinglish, Hindi, Gujarati) and nothing for what is not on the list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FOOD_LIBRARY, GROUP_ORDER, libraryImagePath } from '../../src/lib/food-library/catalog.ts';
import { matchLibrary, normalizeName } from '../../src/lib/food-library/match.ts';

// ── The dish table ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const SECTION_GROUP = [
  ['Gujarati', 'gujarati'], ['Punjabi and North Indian', 'north-veg'], ['Non-veg', 'non-veg'], ['Breads and rice', 'breads-rice'], ['Thali', 'thali'],
  ['South Indian', 'south-indian'], ['Street food and snacks', 'street'], ['Chinese and soups', 'chinese-soups'], ['Fast food', 'fast-food'], ['Beverages', 'beverages'], ['Desserts', 'desserts'],
];

function readTable() {
  const rows = [];
  let group = null;
  for (const line of fs.readFileSync(new URL('../../docs/menu/image-library-dishes.md', import.meta.url), 'utf8').split(/\r?\n/)) {
    const heading = line.match(/^## (.+)$/);
    if (heading) group = SECTION_GROUP.find(([prefix]) => heading[1].startsWith(prefix))?.[1] ?? null;
    const cells = line.match(/^\| (\d+) \| (\S+) \| (.+?) \| (.+?) \| (.+?) \| (\S+) \| (.+) \|$/);
    if (cells) rows.push({ id: Number(cells[1]), key: cells[2], en: cells[3], hi: cells[4], gu: cells[5], diet: cells[6], group });
  }
  return rows;
}
const table = readTable();
const squash = (text) => normalizeName(text).replace(/ /g, '');
const keysOf = (text, limit = 8) => matchLibrary(text, limit).map((m) => m.entry.key);

test('the dish table has 120 rows with unique keys of the right shape', () => {
  assert.equal(table.length, 120);
  assert.deepEqual(table.map((r) => r.id), Array.from({ length: 120 }, (_, i) => i + 1), 'row ids run 1 to 120');
  assert.equal(new Set(table.map((r) => r.key)).size, 120);
  for (const row of table) assert.match(row.key, /^[a-z0-9_]+$/, row.key);
  for (const row of table) assert.ok(row.group, `${row.key} sits under a known section`);
  for (const row of table) assert.ok(['veg', 'non_veg', 'egg'].includes(row.diet), `${row.key}: ${row.diet}`);
});

test('the catalogue equals the dish table, row for row', () => {
  assert.equal(FOOD_LIBRARY.length, 120);
  assert.deepEqual(FOOD_LIBRARY.map((e) => e.key), table.map((r) => r.key), 'same keys in the same order');
  for (const [i, row] of table.entries()) {
    const entry = FOOD_LIBRARY[i];
    assert.deepEqual(entry.name, { en: row.en, hi: row.hi, gu: row.gu }, `${row.key}: names`);
    assert.equal(entry.diet, row.diet, `${row.key}: diet`);
    assert.equal(entry.group, row.group, `${row.key}: group`);
  }
});

test('every entry has English, Hindi and Gujarati text in the right script', () => {
  for (const e of FOOD_LIBRARY) {
    assert.ok(e.name.en.trim() && e.name.hi.trim() && e.name.gu.trim(), e.key);
    assert.match(e.name.hi, /[\u0900-\u097f]/, `${e.key}: Hindi is Devanagari`);
    assert.match(e.name.gu, /[\u0a80-\u0aff]/, `${e.key}: Gujarati is Gujarati script`);
    assert.match(e.name.en, /[A-Za-z]/, e.key);
  }
});

test('the groups: every one is listed in GROUP_ORDER, once, and has dishes', () => {
  assert.equal(new Set(GROUP_ORDER).size, GROUP_ORDER.length);
  assert.deepEqual([...GROUP_ORDER].sort(), [...new Set(FOOD_LIBRARY.map((e) => e.group))].sort());
  assert.deepEqual(GROUP_ORDER, SECTION_GROUP.map(([, id]) => id), 'the order of the table sections');
});

test('the picture path of a dish', () => {
  assert.equal(libraryImagePath('masala_dosa'), '/food-library/masala_dosa.webp');
});

// ── Aliases ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('aliases are plain lowercase search spellings, each written once', () => {
  for (const e of FOOD_LIBRARY) {
    assert.ok(e.aliases.length >= 1, `${e.key} has aliases`);
    assert.equal(new Set(e.aliases).size, e.aliases.length, `${e.key}: duplicate alias`);
    for (const a of e.aliases) {
      assert.equal(a, a.trim().toLowerCase(), `${e.key}: ${a}`);
      assert.match(a, /^[a-z0-9 ]{2,}$/, `${e.key}: ${a} is Latin letters, digits and spaces`);
    }
    const spellings = new Set([normalizeName(e.name.en)]);
    for (const a of e.aliases) {
      assert.ok(!spellings.has(normalizeName(a)), `${e.key}: "${a}" is already found by the name or another alias`);
      spellings.add(normalizeName(a));
    }
  }
});

test('no alias or name is the same as another dish (spaces ignored)', () => {
  const owner = new Map();
  const clashes = [];
  for (const e of FOOD_LIBRARY) {
    for (const text of [e.name.en, e.name.hi, e.name.gu, ...e.aliases]) {
      for (const form of new Set([normalizeName(text), squash(text)])) {
        const previous = owner.get(form);
        if (previous && previous !== e.key) clashes.push(`"${text}" of ${e.key} equals a spelling of ${previous}`);
        owner.set(form, e.key);
      }
    }
  }
  assert.deepEqual(clashes, []);
});

test('no wrong equivalence: dal fry is not dal tadka, raj kachori is not kachori', () => {
  const all = FOOD_LIBRARY.flatMap((e) => e.aliases.map((a) => normalizeName(a)));
  assert.ok(!all.includes(normalizeName('dal fry')));
  assert.ok(!all.includes(normalizeName('raj kachori')));
  assert.deepEqual(keysOf('dal fry'), []);
});

// ── normalizeName ───────────────────────────────────────────────────────────────────────────────────────────────────────────
test('normalizeName: case, accents, punctuation and spaces', () => {
  assert.equal(normalizeName('  Masala   DOSA!! '), 'masala dosa');
  assert.equal(normalizeName('Café Crème'), 'cafe creme');
  assert.equal(normalizeName('Chaas (Buttermilk)'), 'chas butermilk');
  assert.equal(normalizeName('chicken-65'), 'chicken 65');
  assert.equal(normalizeName('ma\u200dsala'), 'masala', 'zero-width joiners go');
  assert.equal(normalizeName(''), '');
  assert.equal(normalizeName(undefined), '');
});

test('normalizeName: the small Hinglish folds', () => {
  assert.equal(normalizeName('gulab jaamun'), 'gulab jamun', 'a doubled letter is one');
  assert.equal(normalizeName('tikka'), 'tika');
  assert.equal(normalizeName('phafda'), 'fafda', 'ph is f');
  assert.equal(normalizeName('idly'), 'idli', 'a final y is i');
  assert.equal(normalizeName('chilly'), 'chili');
  assert.equal(normalizeName('Paneer-Tikka (dry)'), 'paner tika dri');
  assert.equal(normalizeName('my'), 'my', 'a two-letter word is left alone');
  assert.equal(normalizeName('naan'), normalizeName('nan'));
  assert.notEqual(normalizeName('dosa'), normalizeName('dose'), 'a different vowel is a different word');
  assert.notEqual(normalizeName('tikki'), normalizeName('tikka'));
});

test('normalizeName: Hindi and Gujarati letters are kept, only spelling slips are folded', () => {
  assert.equal(normalizeName('पनीर'), normalizeName('पनिर'), 'long and short i');
  assert.equal(normalizeName('\u091c\u093c'), normalizeName('\u091c'), 'the nukta dot');
  assert.equal(normalizeName('\u0915\u0922\u093c\u0940'), normalizeName('कढी'));
  assert.equal(normalizeName('ऊंधियू'), normalizeName('उंधियु'));
  assert.equal(normalizeName('ખીર'), normalizeName('ખિર'));
  assert.equal(normalizeName('ઢોકળા'), normalizeName('ઢોકલા'), 'the two la letters');
  assert.equal(normalizeName('ढोकलाँ'), normalizeName('ढोकलां'), 'chandrabindu and anusvara');
  assert.match(normalizeName('पनीर टिक्का'), /^[\u0900-\u097f ]+$/, 'still Devanagari');
  assert.match(normalizeName('ઢોકળા'), /^[\u0a80-\u0aff]+$/, 'still Gujarati');
  assert.equal(normalizeName('मम'), 'मम', 'no letter of an Indian script is collapsed');
  assert.equal(normalizeName('ચિકન ૬૫'), 'ચિકન 65', 'Indian digits become Western');
  assert.equal(normalizeName('चिकन ६५'), 'चिकन 65');
});

// ── Matching ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// [what the owner types, the dish that must come first]
const FIRST = [
  ['masala dosa', 'masala_dosa'], ['Masala Dosa', 'masala_dosa'], ['MASALA   DOSA!', 'masala_dosa'], ['masaladosa', 'masala_dosa'], ['masala dosai', 'masala_dosa'],
  ['paneer butter', 'paneer_butter_masala'], ['paneer makhani', 'paneer_butter_masala'], ['butter paneer masala', 'paneer_butter_masala'],
  ['gulab jamun', 'gulab_jamun'], ['gulabjamun', 'gulab_jamun'], ['gulab jaamun', 'gulab_jamun'], ['gulab jaman', 'gulab_jamun'], ['ghulab jamun', 'gulab_jamun'],
  ['chai', 'masala_chai'], ['tea', 'masala_chai'], ['cutting chai', 'masala_chai'],
  ['dal makhni', 'dal_makhani'], ['daal tadka', 'dal_tadka'], ['dal tarka', 'dal_tadka'],
  ['wada pav', 'vada_pav'], ['vadapav', 'vada_pav'],
  ['pani poori', 'pani_puri'], ['panipuri', 'pani_puri'], ['golgappa', 'pani_puri'],
  ['pavbhaji', 'pav_bhaji'], ['pao bhaji', 'pav_bhaji'],
  ['chole bhatura', 'chole_bhature'], ['chole', 'chole_masala'], ['chana masala', 'chole_masala'],
  ['idli', 'idli_sambar'], ['idly', 'idli_sambar'], ['idly sambhar', 'idli_sambar'],
  ['dhokala', 'dhokla'], ['khaman dhokla', 'khaman'],
  ['vegetable biryani', 'veg_biryani'], ['chiken biryani', 'chicken_biryani'], ['chicken biriyani', 'chicken_biryani'],
  ['chicken 65', 'chicken_65'], ['chicken65', 'chicken_65'], ['chicken sixty five', 'chicken_65'],
  ['tandori roti', 'tandoori_roti'], ['panir tikka', 'paneer_tikka'], ['paneer tikka', 'paneer_tikka'],
  ['chow mein', 'veg_hakka_noodles'], ['chicken chowmein', 'chicken_noodles'], ['sunday', 'ice_cream_sundae'],
  ['kheer', 'kheer'], ['khir', 'kheer'], ['lassi', 'sweet_lassi'], ['mango lassi', 'mango_lassi'], ['buttermilk', 'chaas'],
  ['पनीर टिक्का', 'paneer_tikka'], ['पनिर टिक्का', 'paneer_tikka'], ['मसाला डोसा', 'masala_dosa'], ['गुलाब जामुन', 'gulab_jamun'],
  ['ઢોકળા', 'dhokla'], ['ઢોકલા', 'dhokla'], ['ખમણ', 'khaman'], ['દાળ ઢોકળી', 'dal_dhokli'], ['ચિકન ૬૫', 'chicken_65'], ['ચા', 'masala_chai'],
];
for (const [typed, key] of FIRST) {
  test(`typing "${typed}" puts ${key} first`, () => {
    const found = matchLibrary(typed);
    assert.ok(found.length > 0, 'something is found');
    assert.equal(found[0].entry.key, key, found.map((m) => `${m.entry.key}:${m.score}:${m.reason}`).join(' '));
  });
}

// [what the owner types, every dish that must be listed, and no others than these]
const SETS = [
  ['pizza', ['margherita_pizza', 'farmhouse_pizza', 'paneer_pizza']],
  ['dal', ['dal_makhani', 'dal_tadka', 'dal_dhokli']],
  ['burger', ['veg_burger', 'cheese_burger', 'chicken_burger']],
  ['biryani', ['chicken_biryani', 'mutton_biryani', 'egg_biryani', 'veg_biryani']],
  ['thali', ['gujarati_thali', 'punjabi_thali', 'south_indian_thali', 'special_thali']],
  ['momos', ['veg_momos', 'chicken_momos']],
  ['pasta', ['white_sauce_pasta', 'red_sauce_pasta']],
  ['soup', ['tomato_soup', 'sweet_corn_soup']],
  ['\u092a\u093f\u091c\u093c\u094d\u091c\u093c\u093e', ['margherita_pizza', 'farmhouse_pizza', 'paneer_pizza']],
  ['पिज्जा', ['margherita_pizza', 'farmhouse_pizza', 'paneer_pizza']],
  ['થાળી', ['gujarati_thali', 'punjabi_thali', 'south_indian_thali', 'special_thali']],
  ['biriyani', ['chicken_biryani', 'mutton_biryani', 'egg_biryani', 'veg_biryani']],
];
for (const [typed, keys] of SETS) {
  test(`typing "${typed}" lists exactly ${keys.length} dishes`, () => {
    assert.deepEqual(keysOf(typed, 20).sort(), [...keys].sort());
  });
}

test('"dosa" lists the dosas, Masala Dosa first', () => {
  const found = keysOf('dosa', 20);
  assert.equal(found[0], 'masala_dosa');
  assert.deepEqual([...found].sort(), ['cheese_dosa', 'masala_dosa', 'mysore_masala_dosa', 'plain_dosa', 'rava_dosa']);
});

test('a prefix is found while the owner is still typing', () => {
  assert.equal(keysOf('paneer tik')[0], 'paneer_tikka');
  assert.equal(keysOf('masala d')[0], 'masala_dosa');
  assert.equal(keysOf('chicken b').slice(0, 2).sort().join(), 'chicken_biryani,chicken_burger');
  assert.equal(keysOf('gulab')[0], 'gulab_jamun');
  assert.equal(keysOf('veg')[0], 'veg_biryani', 'the common dish wins a tie');
  assert.deepEqual(keysOf('paneer').slice(0, 2), ['paneer_butter_masala', 'paneer_tikka']);
});

test('a prefix that ends on a word beats one that stops inside a word: "bhaji" is Pav Bhaji, not Bhajiya', () => {
  assert.deepEqual(keysOf('bhaji'), ['pav_bhaji', 'bhajiya']);
  assert.deepEqual(keysOf('masala').slice(0, 2).sort(), ['masala_chai', 'masala_dosa'], 'and Chaas is not found through its alias Masala Chaas');
});

test('a longer name that holds a library dish finds that dish, a one-word dish inside a longer name does not', () => {
  assert.deepEqual(keysOf('special masala dosa'), ['masala_dosa']);
  assert.deepEqual(keysOf('paneer tikka masala'), ['paneer_tikka']);
  assert.deepEqual(keysOf('veg hakka noodles with egg'), ['veg_hakka_noodles']);
  assert.deepEqual(keysOf('raj kachori'), [], 'kachori alone is too little to say it is the same dish');
});

test('a typo is forgiven only when nothing better matches, and only on a name of 5 letters or more', () => {
  assert.equal(matchLibrary('ghulab jamun')[0].reason, 'typo');
  assert.deepEqual(keysOf('panir', 20).includes('palak_paneer'), true);
  assert.deepEqual(keysOf('dosai', 20).sort(), ['cheese_dosa', 'masala_dosa', 'mysore_masala_dosa', 'plain_dosa', 'rava_dosa']);
  assert.deepEqual(keysOf('kheem'), [], 'a 5-letter text next to a 5-letter name is not enough: kheer is 4 letters once normalised');
  assert.deepEqual(keysOf('dail'), []);
});

test('what is not on the list finds nothing', () => {
  for (const typed of ['xyzzy', 'qwerty', 'asdf', 'pepsi', 'sushi', 'ramen', 'upma', 'pongal', 'lemon rice', 'idli vada', 'chicken lollipop', 'dal fry', 'raj kachori']) {
    assert.deepEqual(keysOf(typed), [], typed);
  }
});

test('an empty or one-letter text finds nothing', () => {
  for (const typed of ['', ' ', '   ', 'a', 'd', 'x', '!', '5', 'क', 'ચ', '. .']) assert.deepEqual(matchLibrary(typed), [], JSON.stringify(typed));
  assert.deepEqual(matchLibrary(undefined), []);
  assert.deepEqual(matchLibrary(null), []);
});

test('the limit, the order and the reasons', () => {
  assert.equal(matchLibrary('paneer').length, 6, 'the default limit is 6');
  assert.equal(matchLibrary('paneer', 3).length, 3);
  assert.equal(matchLibrary('paneer', 20).length, 10, 'every dish with paneer in its name');
  assert.deepEqual(matchLibrary('paneer', 0), []);
  for (const typed of ['paneer', 'dosa', 'chicken', 'masala', 'biriyani']) {
    const found = matchLibrary(typed, 20);
    for (let i = 1; i < found.length; i += 1) assert.ok(found[i - 1].score >= found[i].score, `${typed}: scores fall`);
    assert.equal(new Set(found.map((m) => m.entry.key)).size, found.length, `${typed}: a dish once`);
  }
  assert.equal(matchLibrary('masala dosa')[0].reason, 'name');
  assert.equal(matchLibrary('masala dosai')[0].reason, 'alias');
  assert.equal(matchLibrary('paneer tik')[0].reason, 'prefix');
  assert.equal(matchLibrary('pizza')[0].reason, 'words');
  assert.equal(matchLibrary('masala dosa')[0].score, 100);
  assert.ok(matchLibrary('masala dosai')[0].score < 100 && matchLibrary('masala dosai')[0].score > matchLibrary('dosa')[0].score);
});

test('an alias counts as a prefix only when the text is most of it: typing aloo does not list Samosa through Aloo Samosa', () => {
  assert.ok(!keysOf('aloo', 20).includes('samosa'), 'Aloo Samosa is an alias; typing aloo must not list Samosa');
  assert.ok(!keysOf('veg', 20).includes('aloo_tikki_chaat'));
  assert.ok(keysOf('aloo samos').includes('samosa'), 'but nearly all of it does');
});

test('every name and every alias finds its own dish first', () => {
  for (const e of FOOD_LIBRARY) {
    for (const text of [e.name.en, e.name.hi, e.name.gu, ...e.aliases]) {
      assert.equal(matchLibrary(text)[0]?.entry.key, e.key, `${JSON.stringify(text)} should find ${e.key}`);
    }
  }
});

test('spaces do not matter: every name found with its spaces removed', () => {
  for (const e of FOOD_LIBRARY) assert.equal(matchLibrary(e.name.en.replace(/[^A-Za-z0-9]/g, ''))[0]?.entry.key, e.key, e.name.en);
});

test('one missing letter is forgiven for almost every dish (a doubled letter that folds away can leave two edits)', () => {
  let tried = 0;
  const missed = [];
  for (const e of FOOD_LIBRARY) {
    const letters = [...e.name.en].map((c, i) => [c, i]).filter(([c]) => /[a-z]/i.test(c));
    if (letters.length < 7) continue;
    const at = letters[Math.floor(letters.length / 2)][1];
    tried += 1;
    if (!keysOf(e.name.en.slice(0, at) + e.name.en.slice(at + 1), 6).includes(e.key)) missed.push(e.key);
  }
  assert.ok(tried > 90, `tried ${tried}`);
  assert.ok(missed.length <= tried * 0.05, `missed ${missed.join(', ')}`);
});
