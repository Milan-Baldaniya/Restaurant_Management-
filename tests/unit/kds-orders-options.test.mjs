// Order lines with chosen options in the kitchen display and the back office (docs/menu/CONTRACT.md, lane L5): the orders list summary, the orders CSV
// cell, the kitchen search, the prep checklist progress and the history's top dishes. All pure code; the markup is covered by tests/e2e/{kds,admin-orders}.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

// The app's own files use the `@/` alias and extension-less imports, which plain node cannot resolve: the helper teaches it (see the helper).
registerAtAlias();
const { itemsSummary, nameWithOptions } = await import('../../src/components/admin/orders/orders-model.ts');
const { csvRow, itemsCell } = await import('../../src/components/admin/orders/csv.ts');
const { matchesQuery, prepProgress } = await import('../../src/components/kds/kds-utils.ts');
const { todayFigures } = await import('../../src/components/kds/kds-history.ts');
const { optionsText } = await import('../../src/lib/menu/options-text.ts');

const option = (groupId, choiceId, names, delta = 0) => ({ groupId, groupName: { en: groupId }, choiceId, choiceName: names, delta });
const line = (itemId, name, quantity, options, over = {}) => ({ itemId, menuItemId: `dish-${name}`, name: { en: name }, price: 100, quantity, dietary: 'veg', imageUrl: null, options, ...over });
const order = (lines, over = {}) => ({
  id: 'order-1',
  number: '1050',
  status: 'pending',
  createdAt: new Date(2026, 11, 8, 13, 0).toISOString(),
  table: { id: 't3', number: 3, isParcel: false },
  lines,
  totals: { subtotal: 300, discount: 0, tax: 15, total: 315, taxRateBps: 500 },
  paymentMethod: 'cash',
  instructions: '',
  promoCode: null,
  ...over,
});

const LARGE = option('size', 'large001', { en: 'Large', hi: 'बड़ा', gu: 'મોટો' }, 40);
const CHEESE = option('extras', 'cheese01', { en: 'Extra cheese', hi: 'एक्स्ट्रा चीज़', gu: 'એક્સ્ટ્રા ચીઝ' }, 20);
const nameEn = (l) => l.name.en;
const optsEn = (l) => optionsText(l.options, 'en');

test('nameWithOptions puts the options in brackets and leaves a plain dish alone', () => {
  assert.equal(nameWithOptions('Burger', 'Large, Extra cheese'), 'Burger (Large, Extra cheese)');
  assert.equal(nameWithOptions('Burger', ''), 'Burger');
});

test('itemsSummary: without options it is what it always was', () => {
  const o = order([line('a', 'Paneer tikka', 2, []), line('b', 'Naan', 1, []), line('c', 'Lassi', 1, [])]);
  assert.deepEqual(itemsSummary(o, nameEn), { shown: '2 × Paneer tikka, Naan', more: 1 });
  // a legacy line stored before options existed has no `options` at all
  const legacy = order([line('a', 'Paneer tikka', 2, undefined)]);
  assert.deepEqual(itemsSummary(legacy, nameEn, 2, optsEn), { shown: '2 × Paneer tikka', more: 0 });
});

test('itemsSummary: the chosen options follow the dish and the count of the rest is right', () => {
  const o = order([line('burger:cheese01.large001', 'Burger', 2, [LARGE, CHEESE]), line('naan', 'Naan', 1, []), line('burger:small001', 'Burger', 1, [option('size', 'small001', { en: 'Small' })])]);
  assert.deepEqual(itemsSummary(o, nameEn, 2, optsEn), { shown: '2 × Burger (Large, Extra cheese), Naan', more: 1 });
  assert.deepEqual(itemsSummary(o, nameEn, 3, optsEn), { shown: '2 × Burger (Large, Extra cheese), Naan, Burger (Small)', more: 0 });
  // in Hindi the option names are Hindi, and a missing translation falls back to English
  const hi = (l) => optionsText(l.options, 'hi');
  assert.equal(itemsSummary(o, nameEn, 1, hi).shown, '2 × Burger (बड़ा, एक्स्ट्रा चीज़)');
  assert.equal(optionsText([option('size', 'small001', { en: 'Small' })], 'hi'), 'Small');
});

test('the orders CSV cell lists the options after each dish, in English, and stays one quoted cell', () => {
  const o = order([line('a', 'Burger', 2, [LARGE, CHEESE]), line('b', 'Naan', 1, [])]);
  assert.equal(itemsCell(o), '2 x Burger (Large, Extra cheese); 1 x Naan');
  // a dish with no options, and a legacy line with no `options` field, print exactly as before
  assert.equal(itemsCell(order([line('a', 'Paneer tikka', 2, []), line('b', 'Naan', 1, undefined)])), '2 x Paneer tikka; 1 x Naan');
  // only a Hindi name was saved for the choice: the cell shows it rather than nothing
  assert.equal(itemsCell(order([line('a', 'Burger', 1, [option('size', 'large001', { hi: 'बड़ा' })])])), '1 x Burger (बड़ा)');

  // the comma inside the brackets must not split the cell: read the row back with a small CSV reader
  const cells = [];
  let cell = '';
  let quoted = false;
  const text = csvRow(o);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (cells.push(cell), (cell = ''));
    else cell += c;
  }
  cells.push(cell);
  assert.equal(cells.length, 14);
  assert.equal(cells[0], '1050');
  assert.equal(cells[7], '2 x Burger (Large, Extra cheese); 1 x Naan');
  // a quote inside a choice name is doubled, never ends the cell early
  assert.ok(csvRow(order([line('a', 'Burger', 1, [option('x', 'quote001', { en: 'Extra "hot"' })])])).includes('"1 x Burger (Extra ""hot"")"'));
});

test('the kitchen search finds an order by a chosen option, alone or with the dish, in either language', () => {
  const o = order([line('burger:cheese01.large001', 'Burger', 2, [LARGE, CHEESE]), line('naan', 'Naan', 1, [])]);
  const find = (q, locale = 'en') => matchesQuery(o, q, locale, 'Table 3');
  assert.equal(find('extra cheese'), true);
  assert.equal(find('LARGE'), true);
  assert.equal(find('burger large'), true, 'the dish and its option together');
  assert.equal(find('large extra'), true, 'options one after the other');
  assert.equal(find('burger'), true);
  assert.equal(find('naan large'), false, 'an option belongs to its own dish only');
  assert.equal(find('small'), false);
  assert.equal(find('size'), false, 'a group name is not a dish or a choice');
  // Hindi shown: the Hindi option name finds it, and so does the English one
  assert.equal(find('बड़ा', 'hi'), true);
  assert.equal(find('large', 'hi'), true);
  // the things the search always found are still found
  assert.equal(find('1050'), true);
  assert.equal(find('#1050'), true);
  assert.equal(find('table 3'), true);
  assert.equal(find(''), true);
  // a legacy order (lines without options) is searched by dish as before
  const legacy = order([line('a', 'Paneer tikka', 1, undefined)]);
  assert.equal(matchesQuery(legacy, 'paneer', 'en', 'Table 3'), true);
  assert.equal(matchesQuery(legacy, 'large', 'en', 'Table 3'), false);
});

test('the prep checklist counts lines: one dish with two sets of choices is two rows', () => {
  const half = line('dal:half0001', 'Dal makhani', 1, [option('size', 'half0001', { en: 'Half' })]);
  const full = line('dal:full0001', 'Dal makhani', 1, [option('size', 'full0001', { en: 'Full' })]);
  const naan = line('naan', 'Naan', 2, []);
  const o = order([half, full, naan]);
  assert.deepEqual(prepProgress(o), { done: 0, total: 3 });
  assert.deepEqual(prepProgress({ ...o, prepChecked: [] }), { done: 0, total: 3 });
  assert.deepEqual(prepProgress({ ...o, prepChecked: ['dal:half0001'] }), { done: 1, total: 3 }, 'ticking the Half row does not tick the Full row');
  assert.deepEqual(prepProgress({ ...o, prepChecked: ['dal:half0001', 'dal:full0001', 'naan'] }), { done: 3, total: 3 });
  // on the live server a line's id is its order_items row: the same dish on two rows is still two rows
  const live = order([line('row-1', 'Dal makhani', 1, [option('size', 'half0001', { en: 'Half' })]), line('row-2', 'Dal makhani', 1, [option('size', 'full0001', { en: 'Full' })])], { prepChecked: ['row-2'] });
  assert.deepEqual(prepProgress(live), { done: 1, total: 2 });
});

test('the history\'s top dishes count Half and Full of a dish as one dish (by the dish id, not the name)', () => {
  const now = new Date(2026, 11, 8, 15, 0).getTime();
  const served = (id, lines) => order(lines, { id, number: id, status: 'completed', closedAt: new Date(2026, 11, 8, 14, 0).toISOString(), acceptedAt: new Date(2026, 11, 8, 13, 5).toISOString() });
  const history = [
    served('o1', [line('row-1', 'Dal makhani', 1, [option('size', 'half0001', { en: 'Half' })], { menuItemId: 'dal' }), line('row-2', 'Naan', 2, [])]),
    served('o2', [line('row-3', 'Dal makhani', 2, [option('size', 'full0001', { en: 'Full' })], { menuItemId: 'dal' })]),
    // the same dish (same id) with the name typed another way is still that dish; combo-spec.md section 5
    served('o3', [line('row-4', 'dal MAKHANI ', 1, [], { menuItemId: 'dal' })]),
    // an order that was cancelled is not sold
    { ...served('o4', [line('row-5', 'Dal makhani', 9, [], { menuItemId: 'dal' })]), status: 'cancelled' },
  ];
  const { top, count } = todayFigures(history, now);
  assert.equal(count, 3);
  assert.deepEqual(top.map((t) => [t.name.en.trim().toLowerCase(), t.quantity]), [['dal makhani', 4], ['naan', 2]]);
  // mock-style line keys (dish id and choice ids): still one dish
  const keyed = [served('o5', [line('dish-dal:full0001', 'Dal makhani', 1, [option('size', 'full0001', { en: 'Full' })], { menuItemId: 'dal' }), line('dish-dal:half0001', 'Dal makhani', 1, [option('size', 'half0001', { en: 'Half' })], { menuItemId: 'dal' })])];
  assert.deepEqual(todayFigures(keyed, now).top.map((t) => t.quantity), [2]);
});
