// Combos made of the menu's own dishes in the kitchen history and the back office (docs/menu/combo-spec.md, section 5 and truth table rows 10 and 11, lane D5):
// the top dishes count by dish id (a typed name can no longer split a dish, the units inside combos count with the dish), the text of a combo line
// ("Burger combo (Aloo burger, Chips, Roti x2)") in the orders summary, the orders CSV and the kitchen history, and the kitchen search over a combo's parts.
// All pure code; the markup is covered by tests/e2e/{kds,admin-orders}.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { itemsSummary, nameWithOptions } = await import('../../src/components/admin/orders/orders-model.ts');
const { lineOptionsText } = await import('../../src/lib/ordering/cart-lines.ts');
const { csvRow, itemsCell } = await import('../../src/components/admin/orders/csv.ts');
const { matchesQuery } = await import('../../src/components/kds/kds-utils.ts');
const { todayFigures } = await import('../../src/components/kds/kds-history.ts');

const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const BURGER = U(2);
const CHIPS = U(1);
const COKE = U(4);
const ROTI = U(5);
const COMBO = U(9);

const now = new Date(2026, 11, 8, 15, 0).getTime();
const at = (hour, minute = 0) => new Date(2026, 11, 8, hour, minute).toISOString();

/** A part of a combo as the order line stores it (docs/menu/combo-spec.md, section 4): the dish's names at order time, its id and its count. */
const part = (dishId, names, qty, over = {}) => ({ groupId: `group-${dishId.slice(-2)}`, groupName: { en: 'Part' }, choiceId: `choice-${dishId.slice(-2)}`, choiceName: names, delta: 0, itemId: dishId, ...(qty === undefined ? {} : { qty }), ...over });
const typedChoice = (names) => ({ groupId: 'size0001', groupName: { en: 'Size' }, choiceId: 'large001', choiceName: names, delta: 40 });
const line = (itemId, menuItemId, name, quantity, options = []) => ({ itemId, menuItemId, name: { en: name }, price: 99, quantity, dietary: 'veg', imageUrl: null, options });
const order = (id, lines, over = {}) => ({
  id,
  number: id,
  status: 'completed',
  createdAt: at(13, 0),
  acceptedAt: at(13, 5),
  closedAt: at(14, 0),
  table: { id: 't3', number: 3, isParcel: false },
  lines,
  totals: { subtotal: 99, discount: 0, tax: 5, total: 104, taxRateBps: 500 },
  paymentMethod: 'cash',
  instructions: '',
  promoCode: null,
  ...over,
});

const ALOO = { en: 'Aloo burger', hi: 'आलू बर्गर', gu: 'આલુ બર્ગર' };
const CHIPS_NAMES = { en: 'Chips', hi: 'चिप्स', gu: 'ચિપ્સ' };
const COKE_NAMES = { en: 'Coke', hi: 'कोक', gu: 'કોક' };
const ROTI_NAMES = { en: 'Roti', hi: 'रोटी', gu: 'રોટલી' };

const comboLine = (quantity, over = {}) => line(`row-${quantity}`, COMBO, 'Burger combo', quantity, [part(CHIPS, CHIPS_NAMES), part(BURGER, ALOO, 2), part(COKE, COKE_NAMES)], over);
const topOf = (history) => todayFigures(history, now).top;
const summary = (top) => top.map((dish) => [dish.name.en, dish.quantity, dish.inCombos]);

test('row 10: two burgers in a combo ordered three times are six burgers, and the combo counts as itself', () => {
  const top = topOf([order('o1', [line('r1', COMBO, 'Burger combo', 3, [part(BURGER, ALOO, 2)])])]);
  assert.deepEqual(summary(top), [['Aloo burger', 6, 6], ['Burger combo', 3, 0]]);
  assert.deepEqual(top.map((dish) => dish.dishId), [BURGER, COMBO]);
});

test('row 11: a burger sold alone twice and inside two combos is one entry of four', () => {
  const top = topOf([
    order('o1', [line('r1', BURGER, 'Aloo burger', 2)]),
    order('o2', [line('r2', COMBO, 'Burger combo', 1, [part(BURGER, ALOO)])]),
    order('o3', [line('r3', COMBO, 'Burger combo', 1, [part(BURGER, ALOO)])]),
  ]);
  assert.equal(top.filter((dish) => dish.dishId === BURGER).length, 1, 'one entry, not 2 + 2');
  assert.deepEqual(summary(top), [['Aloo burger', 4, 2], ['Burger combo', 2, 0]]);
});

test('a part that is not in a combo is not counted twice, and a combo with several parts counts each part once per combo', () => {
  const top = topOf([order('o1', [comboLine(2), line('r9', CHIPS, 'Chips', 1)])]);
  // 2 combos: chips 2 + 1 alone, burgers 4, coke 2, combos 2
  assert.deepEqual(summary(top), [['Aloo burger', 4, 4], ['Chips', 3, 2], ['Burger combo', 2, 0], ['Coke', 2, 2]]);
});

test('a typed name can no longer split a dish: the same dish under two spellings is one, two dishes with one name are two', () => {
  const top = topOf([
    order('o1', [line('r1', BURGER, 'Burger', 2)]),
    order('o2', [line('r2', BURGER, 'barger', 1)]),
    order('o3', [line('r3', U(7), 'Burger', 4)]),
  ]);
  assert.equal(top.length, 2);
  const byId = Object.fromEntries(top.map((dish) => [dish.dishId, dish.quantity]));
  assert.deepEqual(byId, { [BURGER]: 3, [U(7)]: 4 });
});

test('the name shown is the newest one the dish had, whichever way the history is sorted', () => {
  const old = order('o1', [line('r1', BURGER, 'Burger', 1)], { closedAt: at(12, 0) });
  const renamed = order('o2', [line('r2', BURGER, 'Aloo tikki burger', 1)], { closedAt: at(14, 30) });
  for (const history of [[old, renamed], [renamed, old]]) assert.equal(topOf(history)[0].name.en, 'Aloo tikki burger');
  // a part carries the dish's name at order time too
  const partOld = order('o3', [line('r3', COMBO, 'Burger combo', 1, [part(BURGER, { en: 'Burger' })])], { closedAt: at(12, 0) });
  const partNew = order('o4', [line('r4', COMBO, 'Burger combo', 1, [part(BURGER, { en: 'Aloo tikki burger' })])], { closedAt: at(14, 30) });
  for (const history of [[partOld, partNew], [partNew, partOld]]) assert.equal(topOf(history).find((dish) => dish.dishId === BURGER).name.en, 'Aloo tikki burger');
});

test('a legacy line with no dish id is counted by its lower-cased English name, and still falls back to the first name it has', () => {
  const legacy = (id, name, quantity, over = {}) => ({ ...line(id, undefined, name, quantity), menuItemId: null, ...over });
  const top = topOf([
    order('o1', [legacy('r1', 'Paneer tikka', 1), legacy('r2', 'paneer TIKKA ', 2)]),
    order('o2', [{ ...legacy('r3', 'x', 1), name: { hi: 'पनीर टिक्का' } }, { ...legacy('r4', 'x', 3), name: { hi: 'पनीर टिक्का' } }]),
  ]);
  assert.deepEqual(top.map((dish) => [dish.dishId, dish.quantity]), [[null, 4], [null, 3]]);
  // a line that has no `menuItemId` field at all (an order stored before ids were kept) is the same
  const { menuItemId: _dropped, ...bare } = line('r5', 'x', 'Naan', 2);
  assert.deepEqual(topOf([order('o3', [bare, { ...bare, itemId: 'r6' }])]).map((dish) => dish.quantity), [4]);
});

test('cancelled orders and orders of other days are not counted, parts included', () => {
  const history = [
    order('o1', [comboLine(1)]),
    order('o2', [comboLine(5)], { status: 'cancelled' }),
    order('o3', [comboLine(7)], { closedAt: new Date(2026, 11, 7, 20, 0).toISOString(), createdAt: new Date(2026, 11, 7, 19, 0).toISOString() }),
  ];
  assert.deepEqual(summary(topOf(history)), [['Aloo burger', 2, 2], ['Burger combo', 1, 0], ['Chips', 1, 1], ['Coke', 1, 1]]);
});

test('ties are listed in a fixed order and the list is cut to the top five', () => {
  const lines = ['Aloo', 'Bhaji', 'Chaat', 'Dosa', 'Egg', 'Fries'].map((name, i) => line(`r${i}`, U(20 + i), name, 1));
  const top = topOf([order('o1', lines)]);
  assert.deepEqual(top.map((dish) => dish.name.en), ['Aloo', 'Bhaji', 'Chaat', 'Dosa', 'Egg']);
  assert.equal(new Set(top.map((dish) => dish.key)).size, 5, 'every entry has its own key for the list');
});

test('lineOptionsText (the text of every sentence that lists a line) writes the parts of a combo and a count above one after the part', () => {
  const options = [part(CHIPS, CHIPS_NAMES), part(BURGER, ALOO), part(ROTI, ROTI_NAMES, 2), part(COKE, COKE_NAMES, 1)];
  assert.equal(lineOptionsText(options, 'en'), 'Chips, Aloo burger, Roti x2, Coke');
  assert.equal(lineOptionsText(options, 'hi'), 'चिप्स, आलू बर्गर, रोटी x2, कोक');
  assert.equal(lineOptionsText(options, 'gu'), 'ચિપ્સ, આલુ બર્ગર, રોટલી x2, કોક');
  // a typed choice and a missing translation are as before; nothing at all is an empty text
  assert.equal(lineOptionsText([typedChoice({ en: 'Large' }), part(ROTI, { en: 'Roti' }, 3)], 'hi'), 'Large, Roti x3');
  assert.equal(lineOptionsText([], 'en'), '');
  assert.equal(lineOptionsText(undefined, 'en'), '');
  assert.equal(lineOptionsText([part(ROTI, { en: '' }, 2)], 'en'), '', 'a part with no name writes nothing, not "x2"');
});

test('the orders summary, the orders CSV cell and the kitchen search read a combo line like any line with options', () => {
  const o = order('1060', [line('r1', COMBO, 'Burger combo', 1, [part(CHIPS, CHIPS_NAMES), part(BURGER, ALOO), part(ROTI, ROTI_NAMES, 2), part(COKE, COKE_NAMES)]), line('r2', U(8), 'Masala chai', 2)]);
  const nameEn = (l) => l.name.en;
  const optsEn = (l) => lineOptionsText(l.options, 'en');
  assert.deepEqual(itemsSummary(o, nameEn, 2, optsEn), { shown: 'Burger combo (Chips, Aloo burger, Roti x2, Coke), 2 × Masala chai', more: 0 });
  assert.equal(itemsCell(o), '1 x Burger combo (Chips, Aloo burger, Roti x2, Coke); 2 x Masala chai');
  assert.equal(nameWithOptions('Burger combo', optsEn(o.lines[0])), 'Burger combo (Chips, Aloo burger, Roti x2, Coke)');

  // the commas inside the brackets stay inside one quoted cell
  const row = csvRow(o);
  assert.ok(row.includes('"1 x Burger combo (Chips, Aloo burger, Roti x2, Coke); 2 x Masala chai"'));

  // the search finds the order by a part, alone or with the combo, in either language
  const find = (q, locale = 'en') => matchesQuery(o, q, locale, 'Table 3');
  assert.equal(find('chips'), true);
  assert.equal(find('burger combo chips'), true, 'the combo and its first part together');
  assert.equal(find('chips aloo burger'), true, 'parts one after the other');
  assert.equal(find('aloo burger'), true);
  assert.equal(find('pepsi'), false);
  assert.equal(find('masala chai chips'), false, 'a part belongs to its own line only');
  assert.equal(find('चिप्स', 'hi'), true);
  assert.equal(find('chips', 'hi'), true);
  assert.equal(find('આલુ બર્ગર', 'gu'), true);
});
