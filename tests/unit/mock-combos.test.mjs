// Combos made of the menu's own dishes, in the demo restaurant (docs/menu/combo-spec.md, lane D2 of docs/menu/CONTRACT-D.md). The demo must behave exactly like the live
// database, so the rows of tests/db/menu-combos.test.mjs are repeated here against the REAL mock modules over a fake browser storage: what the guest menu returns (the
// dish's live names and availability, an unlisted dish left out), what ordering a combo does (price, snapshot with itemId and qty, a sold-out or deleted part, the only
// chips sold out, an unlisted dish ordered alone), that an offer on a dish does not count it inside a combo, that the seeded order history is exactly what it was before
// the showcase combo existed, that no basket of the dishes the end-to-end specs order changes its total, and that a returning visitor's stored database gets the showcase
// once and keeps everything they changed.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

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
const { DB_VERSION, readDb, resetDb, updateDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_COMBO_CATEGORY, DEMO_COMBO_CATEGORY_ID, DEMO_COMBO_ID, DEMO_MENU, DEMO_PAPAD_ID, DEMO_RESTAURANT, demoTable } = await import('../../src/lib/services/mock/demo-data.ts');
const { basketOf, mockOrders, priceLines } = await import('../../src/lib/services/mock/orders.ts');
const { priceWithOffers } = await import('../../src/lib/services/mock/offers.ts');
const { guestMenu } = await import('../../src/lib/services/mock/guest-menu.ts');
const { mockServices } = await import('../../src/lib/services/mock/index.ts');
const { mockKitchen } = await import('../../src/lib/services/mock/kitchen.ts');
const { adminInvoices } = await import('../../src/lib/services/mock/admin-invoices.ts');
const { cartLineFor } = await import('../../src/lib/ordering/price-basket.ts');
const { computeTotals } = await import('../../src/lib/pricing.ts');
const { dishUnitsOfLine, isCombo, isOrderable, linkProblems, linkedItemIds } = await import('../../src/lib/menu/links.ts');
const { validateOptions } = await import('../../src/lib/menu/options.ts');

const KEY = 'rm:v1:demo-db';
beforeEach(() => store.clear());

const stored = () => JSON.parse(store.get(KEY));
const storedDish = (id) => readDb().menu.flatMap((category) => category.items).find((dish) => dish.id === id);
const guestMenuNow = () => mockServices.menu.getMenu(DEMO_RESTAURANT.id);
const guestDish = async (id) => (await guestMenuNow()).flatMap((category) => category.items).find((dish) => dish.id === id);
const choiceOf = (dish, choiceId) => dish.options.flatMap((group) => group.choices).find((choice) => choice.id === choiceId);
const patchDish = (id, patch) => updateDb((db) => void Object.assign(db.menu.flatMap((category) => category.items).find((dish) => dish.id === id), patch));
const removeDish = (id) => updateDb((db) => void db.menu.forEach((category) => (category.items = category.items.filter((dish) => dish.id !== id))));
const addDish = (id, name, price, over = {}) =>
  updateDb((db) => {
    const category = db.menu.find((c) => c.id === DEMO_COMBO_CATEGORY_ID);
    category.items.push({ id, categoryId: category.id, name: { en: name }, description: {}, price, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, options: [], badges: [], ...over });
  });

let attempt = 0;
const place = (lines, over = {}) =>
  mockOrders.placeOrder({
    restaurant: DEMO_RESTAURANT, table: demoTable(3), lines, instructions: '', offer: null, paymentMethod: 'cash', guest: null, idempotencyKey: `combo-attempt-${(attempt += 1)}`, ...over,
  });
/** What the guest's cart sends for a dish and chosen choice ids: built from the dish the GUEST menu shows (links resolved), as the cart does. */
const cart = async (id, choiceIds = [], quantity = 1) => {
  const line = cartLineFor(await guestDish(id), choiceIds, quantity);
  assert.ok(line, `${id} with ${choiceIds.join(', ')} resolves for the guest`);
  return line;
};
const reason = (result) => (result.ok ? 'placed' : result.reason);

// The showcase combo: Included papad (unlisted) + dal makhani + 2 butter naan, Choose one of kebab / paneer tikka (+40), Optional garlic naan (+40).
const ALL_INCLUDED = ['cpapad01', 'cdal0001', 'cnaan001'];
const WITH_KEBAB = [...ALL_INCLUDED, 'ckebab01'];
const WITH_TIKKA = [...ALL_INCLUDED, 'ctikka01'];

// ── The demo data ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('the demo menu gains one category, "Combos", with the showcase combo and the papad that exists only for it; nothing else about the menu changes', () => {
  assert.deepEqual(DEMO_MENU.map((category) => category.id), ['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks', 'cat-combos']);
  assert.deepEqual(DEMO_MENU.map((category) => category.sortOrder), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(DEMO_COMBO_CATEGORY.items.map((dish) => dish.id), [DEMO_COMBO_ID, DEMO_PAPAD_ID]);
  assert.deepEqual([DEMO_COMBO_ID, DEMO_PAPAD_ID, DEMO_COMBO_CATEGORY_ID], ['lunch-combo', 'papad', 'cat-combos']);
  const combo = DEMO_COMBO_CATEGORY.items[0];
  const papad = DEMO_COMBO_CATEGORY.items[1];
  assert.deepEqual([combo.price, combo.isAvailable, combo.isListed, combo.badges, combo.dietary], [399, true, undefined, ['combo'], 'veg']);
  assert.deepEqual([papad.isAvailable, papad.isListed, papad.options, papad.dietary], [true, false, [], 'veg']);
  for (const dish of DEMO_COMBO_CATEGORY.items) assert.ok(dish.name.en && dish.name.hi && dish.name.gu && dish.description.en && dish.description.hi && dish.description.gu, `${dish.id} in three languages`);
  assert.ok(DEMO_COMBO_CATEGORY.name.en && DEMO_COMBO_CATEGORY.name.hi && DEMO_COMBO_CATEGORY.name.gu);
});

test('the showcase combo shows every shape: Included (one of, and two of), Choose one with an extra charge, an Optional dish; every part is a plain dish of the menu', () => {
  const combo = storedDish(DEMO_COMBO_ID);
  const dishes = new Map(readDb().menu.flatMap((category) => category.items).map((dish) => [dish.id, dish]));
  assert.equal(isCombo(combo), true);
  assert.deepEqual(linkedItemIds(combo.options), ['papad', 'dal-makhani', 'butter-naan', 'hara-bhara-kebab', 'paneer-tikka', 'garlic-naan']);
  assert.deepEqual(combo.options.map((group) => [group.id, group.kind, group.min, group.max, group.choices.length]), [
    ['gpapad01', 'single', 1, 1, 1], ['gdal0001', 'single', 1, 1, 1], ['gnaan001', 'single', 1, 1, 1], ['gstart001', 'single', 1, 1, 2], ['gadd00001', 'multi', 0, 1, 1],
  ]);
  const choice = (id) => combo.options.flatMap((group) => group.choices).find((c) => c.id === id);
  for (const id of ALL_INCLUDED) assert.equal(choice(id).isDefault, true, `${id} is pre-selected`);
  assert.deepEqual([choice('cnaan001').qty, choice('cpapad01').qty, choice('cdal0001').qty], [2, undefined, undefined], 'two butter naan are included; the others are one');
  assert.deepEqual([choice('ckebab01').delta, choice('ctikka01').delta, choice('cgarlic01').delta], [0, 40, 40]);
  assert.ok(combo.options[3].choices.every((c) => !c.isDefault), 'the starter has no default: the guest chooses');
  // Every part is a dish of the demo that is not a combo itself, has no required options of its own, and is on sale.
  for (const id of linkedItemIds(combo.options)) {
    const part = dishes.get(id);
    assert.ok(part, `${id} is on the menu`);
    assert.equal(isCombo(part), false, `${id} is not a combo`);
    assert.ok(part.options.every((group) => group.min === 0), `${id} has no required option of its own`);
    assert.equal(part.isAvailable, true, id);
  }
  assert.deepEqual(linkProblems(combo, [...dishes.values()]), []);
  // The stored name of a part is only a cache: it equals the dish's names.
  for (const c of combo.options.flatMap((group) => group.choices)) assert.deepEqual(c.name, dishes.get(c.itemId).name, `${c.id} caches ${c.itemId}`);
  // The demo's dish ids are readable slugs; `validateOptions` accepts a slug as well as a uuid, so the showcase combo is valid as it is.
  assert.deepEqual(validateOptions(combo.options), []);
  // The existing end-to-end specs delete Masala chaas, Sweet lassi and Gulab jamun, and Fish tikka is sold out: none is a part.
  for (const id of ['masala-chaas', 'sweet-lassi', 'gulab-jamun', 'fish-tikka']) assert.ok(!linkedItemIds(combo.options).includes(id), id);
});

// ── The seeded orders ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The seeded order history as it was BEFORE the combo existed, frozen: [number, status, table, payment, total, [[dish id, quantity], ...]]. It was read from a fresh demo
 * database on 2026-12-08 (41 orders, 78 lines); the same dump taken after the change was byte for byte equal.
 */
const SEEDED_BEFORE_THE_COMBO = [
  [1000, 'completed', 2, 'upi', 609, [['chicken-tikka', 1], ['paneer-tikka', 1]]],
  [1001, 'cancelled', 11, 'upi', 388.5, [['butter-naan', 2], ['veg-biryani', 1]]],
  [1002, 'completed', 11, 'cash', 1050, [['chicken-tikka', 2], ['egg-bhurji', 2]]],
  [1003, 'completed', 6, 'upi', 546, [['paneer-tikka', 2]]],
  [1004, 'completed', 5, 'cash', 147, [['garlic-naan', 2]]],
  [1005, 'completed', 3, 'cash', 987, [['hara-bhara-kebab', 2], ['veg-biryani', 2]]],
  [1006, 'completed', 1, 'cash', 504, [['dal-makhani', 2]]],
  [1007, 'completed', 7, 'upi', 336, [['dal-makhani', 1], ['sweet-lassi', 1]]],
  [1008, 'completed', 9, 'cash', 462, [['hara-bhara-kebab', 2]]],
  [1009, 'completed', 9, 'upi', 483, [['chicken-tikka', 1], ['garlic-naan', 2]]],
  [1010, 'completed', 5, 'upi', 462, [['hara-bhara-kebab', 2]]],
  [1011, 'completed', 9, 'cash', 462, [['paneer-tikka', 1], ['gulab-jamun', 2]]],
  [1012, 'completed', 4, 'cash', 525, [['gulab-jamun', 2], ['chicken-tikka', 1]]],
  [1013, 'completed', 1, 'upi', 630, [['dal-makhani', 1], ['egg-bhurji', 2]]],
  [1014, 'completed', 3, 'upi', 987, [['paneer-butter-masala', 2], ['egg-bhurji', 2]]],
  [1015, 'completed', 1, 'upi', 525, [['veg-biryani', 2]]],
  [1016, 'completed', 10, 'cash', 525, [['veg-biryani', 2]]],
  [1017, 'completed', 10, 'upi', 987, [['paneer-tikka', 2], ['egg-bhurji', 2], ['butter-naan', 1]]],
  [1018, 'completed', 1, 'upi', 903, [['garlic-naan', 2], ['butter-chicken', 2]]],
  [1019, 'completed', 1, 'cash', 136.5, [['butter-naan', 1], ['garlic-naan', 1]]],
  [1020, 'completed', 7, 'cash', 535.5, [['paneer-tikka', 1], ['veg-biryani', 1]]],
  [1021, 'completed', 4, 'upi', 735, [['paneer-butter-masala', 2], ['butter-naan', 2]]],
  [1022, 'completed', 11, 'cash', 861, [['veg-biryani', 2], ['garlic-naan', 2], ['egg-bhurji', 1]]],
  [1023, 'completed', 6, 'upi', 808.5, [['butter-naan', 2], ['egg-bhurji', 2], ['paneer-butter-masala', 1]]],
  [1024, 'completed', 9, 'upi', 189, [['gulab-jamun', 2]]],
  [1025, 'completed', 8, 'cash', 378, [['garlic-naan', 1], ['paneer-butter-masala', 1]]],
  [1026, 'completed', 12, 'upi', 1102.5, [['veg-biryani', 1], ['butter-chicken', 2], ['sweet-lassi', 1]]],
  [1027, 'cancelled', 10, 'upi', 672, [['chicken-tikka', 2]]],
  [1028, 'completed', 2, 'upi', 840, [['sweet-lassi', 2], ['veg-biryani', 2], ['garlic-naan', 2]]],
  [1029, 'completed', 6, 'upi', 493.5, [['egg-bhurji', 1], ['paneer-butter-masala', 1]]],
  [1030, 'completed', 3, 'cash', 189, [['gulab-jamun', 2]]],
  [1031, 'completed', 2, 'upi', 525, [['egg-bhurji', 1], ['veg-biryani', 1], ['garlic-naan', 1]]],
  [1032, 'completed', 1, 'upi', 934.5, [['chicken-tikka', 1], ['dal-makhani', 2], ['gulab-jamun', 1]]],
  [1033, 'completed', 11, 'cash', 73.5, [['garlic-naan', 1]]],
  [1034, 'completed', 11, 'upi', 955.5, [['paneer-tikka', 2], ['chicken-tikka', 1], ['garlic-naan', 1]]],
  [1035, 'completed', 6, 'upi', 619.5, [['garlic-naan', 1], ['paneer-tikka', 2]]],
  [1036, 'completed', 5, 'cash', 556.5, [['veg-biryani', 1], ['sweet-lassi', 2], ['butter-naan', 2]]],
  [1037, 'completed', 10, 'upi', 378, [['hara-bhara-kebab', 1], ['garlic-naan', 2]]],
  [1038, 'pending', 3, 'cash', 304.5, [['garlic-naan', 1], ['hara-bhara-kebab', 1]]],
  [1039, 'preparing', 7, 'cash', 273, [['paneer-tikka', 1]]],
  [1040, 'ready', 2, 'upi', 609, [['paneer-butter-masala', 2]]],
];

test('the seeded kitchen and history orders are exactly what they were before the combo existed', () => {
  const orders = readDb().orders.map((entry) => entry.order);
  assert.equal(orders.length, 41);
  assert.deepEqual(
    orders.map((order) => [Number(order.number), order.status, order.table.number, order.paymentMethod, order.totals.total, order.lines.map((line) => [line.itemId, line.quantity])]),
    SEEDED_BEFORE_THE_COMBO,
  );
  const originals = new Set(DEMO_MENU.filter((category) => category.id !== DEMO_COMBO_CATEGORY_ID).flatMap((category) => category.items.map((dish) => dish.id)));
  for (const order of orders) {
    assert.ok(order.id.startsWith('demo-seed-'), order.id);
    for (const line of order.lines) {
      assert.ok(originals.has(line.itemId), `${line.itemId} is one of the original dishes, never the combo or the papad`);
      assert.deepEqual([line.menuItemId, line.options], [line.itemId, []]);
    }
  }
});

// ── What the guest menu returns (rows 3, 5, 6) ─────────────────────────────────────────────────────────────────────────────────

test('the guest menu leaves an unlisted dish out, still shows the combo, and sends no `isListed` (the live function sends none either); the admin copy keeps it', async () => {
  const menu = await guestMenuNow();
  const ids = menu.flatMap((category) => category.items).map((dish) => dish.id);
  assert.equal(ids.includes(DEMO_PAPAD_ID), false, 'the papad is not on the menu (row 5)');
  assert.equal(ids.includes(DEMO_COMBO_ID), true);
  assert.equal(ids.length, 15, 'the 14 original dishes and the combo');
  assert.deepEqual(menu.map((category) => category.id), DEMO_MENU.map((category) => category.id), 'every category is still sent');
  assert.ok(menu.flatMap((category) => category.items).every((dish) => !('isListed' in dish)));
  assert.equal(storedDish(DEMO_PAPAD_ID).isListed, false, 'the stored dish is unlisted: the back office reads it');
  // A restaurant whose only dish in a category is unlisted still sends the category, with no dishes (as `guest_menu` does).
  assert.deepEqual(guestMenu([{ id: 'c', name: { en: 'C' }, sortOrder: 1, items: [{ ...storedDish(DEMO_PAPAD_ID) }] }]), [{ id: 'c', name: { en: 'C' }, sortOrder: 1, items: [] }]);
});

test('a linked choice is sent resolved: the dish\'s live names in every language, its dietary mark, picture, count and availability; a typed choice is sent as stored', async () => {
  const combo = await guestDish(DEMO_COMBO_ID);
  const kebab = choiceOf(combo, 'ckebab01');
  assert.deepEqual([kebab.itemId, kebab.name, kebab.dietary, kebab.imageUrl, kebab.qty, kebab.available], ['hara-bhara-kebab', storedDish('hara-bhara-kebab').name, 'veg', null, 1, true]);
  assert.deepEqual(choiceOf(combo, 'cnaan001').qty, 2);
  assert.equal(choiceOf(combo, 'cpapad01').available, true, 'an unlisted dish can still be a part');
  assert.equal(choiceOf(combo, 'cpapad01').name.hi, 'पापड़');
  assert.equal(choiceOf(combo, 'ctikka01').delta, 40);
  // A typed choice of another dish is exactly what is stored (same object shape, no link fields).
  const biryani = await guestDish('veg-biryani');
  assert.deepEqual(biryani.options, storedDish('veg-biryani').options);
  assert.ok(biryani.options[0].choices.every((choice) => !('qty' in choice) && !('itemId' in choice) && !('imageUrl' in choice)));
  assert.equal(isOrderable(combo), true);
});

test('a renamed dish is renamed in the combo at once, in every language, and an order placed before keeps the old name (row 6)', async () => {
  const before = await place([await cart(DEMO_COMBO_ID, WITH_KEBAB)]);
  assert.equal(before.ok, true);
  assert.equal(before.order.lines[0].options.find((o) => o.choiceId === 'ckebab01').choiceName.en, 'Hara bhara kebab');
  patchDish('hara-bhara-kebab', { name: { en: 'Green kebab', hi: 'हरा कबाब', gu: 'લીલો કબાબ' } });
  const renamed = choiceOf(await guestDish(DEMO_COMBO_ID), 'ckebab01');
  assert.deepEqual(renamed.name, { en: 'Green kebab', hi: 'हरा कबाब', gu: 'લીલો કબાબ' });
  assert.equal(storedDish(DEMO_COMBO_ID).options[3].choices[0].name.en, 'Hara bhara kebab', 'only the cache is old');
  const keptName = stored().orders.find((entry) => entry.order.id === before.order.id).order.lines[0].options.find((o) => o.choiceId === 'ckebab01').choiceName.en;
  assert.equal(keptName, 'Hara bhara kebab', 'the order keeps what the guest saw');
  const after = await place([await cart(DEMO_COMBO_ID, WITH_KEBAB)]);
  assert.equal(after.order.lines[0].options.find((o) => o.choiceId === 'ckebab01').choiceName.hi, 'हरा कबाब', 'a new order has the new names, copied from the dish and not from the cache');
});

// ── Ordering a combo (rows 1, 2, 3, 4, 5, 13) ──────────────────────────────────────────────────────────────────────────────────

test('the bill is the combo price plus the deltas; the snapshot names every part with itemId and qty, in every language (rows 1 and 2)', async () => {
  const plain = await place([await cart(DEMO_COMBO_ID, WITH_KEBAB)]);
  assert.equal(plain.ok, true);
  assert.deepEqual(plain.order.totals, { subtotal: 399, discount: 0, tax: 19.95, total: 418.95, taxRateBps: 500 });
  const [line] = plain.order.lines;
  assert.deepEqual([line.itemId, line.menuItemId, line.price, line.quantity, line.dietary], ['lunch-combo:cdal0001.ckebab01.cnaan001.cpapad01', DEMO_COMBO_ID, 399, 1, 'veg']);
  assert.deepEqual(line.name, storedDish(DEMO_COMBO_ID).name);
  assert.deepEqual(line.options.map((o) => [o.choiceId, o.itemId, o.qty, o.delta]), [
    ['cpapad01', 'papad', 1, 0], ['cdal0001', 'dal-makhani', 1, 0], ['cnaan001', 'butter-naan', 2, 0], ['ckebab01', 'hara-bhara-kebab', 1, 0],
  ]);
  assert.deepEqual(line.options[0], { groupId: 'gpapad01', groupName: { en: 'Papad', hi: 'पापड़', gu: 'પાપડ' }, choiceId: 'cpapad01', choiceName: { en: 'Papad', hi: 'पापड़', gu: 'પાપડ' }, delta: 0, itemId: 'papad', qty: 1 });
  assert.deepEqual(line.options[2].choiceName, storedDish('butter-naan').name);
  assert.deepEqual(stored().orders.at(-1).order.lines, plain.order.lines, 'what was placed is what is stored');

  // The premium starter and the optional dish: 2 x (399 + 40 + 40) = 958.
  const cheesy = await place([await cart(DEMO_COMBO_ID, [...WITH_TIKKA, 'cgarlic01'], 2)]);
  assert.deepEqual([cheesy.order.lines[0].price, cheesy.order.totals.subtotal], [479, 958]);
  assert.deepEqual(cheesy.order.totals, computeTotals(cheesy.order.lines, 500));
  assert.deepEqual(cheesy.order.lines[0].options.map((o) => o.choiceId), ['cpapad01', 'cdal0001', 'cnaan001', 'ctikka01', 'cgarlic01'], 'in the combo\'s own order, as the database writes it');
});

test('a count of 2 on a part is carried, and what the line adds to the dish counts follows it (rows 10 and 11)', async () => {
  const order = await place([await cart(DEMO_COMBO_ID, WITH_KEBAB, 3)]);
  const units = dishUnitsOfLine(order.order.lines[0]);
  const byDish = Object.fromEntries(units.map((u) => [u.dishId, u.units]));
  assert.deepEqual(byDish, { 'lunch-combo': 3, papad: 3, 'dal-makhani': 3, 'butter-naan': 6, 'hara-bhara-kebab': 3 });
  assert.deepEqual(order.order.totals, computeTotals(order.order.lines, 500));
  assert.equal(order.order.totals.subtotal, 1197);
});

test('a sold-out part is unavailable and the other choice of its group still orders; the combo itself stays on sale (row 3)', async () => {
  const lines = [await cart(DEMO_COMBO_ID, WITH_KEBAB), await cart(DEMO_COMBO_ID, WITH_TIKKA)];
  patchDish('hara-bhara-kebab', { isAvailable: false });
  const combo = await guestDish(DEMO_COMBO_ID);
  assert.deepEqual([choiceOf(combo, 'ckebab01').available, choiceOf(combo, 'ctikka01').available, combo.isAvailable, isOrderable(combo)], [false, true, true, true]);
  assert.equal(reason(await place([lines[0]])), 'unavailable');
  assert.equal(reason(await place([lines[1]])), 'placed');
  // A required group left empty.
  assert.equal(reason(await place([{ ...lines[1], options: lines[1].options.filter((o) => o.choiceId !== 'ctikka01') }])), 'unavailable');
  // The sold-out dish itself is not a combo problem: it is a plain dish that can be sold out and put back.
  patchDish('hara-bhara-kebab', { isAvailable: true });
  assert.equal(reason(await place([lines[0]])), 'placed');
});

test('when the only choice of a required group is sold out, the combo cannot be ordered (row 4)', async () => {
  const lines = [await cart(DEMO_COMBO_ID, WITH_KEBAB)];
  patchDish('dal-makhani', { isAvailable: false });
  const combo = await guestDish(DEMO_COMBO_ID);
  assert.equal(choiceOf(combo, 'cdal0001').available, false);
  assert.equal(isOrderable(combo), false, 'the menu shows it sold out');
  assert.equal(reason(await place(lines)), 'unavailable');
  assert.equal(reason(await place([{ ...lines[0], options: lines[0].options.filter((o) => o.choiceId !== 'cdal0001') }])), 'unavailable', 'without the dal chosen, a required group is left empty');
  assert.equal(await (async () => (await guestDish('dal-makhani')).isAvailable)(), false);
});

test('an unlisted dish cannot be ordered on its own, an unlisted part can; the old payload still works (rows 5 and 13)', async () => {
  const papad = cartLineFor(storedDish(DEMO_PAPAD_ID), [], 1);
  assert.equal(reason(await place([papad])), 'unavailable');
  assert.equal(reason(await place([await cart(DEMO_COMBO_ID, WITH_KEBAB)])), 'placed', 'the combo is unaffected');
  // Switching the papad on the menu makes it orderable alone, and takes nothing from the combo.
  patchDish(DEMO_PAPAD_ID, { isListed: true });
  assert.equal(reason(await place([papad])), 'placed');
  patchDish(DEMO_PAPAD_ID, { isListed: false });
  // Plain dishes, with and without options, are exactly as before: no itemId or qty on a typed choice.
  const plain = await place([await cart('dal-makhani', [], 2), await cart('veg-biryani', ['fullbiry'])]);
  assert.equal(plain.ok, true);
  assert.deepEqual(plain.order.lines[0].options, []);
  assert.deepEqual(plain.order.lines[1].options, [{ groupId: 'sizebiry', groupName: { en: 'Size', hi: 'साइज़', gu: 'સાઇઝ' }, choiceId: 'fullbiry', choiceName: { en: 'Full', hi: 'फुल', gu: 'ફુલ' }, delta: 180 }]);
  assert.equal(plain.order.totals.subtotal, 910);
});

test('rejected outranks unavailable on a combo, as in the database: an unknown choice, a choice of another dish, two of a choose-one group', async () => {
  const base = await cart(DEMO_COMBO_ID, WITH_KEBAB);
  const extra = (choiceId) => ({ groupId: 'x', groupName: { en: 'x' }, choiceId, choiceName: { en: 'x' }, delta: 0 });
  patchDish('hara-bhara-kebab', { isAvailable: false });
  assert.equal(reason(await place([{ ...base, options: [...base.options, extra('madeup01')] }])), 'rejected', 'an unknown id next to a sold-out part');
  assert.equal(reason(await place([{ ...base, options: [...base.options, extra('halfbiry')] }])), 'rejected', 'a choice of another dish');
  patchDish('hara-bhara-kebab', { isAvailable: true });
  assert.equal(reason(await place([{ ...base, options: [...base.options, extra('ctikka01')] }])), 'rejected', 'both starters');
  assert.equal(reason(await place([{ ...base, quantity: 100 }])), 'rejected');
});

test('what the cart says about a combo\'s parts is never trusted: names, links and counts come from the menu', async () => {
  const lie = await cart(DEMO_COMBO_ID, WITH_KEBAB);
  lie.price = 1;
  lie.name = { en: 'Free lunch' };
  lie.options = lie.options.map((o) => ({ ...o, itemId: 'fish-tikka', qty: 9, delta: 0, choiceName: { en: 'Lie' } }));
  const result = await place([lie]);
  assert.equal(result.ok, true);
  const [line] = result.order.lines;
  assert.deepEqual([line.name.en, line.price], ['Veg lunch combo', 399]);
  assert.deepEqual(line.options.map((o) => [o.choiceName.en, o.itemId, o.qty]), [['Papad', 'papad', 1], ['Dal makhani', 'dal-makhani', 1], ['Butter naan', 'butter-naan', 2], ['Hara bhara kebab', 'hara-bhara-kebab', 1]]);
});

test('a part that is gone is never free: its choice is unavailable with only its cached name left, and the rest of the combo works (row 9)', async () => {
  const lines = [await cart(DEMO_COMBO_ID, WITH_KEBAB), await cart(DEMO_COMBO_ID, WITH_TIKKA)];
  removeDish('hara-bhara-kebab');
  const combo = await guestDish(DEMO_COMBO_ID);
  const gone = choiceOf(combo, 'ckebab01');
  assert.deepEqual([gone.available, gone.name.en, gone.imageUrl, gone.dietary], [false, 'Hara bhara kebab', null, null]);
  assert.equal(reason(await place([lines[0]])), 'unavailable');
  assert.equal(reason(await place([lines[1]])), 'placed');
  // A required group made of nothing but a deleted dish: the combo cannot be completed (never free).
  removeDish('dal-makhani');
  assert.equal(isOrderable(await guestDish(DEMO_COMBO_ID)), false);
  assert.equal(reason(await place([lines[1]])), 'unavailable');
});

// A burger combo as the database test builds it (chips unlisted and included, Choose one burger with a premium, Choose one drink), to check a typed choice beside links.
test('a combo can keep typed choices beside the links: the snapshot of a typed choice has no itemId or qty (row 13)', async () => {
  addDish('chips', 'Chips', 40, { isListed: false });
  addDish('burger-combo', 'Burger combo', 99, {
    badges: ['combo'],
    options: [
      { id: 'sizegrp1', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'regular01', name: { en: 'Regular' }, delta: 0, available: true }, { id: 'large001', name: { en: 'Large' }, delta: 15, available: true }] },
      { id: 'chipsgrp1', name: { en: 'Chips' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'chipsch01', name: { en: 'cache' }, delta: 0, available: true, itemId: 'chips', isDefault: true }] },
    ],
  });
  const result = await place([await cart('burger-combo', ['large001', 'chipsch01'], 2)]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.order.lines[0].options.map((o) => ('itemId' in o ? [o.choiceId, o.itemId, o.qty] : [o.choiceId])), [['large001'], ['chipsch01', 'chips', 1]]);
  assert.equal(result.order.totals.subtotal, 228, '2 x (99 + 15)');
  assert.equal(result.order.lines[0].options[1].choiceName.en, 'Chips', 'the dish\'s name, not the cache');
});

// ── The invoice (migration 20261211130000: a part with a count above 1 reads "Roti x2") ──────────────────────────────────────────

test('the invoice line names the parts of a combo, and a part with a count above 1 keeps it: "Butter naan x2"; a count of 1 or none adds nothing', async () => {
  const { order } = await place([await cart(DEMO_COMBO_ID, [...WITH_TIKKA, 'cgarlic01'], 2), await cart('veg-biryani', ['fullbiry'])]);
  // A hand-written order beside it: a thali with a part counted 2, a part counted 1, a part with no count (an order stored before counts existed) and a typed choice.
  const part = (choiceId, en, extra = {}) => ({ groupId: 'g', groupName: { en: 'g' }, choiceId, choiceName: { en }, delta: 0, ...extra });
  updateDb((db) => {
    const first = db.orders.find((entry) => entry.order.id === order.id).order;
    db.orders.push({
      key: 'thali-by-hand', kitchenManaged: true,
      order: { ...first, id: 'demo-order-thali', number: '1999', lines: [{ itemId: 'thali', menuItemId: null, name: { en: 'Thali' }, price: 200, quantity: 1, dietary: 'veg', imageUrl: null, options: [part('c1', 'Dal tadka', { itemId: 'd1', qty: 1 }), part('c2', 'Roti', { itemId: 'd2', qty: 2 }), part('c3', 'Rice', { itemId: 'd3' }), part('c4', 'Less spicy')] }] },
    });
  });
  await mockKitchen.setStatus(DEMO_RESTAURANT, order.id, 'completed');
  await mockKitchen.setStatus(DEMO_RESTAURANT, 'demo-order-thali', 'completed');
  const combo = await adminInvoices.invoices.issue(DEMO_RESTAURANT, order.id);
  assert.deepEqual(combo.lines.map((l) => l.name), ['Veg lunch combo (Papad, Dal makhani, Butter naan x2, Paneer tikka, Garlic naan)', 'Veg biryani (Full)']);
  assert.deepEqual([combo.lines[0].price, combo.lines[0].quantity, combo.lines[0].amount], [479, 2, 958]);
  const thali = await adminInvoices.invoices.issue(DEMO_RESTAURANT, 'demo-order-thali');
  assert.equal(thali.lines[0].name, 'Thali (Dal tadka, Roti x2, Rice, Less spicy)');
});

// ── Offers (row 12) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a buy 1 get 1 offer on a dish does not count that dish inside a combo, and does count it alone (row 12)', async () => {
  // The demo's own automatic offer is buy 1 get 1 free on Hara bhara kebab, and the showcase combo has a Hara bhara kebab to choose.
  const inCombo = await place([await cart(DEMO_COMBO_ID, WITH_KEBAB, 2)]);
  assert.equal(inCombo.order.totals.discount, 0, 'two kebabs inside two combos are not eligible units');
  assert.deepEqual([inCombo.order.promoCode, inCombo.order.offer], [null, null]);
  assert.equal(inCombo.order.totals.subtotal, 798);
  // The offer sees the combo line only: its own dish id and category.
  const db = readDb();
  assert.deepEqual(basketOf(db.menu, inCombo.order.lines).map((l) => [l.menuItemId, l.categoryId, l.quantity]), [[DEMO_COMBO_ID, DEMO_COMBO_CATEGORY_ID, 2]]);
  // Mixed: one kebab sold alone and a combo with a kebab inside is still one eligible unit, so nothing is free.
  const mixed = await place([await cart('hara-bhara-kebab', [], 1), await cart(DEMO_COMBO_ID, WITH_KEBAB, 1)]);
  assert.equal(mixed.order.totals.discount, 0);
  // The control: two kebabs sold alone give one free.
  const alone = await place([await cart('hara-bhara-kebab', [], 2)]);
  assert.equal(alone.order.totals.discount, 220);
  assert.equal(alone.order.offer.code, 'KEBAB1GET1');
});

// ── No order total of the existing end-to-end specs changes ────────────────────────────────────────────────────────────────────────────

// The dishes tests/e2e (ordering, guest-menu-design, kds, admin-orders and helpers/order-options.ts) order or name when they place orders, as read on 2026-12-08.
const ORDERED_BY_E2E = ['paneer-tikka', 'chicken-tikka', 'egg-bhurji', 'dal-makhani', 'butter-chicken', 'butter-naan', 'garlic-naan', 'gulab-jamun', 'sweet-lassi', 'veg-biryani', 'paneer-butter-masala'];
const requiredChoices = (dish) => dish.options.filter((group) => group.min >= 1).flatMap((group) => group.choices.filter((c) => c.available).slice(0, group.min).map((c) => c.id));

test('no basket of the dishes the end-to-end specs order changes by a single paisa because the combo and the papad exist', () => {
  const db = readDb();
  const withoutCombo = db.menu.filter((category) => category.id !== DEMO_COMBO_CATEGORY_ID);
  const dishOf = (menu, id) => menu.flatMap((category) => category.items).find((dish) => dish.id === id);
  const basket = (menu, ids, quantity) => ids.map((id) => cartLineFor(dishOf(menu, id), requiredChoices(dishOf(menu, id)), quantity));
  const priced = (menu, ids, quantity, code = null) => {
    const lines = priceLines(menu, basket(menu, ids, quantity));
    assert.equal(lines.ok, true, ids.join());
    const outcome = priceWithOffers(db.offers, basketOf(menu, lines.lines), 500, code);
    return { lines: lines.lines, pricing: outcome.pricing };
  };
  let checked = 0;
  const sets = [];
  for (let a = 0; a < ORDERED_BY_E2E.length; a += 1) {
    sets.push([ORDERED_BY_E2E[a]]);
    for (let b = a + 1; b < ORDERED_BY_E2E.length; b += 1) {
      sets.push([ORDERED_BY_E2E[a], ORDERED_BY_E2E[b]]);
      for (let c = b + 1; c < ORDERED_BY_E2E.length; c += 1) sets.push([ORDERED_BY_E2E[a], ORDERED_BY_E2E[b], ORDERED_BY_E2E[c]]);
    }
  }
  for (const ids of sets) {
    for (const quantity of [1, 2, 3]) {
      for (const code of [null, 'WELCOME10']) {
        assert.deepEqual(priced(db.menu, ids, quantity, code), priced(withoutCombo, ids, quantity, code), `${ids.join(' + ')} x${quantity} ${code ?? ''}`);
        checked += 1;
      }
    }
  }
  assert.equal(checked, (11 + 55 + 165) * 3 * 2);
  // The baskets the specs name outright (tests/e2e/ordering.spec.ts), priced as they were before: totals unchanged.
  const lunch = priceLines(db.menu, basket(db.menu, ['paneer-tikka', 'butter-chicken'], 1));
  assert.deepEqual(computeTotals(lunch.lines, 500), { subtotal: 620, discount: 0, tax: 31, total: 651, taxRateBps: 500 });
  const plates = priceLines(db.menu, [cartLineFor(dishOf(db.menu, 'dal-makhani'), [], 2), cartLineFor(dishOf(db.menu, 'butter-naan'), [], 2)]);
  assert.deepEqual(computeTotals(plates.lines, 500), { subtotal: 600, discount: 0, tax: 30, total: 630, taxRateBps: 500 });
});

// ── The stored database ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a fresh browser gets the stamped database with the showcase combo and everything else as before', () => {
  const db = readDb();
  assert.equal(DB_VERSION, 4);
  assert.deepEqual([db.version, stored().version], [4, 4]);
  const dishes = db.menu.flatMap((category) => category.items);
  assert.equal(dishes.length, 16);
  assert.deepEqual(dishes.filter((dish) => isCombo(dish)).map((dish) => dish.id), [DEMO_COMBO_ID]);
  assert.deepEqual(dishes.filter((dish) => dish.isListed === false).map((dish) => dish.id), [DEMO_PAPAD_ID]);
  assert.deepEqual(db.menu.at(-1), DEMO_COMBO_CATEGORY, 'the stored copy is the seed');
  assert.notEqual(db.menu.at(-1), DEMO_COMBO_CATEGORY, 'and a copy of it, so a change never reaches the seed');
});

/** What a browser last saved at version 3 (the offers upgrade) holds: no "Combos" category. */
function version3Blob() {
  const fresh = JSON.parse(JSON.stringify(readDb()));
  fresh.version = 3;
  fresh.menu = fresh.menu.filter((category) => category.id !== DEMO_COMBO_CATEGORY_ID);
  return fresh;
}

test('a returning visitor gets the showcase combo once, last, and keeps everything they changed', async () => {
  const old = version3Blob();
  const dishOld = (id) => old.menu.flatMap((category) => category.items).find((dish) => dish.id === id);
  dishOld('dal-makhani').price = 255;
  dishOld('hara-bhara-kebab').name = { en: 'My kebab' };
  old.menu[0].items.push({ id: 'my-special', categoryId: old.menu[0].id, name: { en: 'My special' }, description: {}, price: 99, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, options: [], badges: [] });
  old.settings.name = 'My Cafe';
  old.orders.push({ order: { id: 'demo-order-mine', number: '1500', status: 'pending', createdAt: new Date().toISOString(), table: null, lines: [{ itemId: 'dal-makhani', menuItemId: 'dal-makhani', name: { en: 'Dal makhani' }, price: 255, quantity: 2, dietary: 'veg', imageUrl: null, options: [] }], totals: { subtotal: 510, discount: 0, tax: 25.5, total: 535.5, taxRateBps: 500 }, paymentMethod: 'upi', instructions: 'no onion', promoCode: null }, key: 'mine-1', kitchenManaged: false });
  store.set(KEY, JSON.stringify(old));

  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  assert.deepEqual(db.menu.map((category) => category.id), ['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks', 'cat-combos']);
  const dish = (id) => db.menu.flatMap((category) => category.items).find((d) => d.id === id);
  // Kept as the visitor left them.
  assert.equal(dish('dal-makhani').price, 255);
  assert.deepEqual(dish('hara-bhara-kebab').name, { en: 'My kebab' });
  assert.ok(dish('my-special'));
  assert.equal(db.settings.name, 'My Cafe');
  assert.equal(db.orders.length, old.orders.length);
  assert.equal(db.orders.at(-1).order.instructions, 'no onion');
  // Gained: the combo and the papad, as the seed has them.
  assert.deepEqual(db.menu.at(-1), DEMO_COMBO_CATEGORY);
  assert.equal(isCombo(dish(DEMO_COMBO_ID)), true);
  assert.equal(dish(DEMO_PAPAD_ID).isListed, false);
  // The combo follows the visitor's menu: it shows their kebab, and an order for it is priced from their menu.
  assert.deepEqual(choiceOf(await guestDish(DEMO_COMBO_ID), 'ckebab01').name, { en: 'My kebab' });
  const ordered = await place([await cart(DEMO_COMBO_ID, WITH_TIKKA)]);
  assert.equal(ordered.order.lines[0].price, 439);
  // Saved once, in the new shape; reading again changes nothing; what the visitor then deletes stays deleted.
  assert.equal(JSON.parse(store.get(KEY)).version, DB_VERSION);
  const saved = store.get(KEY);
  assert.deepEqual(readDb(), JSON.parse(saved));
  assert.equal(store.get(KEY), saved);
  updateDb((d) => void (d.menu = d.menu.filter((category) => category.id !== DEMO_COMBO_CATEGORY_ID)));
  assert.equal(readDb().menu.some((category) => category.id === DEMO_COMBO_CATEGORY_ID), false, 'a database at version 4 is not given the combo again');
  assert.equal(JSON.parse(store.get(KEY)).menu.some((category) => category.id === DEMO_COMBO_CATEGORY_ID), false);
});

test('a visitor who deleted a dish the combo is made of gets no combo (it would open with a part that is gone); Reset demo data brings the whole showcase back', () => {
  const old = version3Blob();
  for (const category of old.menu) category.items = category.items.filter((dish) => dish.id !== 'dal-makhani');
  store.set(KEY, JSON.stringify(old));
  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  assert.equal(db.menu.some((category) => category.id === DEMO_COMBO_CATEGORY_ID), false);
  assert.equal(db.menu.flatMap((category) => category.items).some((dish) => dish.id === DEMO_PAPAD_ID), false, 'and not the papad alone');
  resetDb();
  assert.deepEqual(readDb().menu.at(-1), DEMO_COMBO_CATEGORY);
  assert.ok(readDb().menu.flatMap((category) => category.items).some((dish) => dish.id === 'dal-makhani'));
});

test('a visitor who already has a "Combos" category, or a dish with the combo\'s id, keeps theirs: only what is missing is added', () => {
  const own = version3Blob();
  own.menu.push({ id: 'cat-combos', name: { en: 'My combos' }, sortOrder: 9, items: [{ id: 'lunch-combo', categoryId: 'cat-combos', name: { en: 'My own combo' }, description: {}, price: 500, imageUrl: null, dietary: null, isAvailable: true, isPopular: false, options: [], badges: [] }] });
  store.set(KEY, JSON.stringify(own));
  const db = readDb();
  const combos = db.menu.find((category) => category.id === 'cat-combos');
  assert.deepEqual([combos.name.en, combos.sortOrder], ['My combos', 9]);
  assert.deepEqual(combos.items.map((dish) => [dish.id, dish.name.en, dish.options.length]), [['lunch-combo', 'My own combo', 0], ['papad', 'Papad', 0]]);
  assert.equal(db.menu.filter((category) => category.id === 'cat-combos').length, 1);
  assert.equal(db.menu.length, 6);
});

test('a browser from before options existed gets the option showcase and the combo together', () => {
  const fresh = JSON.parse(JSON.stringify(readDb()));
  delete fresh.version;
  fresh.menu = fresh.menu.filter((category) => category.id !== DEMO_COMBO_CATEGORY_ID);
  for (const category of fresh.menu) for (const dish of category.items) (delete dish.options, delete dish.badges);
  for (const entry of fresh.orders) for (const line of entry.order.lines) (delete line.options, delete line.menuItemId);
  store.set(KEY, JSON.stringify(fresh));
  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  assert.deepEqual(storedDish('veg-biryani').options.map((group) => group.id), ['sizebiry']);
  assert.deepEqual(db.menu.at(-1), DEMO_COMBO_CATEGORY);
  assert.deepEqual(linkProblems(storedDish(DEMO_COMBO_ID), db.menu.flatMap((category) => category.items)), []);
});

test('the guest menu function does not change the stored menu it is given', () => {
  const db = readDb();
  const before = JSON.stringify(db.menu);
  const shown = guestMenu(db.menu);
  shown[5].items[0].options[0].choices[0].name.en = 'changed';
  shown[0].items[0].price = 1;
  assert.equal(JSON.stringify(db.menu), before);
});
