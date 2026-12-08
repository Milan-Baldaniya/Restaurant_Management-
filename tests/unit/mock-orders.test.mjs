// The demo restaurant's order placement with options and offers (docs/menu/CONTRACT.md lane L2, docs/menu/CONTRACT-C.md lane C2), run against the REAL mock
// modules over a fake browser storage: it re-prices from the mock menu like the live `place_order` (docs/menu/offer-rules-spec.md, Part 1), merges and
// refuses like it, carries the chosen options to the kitchen and the invoice, chooses the offer the way the server does (Part 2: automatic offers, the typed
// code, the best discount, refusals, redemptions), and a returning visitor's stored database is upgraded without losing anything.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

// A browser's storage and window, just enough for the mock database (it only touches them inside its functions).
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
const { DB_VERSION, readDb, updateDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_MENU, DEMO_OFFERS, DEMO_RESTAURANT, DEMO_SHOWCASE_OFFER, demoTable } = await import('../../src/lib/services/mock/demo-data.ts');
const { basketOf, mockOrders, priceLines } = await import('../../src/lib/services/mock/orders.ts');
const { priceWithOffers } = await import('../../src/lib/services/mock/offers.ts');
const { mockServices } = await import('../../src/lib/services/mock/index.ts');
const { mockKitchen } = await import('../../src/lib/services/mock/kitchen.ts');
const { adminInvoices } = await import('../../src/lib/services/mock/admin-invoices.ts');
const { adminOrders } = await import('../../src/lib/services/mock/admin-orders.ts');
const { cartLineFor } = await import('../../src/lib/ordering/price-basket.ts');
const { computeTotals } = await import('../../src/lib/pricing.ts');
const { validateOptions } = await import('../../src/lib/menu/options.ts');
const { isCombo } = await import('../../src/lib/menu/links.ts');

const KEY = 'rm:v1:demo-db';
beforeEach(() => store.clear());

const menuDish = (id) => readDb().menu.flatMap((category) => category.items).find((d) => d.id === id);
/** A cart line the way the guest cart builds it. */
const cart = (id, choiceIds = [], quantity = 1) => cartLineFor(menuDish(id), choiceIds, quantity);
let attempt = 0;
const place = (lines, over = {}) =>
  mockOrders.placeOrder({
    restaurant: DEMO_RESTAURANT,
    table: demoTable(3),
    lines,
    instructions: '',
    offer: null,
    paymentMethod: 'cash',
    guest: null,
    idempotencyKey: `test-attempt-${(attempt += 1)}`,
    ...over,
  });
const stored = () => JSON.parse(store.get(KEY));
const freshBlob = () => (readDb(), stored());

// ── Placing orders ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a dish without options is placed exactly as before: line id = dish id, no options', async () => {
  const result = await place([cart('paneer-tikka', [], 2)]);
  assert.equal(result.ok, true);
  const [line] = result.order.lines;
  assert.deepEqual(line, { itemId: 'paneer-tikka', menuItemId: 'paneer-tikka', name: menuDish('paneer-tikka').name, price: 260, quantity: 2, dietary: 'veg', imageUrl: null, options: [] });
  assert.deepEqual(result.order.totals, { subtotal: 520, discount: 0, tax: 26, total: 546, taxRateBps: 500 });
  assert.equal(result.order.status, 'pending');
});

test('sizes and extras: each line is priced from the menu, the line key and the snapshot are stored, the totals add up', async () => {
  const result = await place([cart('veg-biryani', ['halfbiry'], 2), cart('veg-biryani', ['fullbiry']), cart('garlic-naan', ['chesnaan', 'butrnaan'], 3)]);
  assert.equal(result.ok, true);
  const [half, full, naan] = result.order.lines;
  assert.equal(half.itemId, 'veg-biryani:halfbiry');
  assert.equal(half.price, 250);
  assert.equal(full.itemId, 'veg-biryani:fullbiry');
  assert.equal(full.price, 430);
  assert.equal(naan.itemId, 'garlic-naan:butrnaan.chesnaan', 'choice ids sorted, joined with a dot');
  assert.equal(naan.price, 110);
  assert.deepEqual(naan.options.map((o) => [o.choiceId, o.delta]), [['butrnaan', 10], ['chesnaan', 30]], 'snapshot in the dish\'s own choice order');
  assert.deepEqual(full.options, [{ groupId: 'sizebiry', groupName: { en: 'Size', hi: 'साइज़', gu: 'સાઇઝ' }, choiceId: 'fullbiry', choiceName: { en: 'Full', hi: 'फुल', gu: 'ફુલ' }, delta: 180 }]);
  // 2 x 250 + 430 + 3 x 110 = 1260; GST 5% = 63
  assert.deepEqual(result.order.totals, computeTotals(result.order.lines, 500));
  assert.deepEqual(result.order.totals, { subtotal: 1260, discount: 0, tax: 63, total: 1323, taxRateBps: 500 });
  assert.deepEqual(stored().orders.at(-1).order.lines, result.order.lines, 'what was placed is what is stored');
});

test('a promo code still works on the re-priced subtotal', async () => {
  const welcome = DEMO_OFFERS.find((offer) => offer.code === 'WELCOME10');
  const result = await place([cart('veg-biryani', ['halfbiry'], 2), cart('veg-biryani', ['fullbiry'])], { offer: welcome });
  assert.equal(result.ok, true);
  // 930; 10% = 93 (cap 100); GST on 837 = 41.85
  assert.deepEqual(result.order.totals, { subtotal: 930, discount: 93, tax: 41.85, total: 878.85, taxRateBps: 500 });
  assert.equal(result.order.promoCode, 'WELCOME10');
});

test('the same dish with the same choices is one line, in any order and from any number of cart lines; other choices are another line', async () => {
  const bread = cart('paneer-butter-masala', ['naanbpbm', 'steampbm'], 1);
  const again = cart('paneer-butter-masala', ['steampbm', 'naanbpbm'], 2);
  // A cart line that repeats a choice id is the same set.
  const repeated = { ...cart('paneer-butter-masala', ['naanbpbm', 'steampbm'], 1), options: [...bread.options, bread.options[0]] };
  const other = cart('paneer-butter-masala', ['rotipbm0', 'jeerapbm'], 1);
  const result = await place([bread, other, again, repeated]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.order.lines.map((l) => [l.itemId, l.quantity, l.price]), [
    ['paneer-butter-masala:naanbpbm.steampbm', 4, 310],
    ['paneer-butter-masala:jeerapbm.rotipbm0', 1, 310],
  ]);
});

test('the client is never trusted: its names, prices, photos and dietary markers are replaced by the menu\'s', async () => {
  const lie = { ...cart('veg-biryani', ['fullbiry']), name: { en: 'Free lunch' }, price: 1, dietary: 'non_veg', imageUrl: 'https://evil.test/x.png' };
  lie.options = [{ ...lie.options[0], delta: 0, choiceName: { en: 'Tiny' } }];
  const result = await place([lie]);
  assert.equal(result.ok, true);
  const [line] = result.order.lines;
  assert.equal(line.name.en, 'Veg biryani');
  assert.equal(line.price, 430);
  assert.equal(line.dietary, 'veg');
  assert.equal(line.imageUrl, null);
  assert.equal(line.options[0].choiceName.en, 'Full');
  assert.equal(line.options[0].delta, 180);
  assert.equal(result.order.totals.subtotal, 430);
});

test('a cart saved before options existed (no menuItemId, no options) still places', async () => {
  const legacy = { itemId: 'paneer-tikka', name: { en: 'Paneer tikka' }, price: 260, quantity: 1, dietary: 'veg', imageUrl: null };
  const result = await place([legacy, { itemId: 'garlic-naan', name: { en: 'Garlic naan' }, price: 70, quantity: 1, dietary: 'veg', imageUrl: null }]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.order.lines.map((l) => [l.itemId, l.menuItemId, l.options]), [['paneer-tikka', 'paneer-tikka', []], ['garlic-naan', 'garlic-naan', []]]);
  // But a dish that now needs a size cannot be ordered from a cart that never chose one.
  const stale = await place([{ itemId: 'veg-biryani', name: { en: 'Veg biryani' }, price: 250, quantity: 1, dietary: 'veg', imageUrl: null }]);
  assert.deepEqual(stale, { ok: false, reason: 'unavailable' });
});

test('the same attempt sent twice is one order', async () => {
  const lines = [cart('veg-biryani', ['fullbiry'])];
  const first = await place(lines, { idempotencyKey: 'same-attempt-1' });
  const second = await place(lines, { idempotencyKey: 'same-attempt-1' });
  assert.equal(first.ok && second.ok, true);
  assert.equal(second.order.id, first.order.id);
  assert.equal(stored().orders.filter((entry) => entry.key === 'same-attempt-1').length, 1);
});

// ── Refusals: the same words as the database ────────────────────────────────────────────────────────────────────────────────

test('refusals follow docs/menu/offer-rules-spec.md Part 1', async () => {
  const bad = (lines) => place(lines).then((result) => (result.ok ? 'placed' : result.reason));
  const choose = (id, choiceIds, quantity = 1) => ({ ...cart('paneer-tikka'), itemId: id, menuItemId: id, quantity, options: menuDish(id).options.flatMap((g) => g.choices.filter((c) => choiceIds.includes(c.id)).map((c) => ({ groupId: g.id, groupName: g.name, choiceId: c.id, choiceName: c.name, delta: c.delta }))) });

  // Stale: the dish is sold out or gone, a chosen choice is sold out, a required group is empty.
  assert.equal(await bad([{ ...cart('paneer-tikka'), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }]), 'unavailable', 'a sold-out dish');
  assert.equal(await bad([{ ...cart('paneer-tikka'), itemId: 'no-such-dish', menuItemId: 'no-such-dish' }]), 'unavailable', 'a dish that is not on the menu');
  assert.equal(await bad([{ ...cart('paneer-tikka', [], 0), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }]), 'unavailable', 'a sold-out dish is refused before its quantity is looked at, as in the database');
  assert.equal(await bad([choose('paneer-butter-masala', ['rotipbm0', 'pulaopbm'])]), 'unavailable', 'a sold-out choice');
  assert.equal(await bad([choose('paneer-butter-masala', ['rotipbm0'])]), 'unavailable', 'a required group left empty');
  assert.equal(await bad([choose('veg-biryani', [])]), 'unavailable', 'a required size not chosen');

  // Tampered: an unknown choice (or one from another dish), two in a choose-one group.
  assert.equal(await bad([choose('veg-biryani', ['halfbiry'])].map((l) => ({ ...l, options: [...l.options, { ...l.options[0], choiceId: 'madeup01' }] }))), 'rejected', 'an unknown choice');
  assert.equal(await bad([{ ...choose('veg-biryani', ['halfbiry']), options: choose('garlic-naan', ['butrnaan']).options }]), 'rejected', 'a choice of another dish');
  assert.equal(await bad([choose('veg-biryani', ['halfbiry', 'fullbiry'])]), 'rejected', 'two sizes');
  // Rejected outranks unavailable within one line: an unknown id next to a sold-out choice.
  assert.equal(await bad([{ ...choose('paneer-butter-masala', ['rotipbm0', 'pulaopbm']), options: [...choose('paneer-butter-masala', ['rotipbm0', 'pulaopbm']).options, { groupId: 'x', groupName: { en: 'x' }, choiceId: 'madeup01', choiceName: { en: 'x' }, delta: 0 }] }]), 'rejected');

  // Quantities: 1 to 99 of the MERGED line, whole numbers.
  assert.equal(await bad([cart('paneer-tikka', [], 0)]), 'rejected');
  assert.equal(await bad([cart('paneer-tikka', [], 100)]), 'rejected');
  assert.equal(await bad([cart('paneer-tikka', [], 1.5)]), 'rejected');
  assert.equal(await bad([cart('paneer-tikka', [], 99)]), 'placed');
  assert.equal(await bad([cart('paneer-tikka', [], 50), cart('paneer-tikka', [], 50)]), 'rejected', '50 + 50 of one line is 100');
  assert.equal(await bad([cart('paneer-tikka', [], 3), cart('paneer-tikka', [], -3)]), 'rejected', 'lines that cancel out are not an order');

  // The first line that fails decides, in the order the lines came.
  assert.equal(await bad([{ ...cart('paneer-tikka'), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }, choose('veg-biryani', ['halfbiry', 'fullbiry'])]), 'unavailable');
  assert.equal(await bad([choose('veg-biryani', ['halfbiry', 'fullbiry']), { ...cart('paneer-tikka'), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }]), 'rejected');

  // Size limits, empty cart, a table that is switched off.
  assert.equal(await bad(Array.from({ length: 61 }, (_, i) => ({ ...cart('paneer-tikka'), itemId: `d${i}`, menuItemId: 'paneer-tikka' }))), 'rejected', 'more than 60 lines');
  assert.equal(await bad([]), 'empty');
  assert.deepEqual(await place([cart('paneer-tikka')], { table: demoTable(99) }), { ok: false, reason: 'rejected' }, 'a table that does not exist');
});

test('a refused order leaves nothing behind', async () => {
  readDb();
  const before = stored().orders.length;
  assert.equal((await place([cart('veg-biryani', ['halfbiry'], 1), { ...cart('paneer-tikka'), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }])).ok, false);
  assert.equal(stored().orders.length, before);
});

test('a cart gone stale after the owner\'s edit is refused: a choice sold out, a group made required, the dish switched off', async () => {
  // Carts built while the menu was as it is now.
  const lines = [cart('garlic-naan', ['chesnaan'])];
  const plain = [cart('garlic-naan', [], 1)];
  const tikka = [cart('paneer-tikka')];
  assert.equal((await place(lines)).ok, true);

  updateDb((db) => {
    const naan = db.menu.flatMap((category) => category.items).find((d) => d.id === 'garlic-naan');
    naan.options[0].choices.find((c) => c.id === 'chesnaan').available = false;
  });
  assert.deepEqual(await place(lines), { ok: false, reason: 'unavailable' }, 'the cheese is sold out');

  updateDb((db) => {
    const naan = db.menu.flatMap((category) => category.items).find((d) => d.id === 'garlic-naan');
    naan.options[0].choices.find((c) => c.id === 'chesnaan').available = true;
    naan.options[0].min = 1;
  });
  assert.deepEqual(await place(plain), { ok: false, reason: 'unavailable' }, 'the extras are now required');

  updateDb((db) => {
    db.menu.flatMap((category) => category.items).find((d) => d.id === 'paneer-tikka').isAvailable = false;
  });
  assert.deepEqual(await place(tikka), { ok: false, reason: 'unavailable' }, 'a sold-out dish');
});

test('priceLines on its own: pure over a menu, in the cart\'s order', () => {
  const menu = DEMO_MENU;
  const priced = priceLines(menu, [cart('veg-biryani', ['fullbiry']), cart('paneer-tikka'), cart('veg-biryani', ['halfbiry'], 2)]);
  assert.equal(priced.ok, true);
  assert.deepEqual(priced.lines.map((l) => l.itemId), ['veg-biryani:fullbiry', 'paneer-tikka', 'veg-biryani:halfbiry']);
});

// ── The kitchen, the guest's list and the invoice ───────────────────────────────────────────────────────────────────────────

test('the kitchen snapshot carries the options, and two lines of one dish are two checklist rows', async () => {
  const { order } = await place([cart('veg-biryani', ['halfbiry']), cart('veg-biryani', ['fullbiry']), cart('garlic-naan', [], 1)]);
  let snapshot;
  const stop = mockKitchen.watch(DEMO_RESTAURANT, (next) => (snapshot = next));
  stop();
  const seen = snapshot.active.find((o) => o.id === order.id);
  assert.deepEqual(seen.lines.map((l) => [l.itemId, l.options.map((o) => o.choiceName.en)]), [['veg-biryani:halfbiry', ['Half']], ['veg-biryani:fullbiry', ['Full']], ['garlic-naan', []]]);

  await mockKitchen.toggleChecked(DEMO_RESTAURANT, order.id, 'veg-biryani:fullbiry');
  const checked = stored().orders.find((entry) => entry.order.id === order.id).order.prepChecked;
  assert.deepEqual(checked, ['veg-biryani:fullbiry'], 'only the Full row is ticked');
  await mockKitchen.toggleChecked(DEMO_RESTAURANT, order.id, 'veg-biryani:halfbiry');
  await mockKitchen.toggleChecked(DEMO_RESTAURANT, order.id, 'veg-biryani:fullbiry');
  assert.deepEqual(stored().orders.find((entry) => entry.order.id === order.id).order.prepChecked, ['veg-biryani:halfbiry']);
});

test('the guest sees the options on their own order list', async () => {
  const { order } = await place([cart('paneer-butter-masala', ['naangpbm', 'jeerapbm'])]);
  const [mine] = await mockOrders.listOrders(DEMO_RESTAURANT, [{ id: order.id, tableNumber: 3, placedAt: order.createdAt }]);
  assert.deepEqual(mine.lines[0].options.map((o) => o.choiceName.en), ['Garlic naan', 'Jeera rice']);
});

test('the back office finds the order by its dish name and gets its lines with the options', async () => {
  const { order } = await place([cart('veg-biryani', ['fullbiry'])]);
  const page = await adminOrders.orders.search(DEMO_RESTAURANT, { query: 'veg biryani' });
  const found = page.orders.find((o) => o.id === order.id);
  assert.ok(found);
  assert.deepEqual(found.lines[0].options.map((o) => o.choiceName.en), ['Full']);
});

test('the invoice line names what was chosen, like the live one: "Veg biryani (Full)", the unit price includes it, amount = price x quantity', async () => {
  const { order } = await place([cart('veg-biryani', ['fullbiry'], 2), cart('garlic-naan', ['butrnaan', 'chesnaan']), cart('paneer-tikka')]);
  await mockKitchen.setStatus(DEMO_RESTAURANT, order.id, 'completed');
  const invoice = await adminInvoices.invoices.issue(DEMO_RESTAURANT, order.id);
  assert.deepEqual(invoice.lines, [
    { name: 'Veg biryani (Full)', quantity: 2, price: 430, amount: 860 },
    { name: 'Garlic naan (Extra butter, Extra cheese)', quantity: 1, price: 110, amount: 110 },
    { name: 'Paneer tikka', quantity: 1, price: 260, amount: 260 },
  ]);
  assert.equal(invoice.totals.subtotal, 1230);
});

// ── The stored database ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('a fresh browser gets the stamped database with the showcase menu, and its own seed history is unchanged in shape', () => {
  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  assert.equal(stored().version, DB_VERSION);
  const dishes = db.menu.flatMap((category) => category.items);
  assert.equal(dishes.length, 16, 'the 14 dishes it always had, the showcase combo and the papad only it uses (tests/unit/mock-combos.test.mjs)');
  assert.deepEqual(dishes.filter((d) => d.options.length).map((d) => d.id).sort(), ['garlic-naan', 'lunch-combo', 'paneer-butter-masala', 'veg-biryani']);
  for (const d of dishes.filter((x) => !isCombo(x))) assert.deepEqual(validateOptions(d.options), [], d.id);
  assert.equal(db.orders.length, 41);
  for (const entry of db.orders) for (const line of entry.order.lines) assert.deepEqual([line.menuItemId, line.options], [line.itemId, []]);
  assert.deepEqual(db.offers.map((o) => [o.code, o.kind, o.autoApply]), [['WELCOME10', 'percent', false], ['KEBAB1GET1', 'buy_get', true]], 'the typed offer and the automatic showcase offer');
});

test('the database holds its own copy of the seed: a change made through it never changes the seed constants', () => {
  // The very first read of an empty storage hands back the new database itself, so the change below is made on exactly that object.
  updateDb((d) => {
    d.menu[0].items[0].price = 1;
    d.menu.flatMap((category) => category.items).find((x) => x.id === 'veg-biryani').options[0].choices[0].delta = 99;
    d.offers[0].percentOff = 99;
  });
  assert.equal(DEMO_MENU[0].items[0].price, 260);
  assert.equal(DEMO_MENU.flatMap((category) => category.items).find((x) => x.id === 'veg-biryani').options[0].choices[0].delta, 0);
  assert.equal(DEMO_OFFERS[0].percentOff, 10);
});

/**
 * What a browser that last visited before options and automatic offers existed has stored: no version, no options or badges, lines without options, and
 * WELCOME10 as the only offer, with none of the offer fields added since.
 */
function legacyBlob() {
  const fresh = JSON.parse(JSON.stringify(readDb()));
  delete fresh.version;
  fresh.menu = fresh.menu.filter((category) => category.id !== 'cat-combos'); // a browser that old had no "Combos" category
  for (const category of fresh.menu) for (const dish of category.items) (delete dish.options, delete dish.badges);
  for (const entry of fresh.orders) for (const line of entry.order.lines) (delete line.options, delete line.menuItemId);
  fresh.offers = fresh.offers.filter((o) => o.code === 'WELCOME10').map((o) => (delete o.kind, delete o.autoApply, delete o.createdAt, o));
  return fresh;
}

test('a returning visitor keeps everything and gets the showcase on the seed dishes that have nothing of their own', () => {
  const old = legacyBlob();
  const menuDishOld = (id) => old.menu.flatMap((category) => category.items).find((d) => d.id === id);
  // What this visitor did in the old demo: edited a price, added a dish, placed an order of their own, changed settings, a staff member, an offer.
  menuDishOld('veg-biryani').price = 275;
  menuDishOld('gulab-jamun').isPopular = true;
  old.menu[0].items.push({ id: 'my-special', categoryId: old.menu[0].id, name: { en: 'My special' }, description: {}, price: 99, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false });
  old.orders.push({ order: { id: 'demo-order-mine', number: '1500', status: 'pending', createdAt: new Date().toISOString(), table: null, lines: [{ itemId: 'dal-makhani', name: { en: 'Dal makhani' }, price: 240, quantity: 2, dietary: 'veg', imageUrl: null }], totals: { subtotal: 480, discount: 0, tax: 24, total: 504, taxRateBps: 500 }, paymentMethod: 'upi', instructions: 'no onion', promoCode: null }, key: 'mine-1', kitchenManaged: false });
  old.settings.name = 'My Cafe';
  old.staff.push({ id: 'staff-9', name: 'New Cook', email: null, mobile: '9876543210', loginId: '9876543210', role: 'kitchen', isActive: true });
  old.offers.push({ code: 'MINE5', title: { en: 'Five' }, description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null });
  store.set(KEY, JSON.stringify(old));

  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  const dish = (id) => db.menu.flatMap((category) => category.items).find((d) => d.id === id);
  // Kept as the visitor left them.
  assert.equal(dish('veg-biryani').price, 275);
  assert.equal(dish('gulab-jamun').isPopular, true);
  assert.equal(db.settings.name, 'My Cafe');
  assert.ok(db.staff.some((member) => member.id === 'staff-9' && member.mobile === '9876543210'));
  assert.ok(db.offers.some((offer) => offer.code === 'MINE5'));
  assert.equal(db.orders.length, old.orders.length);
  assert.equal(db.orders.at(-1).order.instructions, 'no onion');
  // Gained: empty options/badges on their own dish and on every seed dish, the showcase where the seed has one, lines with no options.
  assert.deepEqual([dish('my-special').options, dish('my-special').badges], [[], []]);
  assert.deepEqual([dish('paneer-tikka').options, dish('paneer-tikka').badges], [[], []]);
  assert.deepEqual(dish('veg-biryani').options.map((g) => g.id), ['sizebiry']);
  assert.deepEqual(dish('veg-biryani').badges, ['must_try']);
  assert.deepEqual(dish('paneer-butter-masala').options.map((g) => g.id), ['breadpbm', 'ricepbm0']);
  assert.deepEqual(dish('dal-makhani').badges, ['best_seller']);
  const mine = db.orders.at(-1).order.lines[0];
  assert.deepEqual([mine.itemId, mine.menuItemId, mine.options], ['dal-makhani', 'dal-makhani', []]);
  // Offers: the visitor's own offer stays a typed percent offer (dated before the seed offers, as it existed first), WELCOME10 gets the date the seed has, and
  // the automatic showcase offer arrives once, last.
  assert.deepEqual(db.offers.map((o) => [o.code, o.kind, o.autoApply]), [['WELCOME10', 'percent', false], ['MINE5', 'percent', false], ['KEBAB1GET1', 'buy_get', true]]);
  assert.equal(db.offers[0].createdAt, DEMO_OFFERS[0].createdAt);
  assert.equal(db.offers[1].createdAt, '1970-01-01T00:00:00.000Z');
  assert.deepEqual(db.offers[2], DEMO_SHOWCASE_OFFER);
  // It was saved once, in the new shape, and reading again changes nothing.
  const saved = store.get(KEY);
  assert.equal(JSON.parse(saved).version, DB_VERSION);
  assert.deepEqual(readDb(), db);
  assert.equal(store.get(KEY), saved);
  // And the upgraded blob can place an order with a size straight away.
  return place([cart('veg-biryani', ['fullbiry'])]).then((result) => assert.equal(result.order.lines[0].price, 275 + 180));
});

test('an upgraded database is left alone: an owner who removed the showcase options does not get them back', () => {
  const db = readDb();
  updateDb((d) => {
    const biryani = d.menu.flatMap((category) => category.items).find((x) => x.id === 'veg-biryani');
    biryani.options = [];
    biryani.badges = [];
  });
  assert.equal(readDb().version, DB_VERSION);
  const again = readDb().menu.flatMap((category) => category.items).find((x) => x.id === 'veg-biryani');
  assert.deepEqual([again.options, again.badges], [[], []]);
  assert.ok(db.version);
});

test('a dish the visitor already gave options of their own keeps them; a record with no options is read as none, never undefined', () => {
  const old = legacyBlob();
  const dishes = old.menu.flatMap((category) => category.items);
  const mine = [{ id: 'mysz0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'mysmall1', name: { en: 'Small' }, delta: 0, available: true }, { id: 'mylarge1', name: { en: 'Large' }, delta: 20, available: true }] }];
  dishes.find((d) => d.id === 'veg-biryani').options = mine;
  old.orders[0].order.lines = [{ itemId: 'x', name: { en: 'X' }, price: 1, quantity: 1, dietary: null, imageUrl: null, options: null }];
  store.set(KEY, JSON.stringify(old));
  const db = readDb();
  assert.deepEqual(db.menu.flatMap((category) => category.items).find((d) => d.id === 'veg-biryani').options, mine);
  assert.deepEqual(db.orders[0].order.lines[0].options, []);
});

test('an order written by hand without options (as a test or an older tab does) is read with options, whatever the stamp says', () => {
  readDb();
  const blob = stored();
  delete blob.orders[0].order.lines[0].options;
  store.set(KEY, JSON.stringify(blob));
  assert.deepEqual(readDb().orders[0].order.lines[0].options, []);
});

test('a database newer than this code (a later version) is not stamped back down, and unreadable storage starts fresh', () => {
  const blob = { ...freshBlob(), version: 99 };
  store.set(KEY, JSON.stringify(blob));
  assert.equal(readDb().version, 99);
  assert.equal(JSON.parse(store.get(KEY)).version, 99);
  store.set(KEY, '{ not json');
  assert.equal(readDb().version, DB_VERSION);
  assert.equal(readDb().menu.length, 6);
});

// ── Offers: the server's choice of offer, in the demo (docs/menu/offer-rules-spec.md, Part 2) ────────────────────────────────────

const HARA = 'hara-bhara-kebab';
const SHOWCASE = 'KEBAB1GET1';
const offerRow = (code) => stored().offers.find((o) => o.code === code);
const redeemed = (code) => offerRow(code)?.redeemedCount ?? 0;
const putOffer = (offer) => updateDb((db) => void (db.offers = [...db.offers.filter((o) => o.code !== offer.code), offer]));
const percentOffer = (code, percentOff, over = {}) => ({
  code, title: { en: code }, description: {}, percentOff, minSubtotal: 0, maxDiscount: null, kind: 'percent', autoApply: false, createdAt: '2026-12-02T00:00:00.000Z', ...over,
});
/** Two of the dish: the basket the showcase offer is for (2 x 220 = 440; one is free). */
const twoKebabs = () => [cart(HARA, [], 2)];

test('the showcase offer applies by itself, with no code: the second Hara bhara kebab is free, and the order says which offer it was', async () => {
  const result = await place(twoKebabs());
  assert.equal(result.ok, true);
  // 440, 220 off, GST 5% on 220 = 11, total 231.
  assert.deepEqual(result.order.totals, { subtotal: 440, discount: 220, tax: 11, total: 231, taxRateBps: 500 });
  assert.equal(result.order.promoCode, SHOWCASE, "the winner's code is kept even when the guest typed nothing, as on the live order");
  assert.deepEqual(result.order.offer, { code: SHOWCASE, title: DEMO_SHOWCASE_OFFER.title, kind: 'buy_get', auto: true });
  assert.ok(result.order.offer.title.en && result.order.offer.title.hi && result.order.offer.title.gu, 'the title is kept in every language');
  assert.deepEqual(stored().orders.at(-1).order.offer, result.order.offer, 'what was placed is what is stored');
  assert.equal(redeemed(SHOWCASE), 1, 'the winner is counted');
  assert.equal(redeemed('WELCOME10'), 0, 'and nobody else');
  // A third kebab is paid for: 3 x 220 = 660, one free; 4 x 220, two free.
  assert.equal((await place([cart(HARA, [], 3)])).order.totals.discount, 220);
  assert.equal((await place([cart(HARA, [], 4)])).order.totals.discount, 440);
});

test('an order with no offer says so: no promo code, offer null, totals exactly as before', async () => {
  const one = await place([cart(HARA, [], 1), cart('paneer-tikka')]);
  assert.deepEqual([one.order.promoCode, one.order.offer], [null, null], 'one kebab is not enough for a buy 1 get 1');
  assert.deepEqual(one.order.totals, { subtotal: 480, discount: 0, tax: 24, total: 504, taxRateBps: 500 });
  // The baskets of tests/e2e/ordering.spec.ts, placed through the demo's own order placement.
  const lunch = await place([cart('paneer-tikka'), cart('butter-chicken')]);
  assert.deepEqual(lunch.order.totals, { subtotal: 620, discount: 0, tax: 31, total: 651, taxRateBps: 500 });
  const withCode = await place([cart('paneer-tikka'), cart('butter-chicken')], { offer: DEMO_OFFERS[0] });
  assert.deepEqual(withCode.order.totals, { subtotal: 620, discount: 62, tax: 27.9, total: 585.9, taxRateBps: 500 });
  assert.deepEqual(withCode.order.offer, { code: 'WELCOME10', title: DEMO_OFFERS[0].title, kind: 'percent', auto: false }, 'a typed code is not automatic');
  assert.equal(withCode.order.promoCode, 'WELCOME10');
  const plates = await place([cart('dal-makhani', [], 2), cart('butter-naan', [], 2)]);
  assert.deepEqual(plates.order.totals, { subtotal: 600, discount: 0, tax: 30, total: 630, taxRateBps: 500 });
});

const choicesFor = (dish) => dish.options.filter((group) => group.min >= 1).flatMap((group) => group.choices.filter((c) => c.available).slice(0, group.min).map((c) => c.id));

test('the showcase offer cannot change a basket that holds fewer than two Hara bhara kebab, whatever else is in it', () => {
  const db = readDb();
  const others = db.menu.flatMap((category) => category.items).filter((d) => d.isAvailable && d.id !== HARA);
  const welcome = db.offers.find((o) => o.code === 'WELCOME10');
  for (let quantity = 1; quantity <= 6; quantity += 1) {
    for (const kebabs of [0, 1]) {
      const lines = others.map((d) => cartLineFor(d, choicesFor(d), quantity));
      if (kebabs) lines.push(cart(HARA, [], kebabs));
      assert.ok(lines.every(Boolean));
      const basket = basketOf(db.menu, lines);
      const automatic = priceWithOffers(db.offers, basket, 500, null);
      assert.deepEqual([automatic.ok, automatic.winner, automatic.pricing.discount], [true, null, 0], `no offer on ${quantity} of every dish and ${kebabs} kebab`);
      assert.deepEqual(automatic.pricing, { ...computeTotals(lines, 500), offer: null, auto: false, typedRejected: false });
      // With WELCOME10 typed, the answer is the old percent engine's, to the paisa.
      const typed = priceWithOffers(db.offers, basket, 500, ' welcome10 ');
      assert.equal(typed.ok, true);
      const { offer, auto, typedRejected, ...totals } = typed.pricing;
      assert.deepEqual(totals, computeTotals(lines, 500, welcome));
      assert.deepEqual([offer.code, auto, typedRejected], ['WELCOME10', false, false]);
    }
  }
});

test('a typed code that gives the larger discount wins; on equal discounts the typed code beats the older automatic offer', async () => {
  putOffer(percentOffer('PCT60', 60));
  const bigger = await place(twoKebabs(), { offer: offerRow('PCT60') });
  // 60% of 440 = 264 against the showcase offer's 220; GST on 176 = 8.8.
  assert.deepEqual(bigger.order.totals, { subtotal: 440, discount: 264, tax: 8.8, total: 184.8, taxRateBps: 500 });
  assert.deepEqual([bigger.order.promoCode, bigger.order.offer.code, bigger.order.offer.auto], ['PCT60', 'PCT60', false]);
  assert.deepEqual([redeemed('PCT60'), redeemed(SHOWCASE)], [1, 0], 'only the winner is counted');

  putOffer(percentOffer('HALF50', 50, { createdAt: '2026-12-12T00:00:00.000Z' }));
  const tie = await place(twoKebabs(), { offer: offerRow('HALF50') });
  assert.equal(tie.order.totals.discount, 220, 'both are worth 220');
  assert.deepEqual([tie.order.promoCode, tie.order.offer.auto], ['HALF50', false], 'the typed code, though it is the newer offer');
  assert.deepEqual([redeemed('HALF50'), redeemed(SHOWCASE)], [1, 0]);
});

test('a typed code that loses to a better automatic offer is not refused: the order is placed with the automatic offer, and the typed code is not counted', async () => {
  // 2 x 220 + 360 = 800: WELCOME10 would take 80, the showcase offer takes 220.
  const result = await place([...twoKebabs(), cart('butter-chicken')], { offer: DEMO_OFFERS[0] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.order.totals, { subtotal: 800, discount: 220, tax: 29, total: 609, taxRateBps: 500 });
  assert.deepEqual([result.order.promoCode, result.order.offer.code, result.order.offer.auto], [SHOWCASE, SHOWCASE, true]);
  assert.deepEqual([redeemed(SHOWCASE), redeemed('WELCOME10')], [1, 0]);
});

test('a typed code that cannot be applied refuses the whole order and leaves nothing behind', async () => {
  const now = Date.now();
  const hour = 3_600_000;
  putOffer(percentOffer('SWITCHED', 10, { isActive: false }));
  putOffer(percentOffer('NOTYET01', 10, { startsAt: new Date(now + hour).toISOString() }));
  putOffer(percentOffer('ENDED001', 10, { endsAt: new Date(now - hour).toISOString() }));
  putOffer(percentOffer('USEDUP01', 10, { maxRedemptions: 2, redeemedCount: 2 }));
  const before = stored();
  /** Places `lines` with the cart's copy of the offer `code` (or, for a code the restaurant does not have, a made-up copy), optionally edited. */
  const withCode = (lines, code, edit = {}) => place(lines, { offer: { ...(before.offers.find((o) => o.code === code) ?? percentOffer(code, 10)), ...edit } });
  const tikka = () => [cart('paneer-tikka')]; // 260: below WELCOME10's 300
  assert.deepEqual(await withCode([...tikka(), cart('egg-bhurji')], 'NOSUCH01'), { ok: false, reason: 'rejected' }, 'a code the restaurant does not have');
  assert.deepEqual(await withCode(twoKebabs(), 'MADEUP01', { percentOff: 90 }), { ok: false, reason: 'rejected' }, 'a code that only the cart knows');
  assert.deepEqual(await withCode(tikka(), 'WELCOME10'), { ok: false, reason: 'rejected' }, 'below the minimum order');
  assert.deepEqual(await withCode(tikka(), SHOWCASE), { ok: false, reason: 'rejected' }, 'a buy 1 get 1 with nothing free yet');
  assert.deepEqual(await withCode(twoKebabs(), 'SWITCHED'), { ok: false, reason: 'rejected' }, 'switched off');
  assert.deepEqual(await withCode(twoKebabs(), 'NOTYET01'), { ok: false, reason: 'rejected' }, 'not started');
  assert.deepEqual(await withCode(twoKebabs(), 'ENDED001'), { ok: false, reason: 'rejected' }, 'ended');
  assert.deepEqual(await withCode(twoKebabs(), 'USEDUP01'), { ok: false, reason: 'rejected' }, 'used up');
  assert.equal(stored().orders.length, before.orders.length, 'nothing was written by any refusal');
  assert.deepEqual(stored().offers, before.offers);
  // The offer is the stored one: whatever the cart's copy says about the percent or the minimum is ignored.
  const forged = await withCode([cart('paneer-tikka'), cart('butter-chicken')], 'WELCOME10', { percentOff: 100, minSubtotal: 0, maxDiscount: null });
  assert.equal(forged.order.totals.discount, 62, "WELCOME10 is 10% up to 100 whatever the cart's copy says");
  assert.equal(stored().orders.length, before.orders.length + 1);
  assert.equal(redeemed('WELCOME10'), 1);
  // A sold-out dish is refused as `unavailable` first, as in the database (the dishes are priced before the code is looked at).
  assert.deepEqual(await place([{ ...cart('paneer-tikka'), itemId: 'fish-tikka', menuItemId: 'fish-tikka' }], { offer: percentOffer('NOSUCH01', 10) }), { ok: false, reason: 'unavailable' });
});

test('the code is read as the server reads it (spaces and capitals do not matter), and an offer saved by the old editor, with no offer fields, still works when typed', async () => {
  const old = { code: 'OLDFORM5', title: { en: 'Five' }, description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null, isActive: true, startsAt: null, endsAt: null, maxRedemptions: null, redeemedCount: 0 };
  updateDb((db) => void db.offers.push(old));
  const result = await place([cart('paneer-tikka', [], 2)], { offer: { ...old, code: '  oldform5 ' } });
  assert.equal(result.ok, true);
  assert.deepEqual([result.order.totals.discount, result.order.promoCode, result.order.offer.kind, result.order.offer.auto], [26, 'OLDFORM5', 'percent', false]);
  // ...and it is not automatic: without the code the same basket gets nothing.
  assert.equal((await place([cart('paneer-tikka', [], 2)])).order.totals.discount, 0);
});

test('an automatic offer that is used up stops applying and stops being listed; each order counts it once; the same attempt twice counts once', async () => {
  updateDb((db) => void (db.offers = db.offers.map((o) => (o.code === SHOWCASE ? { ...o, maxRedemptions: 2 } : o))));
  const listed = async () => (await mockServices.menu.getOffers()).map((o) => o.code);
  assert.deepEqual(await listed(), ['WELCOME10', SHOWCASE]);
  const first = await place(twoKebabs(), { idempotencyKey: 'used-up-1' });
  assert.equal(first.order.totals.discount, 220);
  const replay = await place(twoKebabs(), { idempotencyKey: 'used-up-1' });
  assert.equal(replay.order.id, first.order.id);
  assert.equal(redeemed(SHOWCASE), 1, 'a second tap on the same order is not a second redemption');
  assert.deepEqual(await listed(), ['WELCOME10', SHOWCASE], 'one left');
  assert.equal((await place(twoKebabs())).order.totals.discount, 220);
  assert.equal(redeemed(SHOWCASE), 2);
  assert.deepEqual(await listed(), ['WELCOME10'], 'used up: no longer offered');
  const third = await place(twoKebabs());
  assert.deepEqual(third.order.totals, { subtotal: 440, discount: 0, tax: 22, total: 462, taxRateBps: 500 });
  assert.deepEqual([third.order.promoCode, third.order.offer], [null, null]);
  assert.equal(redeemed(SHOWCASE), 2, 'and it is not counted again');
  // Typed, a used-up offer is refused like any code that cannot be redeemed.
  assert.deepEqual(await place(twoKebabs(), { offer: offerRow(SHOWCASE) }), { ok: false, reason: 'rejected' });
});

test('two automatic offers worth the same: the older one wins, then the smaller code', async () => {
  // Dates are counted from the showcase offer's own, so the test does not depend on when the demo data says it was made.
  const showcaseTime = Date.parse(DEMO_SHOWCASE_OFFER.createdAt);
  const day = (n) => new Date(showcaseTime + n * 86_400_000).toISOString();
  const winner = async () => (await place(twoKebabs())).order.offer.code;
  // 50% of 440 = 220, the same as the showcase offer.
  putOffer(percentOffer('ZZZZ50', 50, { autoApply: true, createdAt: day(-5) }));
  assert.equal(await winner(), 'ZZZZ50', 'older than the showcase offer');
  putOffer(percentOffer('AAAA50', 50, { autoApply: true, createdAt: day(-5) }));
  assert.equal(await winner(), 'AAAA50', 'same date: the smaller code');
  putOffer(percentOffer('AAAA50', 50, { autoApply: true, createdAt: day(1) }));
  putOffer(percentOffer('ZZZZ50', 50, { autoApply: true, createdAt: day(1) }));
  assert.equal(await winner(), SHOWCASE, 'both newer than the showcase offer');
  // An offer that is worth more wins whatever its date or code.
  putOffer(percentOffer('ZZZZ60', 60, { autoApply: true, createdAt: day(30) }));
  assert.equal(await winner(), 'ZZZZ60');
});

test('a category offer counts the dishes of that category, a free unit is free with its extras, and the cheapest eligible units are the free ones', async () => {
  putOffer({ ...percentOffer('BREAD1GET1', 100, { autoApply: true }), kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'category', categoryId: 'cat-breads' } });
  // Two garlic naan with butter and cheese (110 each, 40 of it extras) and a paneer tikka outside the category: one naan is free with its extras.
  const extras = await place([cart('garlic-naan', ['butrnaan', 'chesnaan'], 2), cart('paneer-tikka')]);
  assert.deepEqual(extras.order.totals, { subtotal: 480, discount: 110, tax: 18.5, total: 388.5, taxRateBps: 500 });
  assert.equal(extras.order.offer.code, 'BREAD1GET1');
  // A butter naan (60) and a plain garlic naan (70): the cheaper one is free.
  const mixed = await place([cart('garlic-naan'), cart('butter-naan')]);
  assert.equal(mixed.order.totals.discount, 60);
  // One bread only, or two dishes from another category: nothing is free.
  assert.equal((await place([cart('butter-naan')])).order.offer, null);
  assert.equal((await place([cart('paneer-tikka', [], 2)])).order.offer, null);
});

test('getOffers sends what guest_offers sends: only the live offers, oldest first, with the offer fields and none of the owner-only ones', async () => {
  const now = Date.now();
  const hour = 3_600_000;
  putOffer(percentOffer('SWITCHED', 5, { isActive: false }));
  putOffer(percentOffer('NOTYET01', 5, { startsAt: new Date(now + hour).toISOString() }));
  putOffer(percentOffer('ENDED001', 5, { endsAt: new Date(now - hour).toISOString() }));
  putOffer(percentOffer('USEDUP01', 5, { maxRedemptions: 3, redeemedCount: 3 }));
  putOffer(percentOffer('LEFT0001', 5, { maxRedemptions: 3, redeemedCount: 2, startsAt: new Date(now - hour).toISOString(), endsAt: new Date(now + hour).toISOString(), createdAt: new Date(Date.parse(DEMO_SHOWCASE_OFFER.createdAt) + 86_400_000).toISOString() }));
  // An offer as the owner editor of the demo saves it today: none of the offer fields.
  updateDb((db) => void db.offers.push({ code: 'OLDFORM5', title: { en: 'Five' }, description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null, isActive: true, redeemedCount: 0 }));
  const offers = await mockServices.menu.getOffers();
  assert.deepEqual(offers.map((o) => o.code), ['OLDFORM5', 'WELCOME10', SHOWCASE, 'LEFT0001'], 'an undated offer counts as the oldest, then by the date each was made');
  for (const offer of offers) {
    assert.deepEqual(Object.keys(offer).sort(), ['autoApply', 'buyQty', 'code', 'createdAt', 'description', 'getQty', 'kind', 'maxDiscount', 'minSubtotal', 'percentOff', 'scope', 'title']);
    assert.ok(['percent', 'buy_get'].includes(offer.kind));
    assert.equal(typeof offer.autoApply, 'boolean');
  }
  assert.deepEqual(offers.find((o) => o.code === SHOWCASE), DEMO_SHOWCASE_OFFER);
  assert.deepEqual(offers.find((o) => o.code === 'WELCOME10'), { ...DEMO_OFFERS[0], buyQty: null, getQty: null, scope: { type: 'all' } });
  const old = offers.find((o) => o.code === 'OLDFORM5');
  assert.deepEqual([old.kind, old.autoApply, old.scope, old.buyQty, old.getQty], ['percent', false, { type: 'all' }, null, null]);
});

// ── The stored database, offers ─────────────────────────────────────────────────────────────────────────────────────────────────

test('a browser saved at version 2 gets the offer fields and the showcase offer once; what the owner then deletes stays deleted', () => {
  const v2 = { ...legacyBlob(), version: 2 };
  v2.offers.push({ code: 'MINE5', title: { en: 'Five' }, description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null, isActive: false, redeemedCount: 4 });
  store.set(KEY, JSON.stringify(v2));
  const db = readDb();
  assert.equal(db.version, DB_VERSION);
  assert.deepEqual(db.offers.map((o) => o.code), ['WELCOME10', 'MINE5', SHOWCASE]);
  assert.deepEqual(db.offers[1], { ...v2.offers[1], kind: 'percent', autoApply: false, createdAt: '1970-01-01T00:00:00.000Z' }, 'everything the visitor had is kept, the offer fields are added');
  // Saved once in the new shape; the owner deletes the showcase offer and WELCOME10; neither comes back.
  assert.equal(JSON.parse(store.get(KEY)).version, DB_VERSION);
  updateDb((d) => void (d.offers = d.offers.filter((o) => o.code === 'MINE5')));
  assert.deepEqual(readDb().offers.map((o) => o.code), ['MINE5']);
  assert.deepEqual(JSON.parse(store.get(KEY)).offers.map((o) => o.code), ['MINE5']);
});

test('an offer of the visitor\'s own with the showcase offer\'s code is kept as it is; a visitor with no offers at all gets the showcase offer', () => {
  const old = legacyBlob();
  old.offers = [{ code: SHOWCASE, title: { en: 'Mine' }, description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null }];
  store.set(KEY, JSON.stringify(old));
  assert.deepEqual(readDb().offers.map((o) => [o.code, o.title.en, o.kind, o.percentOff, o.autoApply]), [[SHOWCASE, 'Mine', 'percent', 5, false]]);
  const none = legacyBlob();
  none.offers = [];
  store.set(KEY, JSON.stringify(none));
  assert.deepEqual(readDb().offers.map((o) => o.code), [SHOWCASE]);
});

test('a database written by hand with no offers list at all still reads', () => {
  const blob = { ...legacyBlob(), version: 2 };
  delete blob.offers;
  store.set(KEY, JSON.stringify(blob));
  assert.deepEqual(readDb().offers.map((o) => o.code), [SHOWCASE]);
});

// ── The demo's choice of offer against the blind oracle ────────────────────────────────────────────────────────────────────────

/** A small seeded generator, so a failure can be replayed. */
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

test('priceWithOffers (the demo\'s place_order) equals the blind oracle on 3,000 random baskets, stored offers (some switched off, not started, ended or used up) and typed codes', async () => {
  const { priceOrder } = await import('../oracle/offer-oracle.mjs');
  const rand = prng(20261211);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const dishes = DEMO_MENU.flatMap((category) => category.items.map((dish) => ({ id: dish.id, categoryId: category.id })));
  const categories = DEMO_MENU.map((category) => category.id);
  const now = Date.now();
  const hour = 3_600_000;
  const dateOf = (k) => new Date(Date.UTC(2026, 0, 1 + k)).toISOString();
  const counts = { discounted: 0, typedWins: 0, autoWins: 0, refused: 0, notLive: 0 };

  for (let n = 0; n < 3000; n += 1) {
    const lines = Array.from({ length: 1 + Math.floor(rand() * 5) }, (_, i) => {
      const dish = pick(dishes);
      return { itemId: `${dish.id}#${i}`, menuItemId: dish.id, categoryId: dish.categoryId, price: (50 + Math.floor(rand() * 40000)) / 100, quantity: 1 + Math.floor(rand() * 7) };
    });
    const offers = Array.from({ length: 1 + Math.floor(rand() * 5) }, (_, k) => {
      const kind = rand() < 0.5 ? 'percent' : 'buy_get';
      const scopeType = pick(['all', 'all', 'category', 'items']);
      const maxRedemptions = rand() < 0.25 ? 1 + Math.floor(rand() * 3) : null;
      return {
        code: `O${k}${String.fromCharCode(65 + Math.floor(rand() * 26))}`, title: { en: 'x' }, description: {},
        percentOff: kind === 'buy_get' ? pick([100, 100, 50, 25]) : pick([5, 10, 12.5, 33.33, 100]),
        minSubtotal: rand() < 0.3 ? Math.floor(rand() * 600) : 0, maxDiscount: rand() < 0.3 ? 1 + Math.floor(rand() * 300) : null,
        kind, buyQty: 1 + Math.floor(rand() * 3), getQty: 1 + Math.floor(rand() * 2),
        scope: scopeType === 'all' ? { type: 'all' } : scopeType === 'category' ? { type: 'category', categoryId: pick(categories) } : { type: 'items', itemIds: [pick(dishes).id, pick(dishes).id] },
        autoApply: rand() < 0.6, createdAt: dateOf(Math.floor(rand() * 4)),
        isActive: rand() < 0.9,
        startsAt: rand() < 0.1 ? new Date(now + hour).toISOString() : null,
        endsAt: rand() < 0.1 ? new Date(now - hour).toISOString() : null,
        maxRedemptions, redeemedCount: maxRedemptions === null ? 0 : Math.floor(rand() * (maxRedemptions + 1)),
      };
    });
    const isLive = (o) => o.isActive && !o.startsAt && !o.endsAt && (o.maxRedemptions === null || o.redeemedCount < o.maxRedemptions);
    const typedChoice = rand();
    const typedCode = typedChoice < 0.4 ? null : typedChoice < 0.5 ? 'NOSUCH' : pick(offers).code;
    const taxBps = pick([0, 500, 1200]);

    const actual = priceWithOffers(offers, lines, taxBps, typedCode === null ? null : ` ${typedCode.toLowerCase()} `, now);

    const toOracle = (o) => ({
      id: o.code, code: o.code, kind: o.kind, percentOffBps: Math.round(o.percentOff * 100), buyQty: o.buyQty, getQty: o.getQty, scope: o.scope,
      minSubtotalPaise: o.minSubtotal * 100, maxDiscountPaise: o.maxDiscount === null ? null : o.maxDiscount * 100, createdAt: o.createdAt,
      redemptionsLeft: o.maxRedemptions === null ? null : o.maxRedemptions - o.redeemedCount,
    });
    const live = offers.filter(isLive);
    const typed = typedCode === null ? null : offers.find((o) => o.code === typedCode);
    if (typedCode !== null && !(typed && isLive(typed))) {
      assert.deepEqual(actual, { ok: false }, `case ${n}: a typed code that is not live refuses the order`);
      counts.notLive += 1;
      continue;
    }
    const expected = priceOrder({
      lines: lines.map((l) => ({ itemId: l.menuItemId, categoryId: l.categoryId, unitPaise: Math.round(l.price * 100), qty: l.quantity })),
      taxBps, typedOffer: typed ? toOracle(typed) : null, autoOffers: live.filter((o) => o.autoApply).map(toOracle),
    });
    const describe = JSON.stringify({ lines, offers, typedCode, taxBps });
    if (!expected.ok) {
      assert.deepEqual(actual, { ok: false }, `case ${n}: ${describe}`);
      counts.refused += 1;
      continue;
    }
    assert.equal(actual.ok, true, `case ${n}: ${describe}`);
    const paise = (rupees) => Math.round(rupees * 100);
    assert.deepEqual(
      { subtotalPaise: paise(actual.pricing.subtotal), discountPaise: paise(actual.pricing.discount), taxPaise: paise(actual.pricing.tax), totalPaise: paise(actual.pricing.total), offerId: actual.winner ? actual.winner.code : null },
      { subtotalPaise: expected.subtotalPaise, discountPaise: expected.discountPaise, taxPaise: expected.taxPaise, totalPaise: expected.totalPaise, offerId: expected.offerId },
      `case ${n}: ${describe}`,
    );
    assert.equal(actual.pricing.auto, expected.offerId !== null && expected.offerId !== (typed ? typed.code : null), `case ${n}: auto flag`);
    if (expected.discountPaise > 0) counts.discounted += 1;
    if (expected.offerId && typed && expected.offerId === typed.code) counts.typedWins += 1;
    else if (expected.offerId) counts.autoWins += 1;
  }
  assert.ok(counts.discounted > 1000 && counts.typedWins > 150 && counts.autoWins > 400 && counts.refused > 30 && counts.notLive > 200, `the generator must exercise every branch: ${JSON.stringify(counts)}`);
});
