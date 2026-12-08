// The owner's side of combos made of the menu's own dishes (docs/menu/combo-spec.md, docs/menu/CONTRACT-D.md lane D3), run against the REAL demo adapter over a fake browser
// storage: "Show on the menu" is saved and read back, a combo is saved as links, the demo refuses the links the database trigger refuses (with the same words), copying a combo to
// other dishes is all or nothing, a refusal is explained in the person's language, and the activity log reads the changes as sentences.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';
import { messageOf, keysOf, placeholdersOf, sayIn } from './helpers/admin-messages.mjs';

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => void store.set(key, String(value)),
    removeItem: (key) => void store.delete(key),
  },
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {
    return true;
  },
  setInterval: (...args) => globalThis.setInterval(...args),
  clearInterval: (...args) => globalThis.clearInterval(...args),
};

registerAtAlias();
const { readDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_RESTAURANT } = await import('../../src/lib/services/mock/demo-data.ts');
const { adminCatalog } = await import('../../src/lib/services/mock/admin-catalog.ts');
const { saveErrorKey } = await import('../../src/components/admin/catalog/catalog-utils.ts');
const { describeEntry } = await import('../../src/components/admin/orders/activity-sentences.ts');
const { combosUsing, isCombo, linkedItemIds } = await import('../../src/lib/menu/links.ts');
const { comboFromGroups, groupsFromCombo, newComboGroups, splitGroups } = await import('../../src/lib/menu/combo-draft.ts');

beforeEach(() => store.clear());

const R = DEMO_RESTAURANT;
const { menu } = adminCatalog;
const dishes = async () => (await menu.list(R)).flatMap((category) => category.items);
const dish = async (id) => (await dishes()).find((d) => d.id === id);
const snapshot = () => JSON.stringify(readDb().menu);
const refusal = async (promise) => {
  const before = snapshot();
  let message = '';
  await assert.rejects(promise, (error) => {
    message = error.message;
    return true;
  });
  assert.equal(snapshot(), before, 'a refused write changes nothing');
  return message;
};

const blank = (over) => ({ id: '', categoryId: 'cat-drinks', name: { en: 'Thing' }, description: {}, price: 100, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, ...over });

/** A combo draft built the way the editor builds one: included dishes, a "choose one of" group, optional dishes, each from dishes picked off the menu. */
async function comboOptions(parts) {
  const all = await dishes();
  const byId = new Map(all.map((d) => [d.id, d]));
  const pick = (ids) => ids.map((id) => byId.get(id));
  let groups = [];
  for (const [mode, ids, title] of parts) {
    const taken = new Set(groups.flatMap((g) => [g.id, ...g.choices.map((c) => c.id)]));
    const made = newComboGroups(mode, pick(ids), taken);
    groups = [...groups, ...made.map((g) => (mode === 'choose' ? { ...g, en: title } : g))];
  }
  const built = groupsFromCombo(groups, (id) => byId.get(id));
  assert.deepEqual(built.problems, []);
  return built.groups;
}

test('every dish carries "Show on the menu", like the live adapter: a seeded dish that never said so is on the menu, and a dish kept off it says so', async () => {
  const all = await dishes();
  for (const d of all) assert.equal(typeof d.isListed, 'boolean', d.id);
  assert.equal(all.find((d) => d.id === 'dal-makhani').isListed, true);
  const hidden = all.filter((d) => d.isListed === false);
  for (const d of hidden) assert.equal(isCombo(d), false, `${d.id} is a solo dish kept off the menu`);
});

test('saving a dish keeps "Show on the menu": set, kept when a caller does not say, and on for a new dish', async () => {
  const before = await dish('masala-chaas');
  const hidden = await menu.saveItem(R, { ...before, isListed: false });
  assert.equal(hidden.isListed, false);
  assert.equal(readDb().menu.flatMap((c) => c.items).find((d) => d.id === 'masala-chaas').isListed, false);
  // A caller that does not know the field (a price edit sends the dish it read, but an older screen may not) must not put the dish back on the menu.
  const { isListed, ...without } = hidden;
  assert.equal(isListed, false);
  assert.equal((await menu.saveItem(R, { ...without, price: 55 })).isListed, false);
  assert.equal((await dish('masala-chaas')).isListed, false);
  assert.equal((await menu.saveItem(R, { ...hidden, isListed: true })).isListed, true);
  assert.equal((await menu.saveItem(R, blank({ name: { en: 'Jaljeera' } }))).isListed, true);
  assert.equal((await menu.saveItem(R, blank({ name: { en: 'Chips' }, isListed: false }))).isListed, false);
});

test('a combo is saved as links to dishes of the menu and read back unchanged, with the counts, the charge and the default', async () => {
  const options = await comboOptions([
    ['included', ['butter-naan']],
    ['choose', ['paneer-tikka', 'hara-bhara-kebab'], 'Starter'],
    ['optional', ['masala-chaas', 'sweet-lassi']],
  ]);
  options[0].choices[0].qty = 2;
  options[1].choices[1].delta = 40;
  options[1].choices[0].isDefault = true;
  const saved = await menu.saveItem(R, blank({ name: { en: 'Naan meal' }, price: 199, categoryId: 'cat-mains', options }));
  assert.equal(isCombo(saved), true);
  const read = await dish(saved.id);
  assert.deepEqual(read.options, saved.options);
  assert.deepEqual(linkedItemIds(read.options), ['butter-naan', 'paneer-tikka', 'hara-bhara-kebab', 'masala-chaas', 'sweet-lassi']);
  assert.deepEqual(read.options[0].choices[0], { id: options[0].choices[0].id, name: { en: 'Butter naan', hi: 'बटर नान', gu: 'બટર નાન' }, delta: 0, available: true, itemId: 'butter-naan', qty: 2, isDefault: true });
  assert.deepEqual(read.options[1].choices.map((c) => [c.itemId, c.delta, c.isDefault === true]), [['paneer-tikka', 0, true], ['hara-bhara-kebab', 40, false]]);
  assert.deepEqual([read.options[2].kind, read.options[2].min, read.options[2].max], ['multi', 0, 2]);
  // The editor reads the same groups back as combo parts and typed groups.
  assert.deepEqual(splitGroups(read.options).typed, []);
  assert.deepEqual(comboFromGroups(splitGroups(read.options).combo).map((g) => g.mode), ['included', 'choose', 'optional']);
  assert.ok(combosUsing(await dishes(), 'butter-naan').map((d) => d.id).includes(saved.id), 'the screens can name the combos that use a dish');
});

test('the demo refuses the links the database refuses, in the same order and with the same words, and changes nothing', async () => {
  const meal = await menu.saveItem(R, blank({ name: { en: 'Naan meal' }, categoryId: 'cat-mains', options: await comboOptions([['included', ['butter-naan']]]) }));
  const link = (target) => comboOptions([['included', ['masala-chaas']]]).then((options) => options.map((g) => ({ ...g, choices: g.choices.map((c) => ({ ...c, itemId: target })) })));

  // A link to the dish itself.
  const chaas = await dish('masala-chaas');
  assert.equal(await refusal(menu.saveItem(R, { ...chaas, options: await link('masala-chaas') })), 'menu-link-self');
  // A dish that is not on the menu.
  assert.equal(await refusal(menu.saveItem(R, { ...chaas, options: await link('no-such-dish') })), 'menu-link-missing');
  // Another combo: no nesting.
  assert.equal(await refusal(menu.saveItem(R, { ...chaas, options: await link(meal.id) })), 'menu-link-nested');
  // A dish that a combo uses cannot become a combo, whatever it links to: this check comes first.
  const naan = await dish('butter-naan');
  assert.equal(await refusal(menu.saveItem(R, { ...naan, options: await link('sweet-lassi') })), 'menu-link-used');
  assert.equal(await refusal(menu.saveItem(R, { ...naan, options: await link('butter-naan') })), 'menu-link-used');
  // The same for a new dish: nothing links to it yet, so only the links count.
  assert.equal(await refusal(menu.saveItem(R, blank({ name: { en: 'Nested' }, options: await link(meal.id) }))), 'menu-link-nested');
  // A count outside 1 to 10 is the options check.
  const bad = (await link('sweet-lassi')).map((g) => ({ ...g, choices: g.choices.map((c) => ({ ...c, qty: 11 })) }));
  assert.equal(await refusal(menu.saveItem(R, { ...chaas, options: bad })), 'options-invalid');

  // Every refusal is a sentence the owner can read, in each language.
  assert.deepEqual(['menu-link-self', 'menu-link-missing', 'menu-link-nested', 'menu-link-used', 'options-invalid'].map((m) => saveErrorKey(new Error(m))), [
    'adminCatalog.combo.errSelf', 'adminCatalog.combo.errMissing', 'adminCatalog.combo.errNested', 'adminCatalog.combo.errUsed', 'adminCatalog.dish.errOptions',
  ]);
});

test('the database words reach the same sentences: the trigger texts and the check violation by name', () => {
  const live = (message, code = '23514') => Object.assign(new Error(message), { code });
  assert.equal(saveErrorKey(live('menu-link-self: a combo cannot contain itself')), 'adminCatalog.combo.errSelf');
  assert.equal(saveErrorKey(live('menu-link-missing: a dish in this combo is not on this menu')), 'adminCatalog.combo.errMissing');
  assert.equal(saveErrorKey(live('menu-link-nested: a combo cannot contain another combo')), 'adminCatalog.combo.errNested');
  assert.equal(saveErrorKey(live('menu-link-used: this dish is part of another combo, so it cannot be a combo itself')), 'adminCatalog.combo.errUsed');
  assert.equal(saveErrorKey(live('new row for relation "menu_items" violates check constraint "menu_items_options_valid"')), 'adminCatalog.dish.errOptions');
  assert.equal(saveErrorKey(live('something nobody planned for')), 'adminCatalog.shared.saveError');
  for (const lang of ['en', 'hi', 'gu']) for (const key of ['errSelf', 'errMissing', 'errNested', 'errUsed']) assert.ok((messageOf(lang, `adminCatalog.combo.${key}`) ?? '').length > 20, `${lang} ${key}`);
});

test('copying a combo to other dishes copies the links, all or nothing: the dishes the database would refuse stop the whole copy', async () => {
  const options = await comboOptions([['included', ['butter-naan']], ['choose', ['paneer-tikka', 'hara-bhara-kebab'], 'Starter']]);
  const meal = await menu.saveItem(R, blank({ name: { en: 'Naan meal' }, categoryId: 'cat-mains', options }));
  const other = await menu.saveItem(R, blank({ name: { en: 'Lassi pack' }, options: await comboOptions([['included', ['sweet-lassi']]]) }));

  // The groups of a combo that is not saved yet, copied onto one of its own dishes: the database says menu-link-self and writes nothing, not even for the other dish.
  const unsaved = await comboOptions([['included', ['masala-chaas']]]);
  assert.equal(await refusal(menu.bulkUpdate(R, ['egg-bhurji', 'masala-chaas'], { options: unsaved })), 'menu-link-self');
  assert.equal((await dish('egg-bhurji')).options.length, 0);
  // A combo that IS saved uses its dishes, so copying it onto one of them is the "used" refusal (that check comes first).
  assert.equal(await refusal(menu.bulkUpdate(R, ['egg-bhurji', 'butter-naan'], { options: meal.options })), 'menu-link-used');
  // A dish that another combo uses cannot get the links.
  assert.equal(await refusal(menu.bulkUpdate(R, ['egg-bhurji', 'sweet-lassi'], { options: meal.options })), 'menu-link-used');
  // A dish that is itself a combo can be copied onto (its parts are replaced), and the links come through as they are.
  await menu.bulkUpdate(R, ['egg-bhurji', other.id], { options: meal.options });
  assert.deepEqual((await dish('egg-bhurji')).options, meal.options);
  assert.deepEqual((await dish(other.id)).options, meal.options);
  const users = combosUsing(await dishes(), 'butter-naan').map((d) => d.id);
  for (const id of ['egg-bhurji', meal.id, other.id]) assert.ok(users.includes(id), id);
  // Copying to the combo's own dishes of a COMBO that nothing else uses is fine, and sizes and extras still copy as before.
  await menu.bulkUpdate(R, ['gulab-jamun'], { options: [{ id: 'xtra0001', name: { en: 'Extras' }, kind: 'multi', min: 0, max: 1, choices: [{ id: 'cream001', name: { en: 'Cream' }, delta: 10, available: true }] }] });
  assert.equal((await dish('gulab-jamun')).options[0].choices[0].name.en, 'Cream');
});

test('a dish deleted behind the editor\'s back leaves a dangling link the editor reports and refuses to save, never a free choice', async () => {
  const meal = await menu.saveItem(R, blank({ name: { en: 'Naan meal' }, categoryId: 'cat-mains', options: await comboOptions([['included', ['butter-naan']], ['choose', ['paneer-tikka', 'hara-bhara-kebab'], 'Starter']]) }));
  await menu.deleteItem(R, 'hara-bhara-kebab');
  const all = await dishes();
  const byId = new Map(all.map((d) => [d.id, d]));
  const reopened = comboFromGroups(splitGroups((await dish(meal.id)).options).combo);
  const built = groupsFromCombo(reopened, (id) => byId.get(id));
  assert.deepEqual(built.problems, ['combo-missing']);
  assert.equal(built.groups[1].choices[1].itemId, 'hara-bhara-kebab', 'the link is kept until the owner removes it');
  // The adapter itself refuses the save too, like the database: a combo cannot point at a dish that is not there.
  assert.equal(await refusal(menu.saveItem(R, { ...(await dish(meal.id)), name: { en: 'Naan meal 2' } })), 'menu-link-missing');
});

test('the combo messages say the same things in all three languages: every placeholder is in every language', () => {
  const groups = ['adminCatalog.combo', 'adminCatalog.copy', 'adminCatalog.activity', 'adminCatalog.row', 'adminCatalog.dish'];
  const keys = keysOf('adminCatalog', 'en').filter((key) => groups.some((group) => key.startsWith(`${group}.`)));
  assert.ok(keys.length > 100);
  for (const key of keys) {
    const english = messageOf('en', key);
    for (const lang of ['hi', 'gu']) {
      const text = messageOf(lang, key);
      assert.ok(text && text.trim() !== '', `${lang} ${key} has words`);
      assert.deepEqual(placeholdersOf(text), placeholdersOf(english), `${lang} ${key} names the same things as English`);
    }
  }
  // Real Hindi and Gujarati, not English left in: the words a combo owner reads most.
  for (const key of ['combo.title', 'combo.addIncluded', 'combo.addChoose', 'combo.removedFromMenu', 'dish.listed', 'row.notListed']) {
    assert.match(messageOf('hi', `adminCatalog.${key}`), /[ऀ-ॿ]/, `hi ${key}`);
    assert.match(messageOf('gu', `adminCatalog.${key}`), /[઀-૿]/, `gu ${key}`);
  }
});

// ── The activity log ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const baseIn = (lang) => ({ t: sayIn(lang), currency: (n) => `₹${n}`, date: (iso) => iso, list: (items) => items.join(lang === 'en' ? ' and ' : ' और ') });
const entry = (changes) => ({ id: '1', at: '2026-12-10T10:00:00.000Z', actor: null, action: 'update', entity: 'menu_items', entityId: null, changes: { _label: 'Naan meal', ...changes } });
const say = (changes, lang = 'en') => describeEntry(entry(changes), baseIn(lang), 'Asha');
const linkedGroup = { id: 'inclnaan', name: { en: 'Included' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'cnaan001', name: { en: 'Butter naan' }, delta: 0, available: true, default: true, itemId: 'f6a1c1d2-0000-4000-8000-000000000001', qty: 2 }] };
const typedGroup = { id: 'size0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'half0001', name: { en: 'Half' }, delta: 0, available: true }] };

test('putting a dish on or off the guest menu is one sentence', () => {
  assert.equal(say({ is_listed: { from: true, to: false } }).text, 'Asha took Naan meal off the guest menu');
  assert.equal(say({ is_listed: { from: false, to: true } }).text, 'Asha put Naan meal on the guest menu');
  assert.match(say({ is_listed: { from: true, to: false } }, 'hi').text, /^Asha ने Naan meal को गेस्ट मेन्यू से हटाया$/);
  assert.match(say({ is_listed: { from: true, to: false } }, 'gu').text, /^Asha એ Naan meal ને ગેસ્ટ મેનુમાંથી કાઢી$/);
  // With other changes at once it is a list of what changed, the column named in words.
  const both = say({ is_listed: { from: true, to: false }, price: { from: 100, to: 120 } }).text;
  assert.match(both, /shown on the menu/);
  assert.match(both, /price/);
  assert.equal(say({ is_listed: { from: true, to: 'maybe' } }).text.length > 0, true, 'an odd value never breaks it');
});

test('a combo\'s dishes are said in words: it became a combo, stopped being one, or had its dishes changed; never the JSON of the groups', () => {
  assert.equal(say({ options: { from: [], to: [linkedGroup] } }).text, 'Asha made Naan meal a combo');
  assert.equal(say({ options: { from: [typedGroup], to: [linkedGroup, typedGroup] } }).text, 'Asha made Naan meal a combo');
  assert.equal(say({ options: { from: [linkedGroup], to: [] } }).text, 'Asha turned the combo Naan meal back into a single dish');
  assert.equal(say({ options: { from: [linkedGroup], to: [typedGroup] } }).text, 'Asha turned the combo Naan meal back into a single dish');
  assert.equal(say({ options: { from: [linkedGroup], to: [linkedGroup, { ...linkedGroup, id: 'inclmore' }] } }).text, 'Asha changed the dishes in the combo Naan meal');
  for (const lang of ['hi', 'gu']) {
    for (const [from, to] of [[[], [linkedGroup]], [[linkedGroup], []], [[linkedGroup], [linkedGroup, linkedGroup]]]) {
      const text = say({ options: { from, to } }, lang).text;
      assert.doesNotMatch(text, /\{|options|itemId|cnaan001/, text);
      assert.match(text, /Naan meal/);
    }
  }
  // Sizes and extras alone read as before.
  assert.equal(say({ options: { from: [], to: [typedGroup] } }).text, 'Asha added sizes or extras to Naan meal');
  // An odd value never breaks it.
  assert.ok(say({ options: { from: null, to: 'x' } }).text.length > 0);
  assert.ok(say({ options: { from: [{ choices: 'nope' }, null, 3], to: [{ choices: [null, { itemId: 5 }] }] } }).text.length > 0);
});
