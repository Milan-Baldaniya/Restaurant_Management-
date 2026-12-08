// The live guest adapter's mapping (src/lib/services/supabase/guest-mappers.ts): what `guest_menu`, `guest_orders`, `place_order` and `kitchen_snapshot` give and
// take, shaped into the app's types (docs/menu/CONTRACT.md, section 2). Pure code; the RPC calls themselves are covered by tests/db and tests/e2e/live-*.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepWhatTheGuestSaw, toGuestMenu, toGuestOffers, toOrder, toPlaceOrderLines, toPlaceOrderPromo } from '../../src/lib/services/supabase/guest-mappers.ts';

const storedChoice = (id, delta, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const storedMenu = () => [
  {
    id: 'c1',
    name: { en: 'Mains' },
    sortOrder: 1,
    items: [
      {
        id: 'd1', categoryId: 'c1', name: { en: 'Biryani' }, description: { en: '' }, price: 250, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false,
        options: [
          { id: 'size0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [storedChoice('half0001', 0, { default: true }), storedChoice('full0001', 180, { default: false })] },
          { id: 'xtra0001', name: { en: 'Extras' }, kind: 'multi', min: 0, max: 2, choices: [storedChoice('rait0001', 20, { available: false })] },
        ],
        badges: ['best_seller', 'new'],
      },
      // What a database function that has not been upgraded yet sends: no options, no badges.
      { id: 'd2', categoryId: 'c1', name: { en: 'Naan' }, description: { en: '' }, price: 60, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: true },
      { id: 'd3', categoryId: 'c1', name: { en: 'Raita' }, description: { en: '' }, price: 40, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, options: null, badges: null },
    ],
  },
];

test('guest_menu: a stored `default` becomes `isDefault` (only when true), and everything else about a choice is kept', () => {
  const [category] = toGuestMenu(storedMenu());
  const [size, extras] = category.items[0].options;
  assert.deepEqual(size.choices, [
    { id: 'half0001', name: { en: 'half0001' }, delta: 0, available: true, isDefault: true },
    { id: 'full0001', name: { en: 'full0001' }, delta: 180, available: true },
  ]);
  assert.ok(size.choices.every((choice) => !('default' in choice)));
  assert.deepEqual(extras.choices, [{ id: 'rait0001', name: { en: 'rait0001' }, delta: 20, available: false }]);
  assert.deepEqual([size.id, size.kind, size.min, size.max, size.name], ['size0001', 'single', 1, 1, { en: 'Size' }]);
  assert.deepEqual(category.items[0].badges, ['best_seller', 'new']);
  assert.equal(category.items[0].price, 250);
});

test('guest_menu: a dish with no options or badges (an older function, or null) gets empty lists', () => {
  const [category] = toGuestMenu(storedMenu());
  for (const dish of category.items.slice(1)) assert.deepEqual([dish.options, dish.badges], [[], []], dish.id);
  assert.equal(category.items[1].isPopular, true);
});

test('guest_menu: a category with no items, and a reply that is not a list, are an empty menu rather than a crash', () => {
  assert.deepEqual(toGuestMenu([{ id: 'c9', name: { en: 'Empty' }, sortOrder: 2 }]), [{ id: 'c9', name: { en: 'Empty' }, sortOrder: 2, items: [] }]);
  assert.deepEqual(toGuestMenu(null), []);
  assert.deepEqual(toGuestMenu({ error: 'x' }), []);
});

const FULL = { groupId: 'size0001', groupName: { en: 'Size' }, choiceId: 'full0001', choiceName: { en: 'Full' }, delta: 180 };
const RAITA = { groupId: 'xtra0001', groupName: { en: 'Extras' }, choiceId: 'rait0001', choiceName: { en: 'Raita' }, delta: 20 };
const serverLine = (over = {}) => ({ itemId: 'row-1', menuItemId: 'd1', name: { en: 'Biryani' }, price: 430, quantity: 1, dietary: 'veg', imageUrl: null, options: [FULL], ...over });
const serverOrder = (lines) => ({
  id: 'o1', number: '1', status: 'pending', createdAt: '2026-12-08T10:00:00Z', table: null, lines,
  totals: { subtotal: 430, discount: 0, tax: 21.5, total: 451.5, taxRateBps: 500 }, paymentMethod: 'cash', instructions: '', promoCode: null,
});

test('orders: every line has `options` (an older function sends none) and a `menuItemId` (null once the dish is gone)', () => {
  const order = toOrder(serverOrder([serverLine(), serverLine({ itemId: 'row-2', menuItemId: undefined, options: undefined }), serverLine({ itemId: 'row-3', menuItemId: null, options: [] })]));
  assert.equal(order.lines[0].options.length, 1);
  assert.deepEqual([order.lines[1].menuItemId, order.lines[1].options], [null, []]);
  assert.deepEqual([order.lines[2].menuItemId, order.lines[2].options], [null, []]);
  assert.equal(order.totals.total, 451.5);
  assert.equal(order.lines[0].itemId, 'row-1', "the server's row id stays the line id");
});

const cartLine = (over = {}) => ({ itemId: 'd1:full0001', menuItemId: 'd1', name: { en: 'Biryani' }, price: 430, quantity: 2, dietary: 'veg', imageUrl: null, options: [FULL], ...over });

test('place_order payload: the DISH id and the chosen choice ids, never the cart line key, never a price', () => {
  assert.deepEqual(toPlaceOrderLines([cartLine()]), [{ itemId: 'd1', quantity: 2, options: ['full0001'] }]);
  const two = cartLine({ itemId: 'd1:full0001.rait0001', options: [FULL, RAITA] });
  assert.deepEqual(toPlaceOrderLines([two]), [{ itemId: 'd1', quantity: 2, options: ['full0001', 'rait0001'] }]);
  for (const sent of toPlaceOrderLines([cartLine(), two])) assert.ok(!('price' in sent) && !('name' in sent));
});

test('place_order payload: a dish without options is sent exactly as before, and a cart saved before options existed still works', () => {
  assert.deepEqual(toPlaceOrderLines([cartLine({ itemId: 'd2', menuItemId: 'd2', options: [], quantity: 3 })]), [{ itemId: 'd2', quantity: 3 }]);
  const legacy = { itemId: 'd2', name: { en: 'Naan' }, price: 60, quantity: 1, dietary: 'veg', imageUrl: null };
  assert.deepEqual(toPlaceOrderLines([legacy]), [{ itemId: 'd2', quantity: 1 }]);
});

test('the placed order keeps the photo and dietary marker the guest saw, matched by DISH (never by name), and the server keeps its own where it has one', () => {
  const sent = [
    cartLine({ itemId: 'd1:full0001', imageUrl: 'https://img.test/biryani.jpg', quantity: 1 }),
    cartLine({ itemId: 'd1', imageUrl: 'https://img.test/biryani.jpg', quantity: 1, options: [] }),
    // Two different dishes with the same name: the photo and marker must follow the dish.
    cartLine({ itemId: 'd7', menuItemId: 'd7', name: { en: 'Special' }, imageUrl: 'https://img.test/seven.jpg', dietary: 'egg', options: [] }),
    cartLine({ itemId: 'd8', menuItemId: 'd8', name: { en: 'Special' }, imageUrl: 'https://img.test/eight.jpg', dietary: 'non_veg', options: [] }),
  ];
  const placed = keepWhatTheGuestSaw(
    serverOrder([
      serverLine({ itemId: 'row-1', menuItemId: 'd1' }),
      serverLine({ itemId: 'row-2', menuItemId: 'd1', options: [] }),
      serverLine({ itemId: 'row-3', menuItemId: 'd8', name: { en: 'Special' }, dietary: null, options: [] }),
      serverLine({ itemId: 'row-4', menuItemId: 'd7', name: { en: 'Special' }, dietary: null, imageUrl: 'https://server.test/own.jpg', options: [] }),
      serverLine({ itemId: 'row-5', menuItemId: null, name: { en: 'Special' }, dietary: null, options: [] }),
    ]),
    sent,
  );
  assert.deepEqual(placed.lines.map((l) => [l.itemId, l.imageUrl, l.dietary]), [
    ['row-1', 'https://img.test/biryani.jpg', 'veg'],
    ['row-2', 'https://img.test/biryani.jpg', 'veg'],
    ['row-3', 'https://img.test/eight.jpg', 'non_veg'],
    ['row-4', 'https://server.test/own.jpg', 'egg'],
    ['row-5', null, null],
  ]);
  assert.equal(placed.totals.total, 451.5, "the server's totals are kept");
  assert.equal(placed.lines[0].options.length, 1);
});

// ── Offers (docs/menu/CONTRACT-C.md): `guest_offers` in, the applied offer on every order, `p_promo` out ─────────────────────────────

/** What `public.guest_offers` returns for an automatic buy 1 get 1 on two dishes and for a plain percent offer (migration 20261210120000), as the database sends it. */
const serverOffers = () => [
  {
    code: 'WELCOME10', title: { en: '10% off', hi: '10% छूट', gu: '10% છૂટ' }, description: { en: 'On orders of ₹300 or more.' }, percentOff: 10, minSubtotal: 300, maxDiscount: 100,
    kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, createdAt: '2026-12-01T10:00:00.123456+00:00',
  },
  {
    code: 'BOGOKEBAB', title: { en: 'Buy 1 get 1' }, description: { en: '' }, percentOff: 100, minSubtotal: 0, maxDiscount: null,
    kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'items', itemIds: ['d1', 'd2'] }, autoApply: true, createdAt: '2026-12-10T10:00:00+00:00',
  },
  {
    code: 'BREADB2G1', title: { en: 'Buy 2 get 1 at half price' }, description: {}, percentOff: 50, minSubtotal: 0, maxDiscount: 40,
    kind: 'buy_get', buyQty: 2, getQty: 1, scope: { type: 'category', categoryId: 'c1' }, autoApply: true, createdAt: '2026-12-11T10:00:00+00:00',
  },
];

test('guest_offers: every offer arrives with its kind, buy and get counts, scope, autoApply and creation time', () => {
  const [welcome, bogo, bread] = toGuestOffers(serverOffers());
  assert.deepEqual(welcome, { ...serverOffers()[0] });
  assert.deepEqual(bogo, { ...serverOffers()[1] });
  assert.deepEqual([bogo.kind, bogo.buyQty, bogo.getQty, bogo.scope, bogo.autoApply, bogo.percentOff], ['buy_get', 1, 1, { type: 'items', itemIds: ['d1', 'd2'] }, true, 100]);
  assert.deepEqual([bread.kind, bread.buyQty, bread.getQty, bread.scope, bread.maxDiscount], ['buy_get', 2, 1, { type: 'category', categoryId: 'c1' }, 40]);
  // The creation time is what the tie-break reads: Date.parse understands the database's microseconds and offset.
  assert.ok(Date.parse(welcome.createdAt) < Date.parse(bogo.createdAt));
});

test('guest_offers: an older function (no offer fields), numbers sent as text, a percent offer with stray buy counts, an unknown scope and junk in the list', () => {
  const old = { code: 'OLDCODE5', title: { en: 'Five' }, description: { en: '' }, percentOff: '5.00', minSubtotal: '0', maxDiscount: null };
  const [parsed] = toGuestOffers([old]);
  assert.deepEqual(parsed, { code: 'OLDCODE5', title: { en: 'Five' }, description: { en: '' }, percentOff: 5, minSubtotal: 0, maxDiscount: null, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false });
  assert.ok(!('createdAt' in parsed), 'no creation time is invented');
  const [stray] = toGuestOffers([{ ...serverOffers()[0], buyQty: 3, getQty: 3 }]);
  assert.deepEqual([stray.kind, stray.buyQty, stray.getQty], ['percent', null, null], 'a percent offer has no buy or get counts');
  const [odd] = toGuestOffers([{ ...serverOffers()[1], scope: { type: 'galaxy' }, kind: 'something' }]);
  assert.deepEqual([odd.kind, odd.scope, odd.buyQty], ['percent', { type: 'all' }, null]);
  assert.deepEqual(toGuestOffers([null, 'x', 7, [], { title: {} }, serverOffers()[0]]).map((o) => o.code), ['WELCOME10']);
  assert.deepEqual(toGuestOffers(null), []);
  assert.deepEqual(toGuestOffers({ error: 'x' }), []);
});

const offerSnapshot = { code: 'BOGOKEBAB', title: { en: 'Buy 1 get 1', hi: '1 के साथ 1', gu: '1 સાથે 1' }, kind: 'buy_get', auto: true };

test('orders: the applied offer is kept, and an order with none (or from an older function) reads as null', () => {
  const placed = toOrder({ ...serverOrder([serverLine()]), promoCode: 'BOGOKEBAB', offer: offerSnapshot });
  assert.deepEqual(placed.offer, offerSnapshot);
  assert.equal(placed.promoCode, 'BOGOKEBAB');
  assert.equal(toOrder(serverOrder([serverLine()])).offer, null, 'no offer key at all');
  assert.equal(toOrder({ ...serverOrder([serverLine()]), offer: null }).offer, null);
  assert.equal(toOrder({ ...serverOrder([serverLine()]), offer: 'BOGOKEBAB' }).offer, null, 'junk is not an offer');
  assert.deepEqual(toOrder({ ...serverOrder([serverLine()]), offer: { code: 'WELCOME10', kind: 'percent' } }).offer, { code: 'WELCOME10', title: {}, kind: 'percent', auto: false });
  assert.deepEqual(toOrder({ ...serverOrder([serverLine()]), offer: { code: 'X', title: { en: 'X' }, kind: 'weird', auto: 'yes' } }).offer, { code: 'X', title: { en: 'X' }, kind: 'percent', auto: false });
  // It survives the step that puts back the photos and dietary markers the guest saw.
  assert.deepEqual(keepWhatTheGuestSaw({ ...serverOrder([serverLine()]), offer: offerSnapshot }, [cartLine()]).offer, offerSnapshot);
});

test('place_order sends the code the guest typed and nothing else: no automatic offer, null when nothing was typed', () => {
  assert.equal(toPlaceOrderPromo(null), null);
  assert.equal(toPlaceOrderPromo(undefined), null);
  assert.equal(toPlaceOrderPromo({ code: 'WELCOME10' }), 'WELCOME10');
  assert.equal(toPlaceOrderPromo({ code: '  WELCOME10 ' }), 'WELCOME10');
  assert.equal(toPlaceOrderPromo({ code: '   ' }), null);
  assert.equal(toPlaceOrderPromo({ code: '' }), null);
  // The order lines carry no offer either: the server prices them and chooses the automatic offer itself.
  for (const sent of toPlaceOrderLines([cartLine()])) assert.deepEqual(Object.keys(sent).sort(), ['itemId', 'options', 'quantity']);
});
