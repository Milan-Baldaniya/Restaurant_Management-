// The live guest adapter's mapping of combos made of the menu's own dishes (docs/menu/combo-spec.md, section 3 and 4; src/lib/services/supabase/guest-mappers.ts).
// `guest_menu` sends every linked choice resolved (the dish's live names, `imageUrl`, `dietary`, `qty`, `itemId`, `available`), and an order line's options carry `itemId` and
// `qty` for a linked choice. Both must reach the screens exactly as sent, a typed choice must stay exactly what it was, and junk must never reach a screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepWhatTheGuestSaw, toGuestMenu, toOrder, toPlaceOrderLines } from '../../src/lib/services/supabase/guest-mappers.ts';

const U = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ALOO = U(2);
const CHIPS = U(1);

/** What `guest_menu` sends for a combo (migration 20261211120000): linked choices resolved, one typed choice beside them. */
const sentCombo = () => ({
  id: U(9), categoryId: 'c1', name: { en: 'Burger combo' }, description: { en: '' }, price: 99, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: ['combo'],
  options: [
    { id: 'sizegrp1', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'regular01', name: { en: 'Regular' }, delta: 0, available: true, default: true }] },
    {
      id: 'chipsgrp1', name: { en: 'Chips' }, kind: 'single', min: 1, max: 1,
      choices: [{ id: 'chipsch01', name: { en: 'Chips', hi: 'चिप्स', gu: 'ચિપ્સ' }, delta: 0, available: true, default: true, itemId: CHIPS, qty: 2, imageUrl: 'https://img.test/chips.jpg', dietary: 'veg' }],
    },
    {
      id: 'burger01', name: { en: 'Burger' }, kind: 'single', min: 1, max: 1,
      choices: [
        { id: 'aloobu001', name: { en: 'Aloo burger', hi: 'आलू बर्गर', gu: 'આલુ બર્ગર' }, delta: 0, available: true, itemId: ALOO, qty: 1, imageUrl: null, dietary: 'veg' },
        // A dish that was deleted: the cached name, no picture, no dietary mark, never available.
        { id: 'gone00001', name: { en: 'cache' }, delta: 0, available: false, itemId: U(7), qty: 1, imageUrl: null, dietary: null },
      ],
    },
  ],
});
const menuOf = (item) => [{ id: 'c1', name: { en: 'Mains' }, sortOrder: 1, items: [item] }];

test('guest_menu: a linked choice keeps its dish, count, picture, dietary mark and the dish\'s names; `default` still becomes `isDefault`', () => {
  const [{ items: [combo] }] = toGuestMenu(menuOf(sentCombo()));
  const [size, chips, burger] = combo.options;
  assert.deepEqual(size.choices, [{ id: 'regular01', name: { en: 'Regular' }, delta: 0, available: true, isDefault: true }], 'a typed choice is exactly as before: no link fields');
  assert.deepEqual(chips.choices, [{ id: 'chipsch01', name: { en: 'Chips', hi: 'चिप्स', gu: 'ચિપ્સ' }, delta: 0, available: true, isDefault: true, itemId: CHIPS, qty: 2, imageUrl: 'https://img.test/chips.jpg', dietary: 'veg' }]);
  assert.deepEqual(burger.choices[0], { id: 'aloobu001', name: { en: 'Aloo burger', hi: 'आलू बर्गर', gu: 'આલુ બર્ગર' }, delta: 0, available: true, itemId: ALOO, qty: 1, imageUrl: null, dietary: 'veg' });
  assert.deepEqual(burger.choices[1], { id: 'gone00001', name: { en: 'cache' }, delta: 0, available: false, itemId: U(7), qty: 1, imageUrl: null, dietary: null }, 'a dangling link is unavailable, never free');
  assert.ok(combo.options.flatMap((group) => group.choices).every((choice) => !('default' in choice)));
  assert.deepEqual(combo.badges, ['combo']);
});

test('guest_menu: a function that does not send a count reads as 1; a bad count, picture or dietary mark never reaches a screen', () => {
  const sent = sentCombo();
  const [, chips, burger] = sent.options;
  delete chips.choices[0].qty;
  burger.choices[0].qty = 11;
  burger.choices[1].qty = 1.5;
  burger.choices[0].imageUrl = 42;
  burger.choices[0].dietary = 'vegan';
  delete burger.choices[1].imageUrl;
  const [{ items: [combo] }] = toGuestMenu(menuOf(sent));
  assert.equal(combo.options[1].choices[0].qty, 1);
  assert.deepEqual([combo.options[2].choices[0].qty, combo.options[2].choices[0].imageUrl, combo.options[2].choices[0].dietary], [1, null, null]);
  assert.deepEqual([combo.options[2].choices[1].qty, combo.options[2].choices[1].imageUrl], [1, null]);
});

test('guest_menu: a count, picture or dietary mark on a choice that links no dish is dropped (a count means nothing without a dish)', () => {
  const sent = sentCombo();
  sent.options[0].choices[0] = { ...sent.options[0].choices[0], qty: 3, imageUrl: 'https://img.test/x.jpg', dietary: 'veg' };
  sent.options[2].choices[0] = { ...sent.options[2].choices[0], itemId: '' };
  const [{ items: [combo] }] = toGuestMenu(menuOf(sent));
  assert.deepEqual(combo.options[0].choices[0], { id: 'regular01', name: { en: 'Regular' }, delta: 0, available: true, isDefault: true });
  assert.ok(['itemId', 'qty', 'imageUrl', 'dietary'].every((key) => !(key in combo.options[2].choices[0])));
});

const PART = { groupId: 'chipsgrp1', groupName: { en: 'Chips' }, choiceId: 'chipsch01', choiceName: { en: 'Chips', hi: 'चिप्स', gu: 'ચિપ્સ' }, delta: 0, itemId: CHIPS, qty: 2 };
const TYPED = { groupId: 'sizegrp1', groupName: { en: 'Size' }, choiceId: 'regular01', choiceName: { en: 'Regular' }, delta: 0 };
const serverLine = (options, over = {}) => ({ itemId: 'row-1', menuItemId: U(9), name: { en: 'Burger combo' }, price: 99, quantity: 3, dietary: 'veg', imageUrl: null, options, ...over });
const serverOrder = (lines) => ({
  id: 'o1', number: '1', status: 'pending', createdAt: '2026-12-08T10:00:00Z', table: null, lines,
  totals: { subtotal: 297, discount: 0, tax: 14.85, total: 311.85, taxRateBps: 500 }, paymentMethod: 'cash', instructions: '', promoCode: null,
});

test('orders: a linked option keeps its dish and count (1 when the function sends none); a typed option stays exactly as it was; junk entries do not crash', () => {
  const order = toOrder(serverOrder([serverLine([TYPED, PART, { ...PART, choiceId: 'aloobu001', qty: undefined, itemId: ALOO }, { ...TYPED, choiceId: 'tidy0001', itemId: '', qty: 4 }, null])]));
  const [typed, part, noCount, emptyLink, junk] = order.lines[0].options;
  assert.deepEqual(typed, TYPED);
  assert.deepEqual(part, PART);
  assert.deepEqual([noCount.itemId, noCount.qty], [ALOO, 1]);
  assert.deepEqual(emptyLink, { ...TYPED, choiceId: 'tidy0001' }, 'a count with no dish is dropped');
  assert.equal(junk, null);
  assert.equal(order.lines[0].quantity, 3);
});

test('orders: the placed order keeps the parts the server wrote, the photo and dietary mark the guest saw, and nothing about a part is sent to place_order', () => {
  const cartLine = { itemId: `${U(9)}:chipsch01.regular01`, menuItemId: U(9), name: { en: 'Burger combo' }, price: 99, quantity: 3, dietary: 'veg', imageUrl: 'https://img.test/combo.jpg', options: [TYPED, PART] };
  const placed = keepWhatTheGuestSaw(serverOrder([serverLine([TYPED, PART])]), [cartLine]);
  assert.equal(placed.lines[0].imageUrl, 'https://img.test/combo.jpg');
  assert.deepEqual(placed.lines[0].options, [TYPED, PART]);
  // The server knows the parts: only the combo's id, its count and the chosen choice ids are sent.
  assert.deepEqual(toPlaceOrderLines([cartLine]), [{ itemId: U(9), quantity: 3, options: ['regular01', 'chipsch01'] }]);
  for (const sent of toPlaceOrderLines([cartLine])) assert.deepEqual(Object.keys(sent).sort(), ['itemId', 'options', 'quantity']);
});

test('kitchen and history orders go through the same mapping: a combo line arrives with its parts', () => {
  const kitchenSnapshot = { active: [serverOrder([serverLine([TYPED, PART])])], history: [serverOrder([serverLine([PART], { itemId: 'row-2' })])] };
  const mapped = { active: kitchenSnapshot.active.map(toOrder), history: kitchenSnapshot.history.map(toOrder) };
  assert.deepEqual(mapped.active[0].lines[0].options.map((o) => [o.choiceId, o.itemId ?? null, o.qty ?? null]), [['regular01', null, null], ['chipsch01', CHIPS, 2]]);
  assert.deepEqual(mapped.history[0].lines[0].options, [PART]);
});
