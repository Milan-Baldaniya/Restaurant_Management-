// src/components/guest/v2/menu-model.ts and menu-version.ts: the pure part of the new guest menu page (docs/menu/guest-v2-spec.md). What the round "+" does, which diet tabs
// show, which offer leads the offer line and how it reads in English, Hindi and Gujarati, the tag a card shows, which plates load first, and which menu a guest gets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';
import { guestMenuV2Messages } from '../../src/i18n/messages/modules/guestMenuV2.ts';
import { guestPortalMessages } from '../../src/i18n/messages/modules/guestPortal.ts';

// menu-model.ts reads cart-lines.ts and the combo helpers, whose neighbours are imported without an extension: the alias hook resolves those.
registerAtAlias();
const { canQuickAdd, cardTag, dietKinds, isPriorityPlate, offerWords, PRIORITY_PLATES, quickAddChoices, rankOffers, scopeNames, sectionStarts, showsDietTabs, showsLibraryNote, showsPopular } = await import('../../src/components/guest/v2/menu-model.ts');
const { addLine } = await import('../../src/lib/ordering/cart-lines.ts');
const { DEFAULT_MENU_VERSION, MENU_VERSION_KEY, parseMenuVersion, resolveMenuVersion } = await import('../../src/components/guest/v2/menu-version.ts');

const choice = (id, delta = 0, over = {}) => ({ id, name: { en: id }, delta, available: true, ...over });
const group = (id, kind, min, max, choices) => ({ id, name: { en: id }, kind, min, max, choices });
const dish = (id, over = {}) => ({ id, categoryId: 'c1', name: { en: id }, description: {}, price: 100, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, badges: [], options: [], ...over });

const SIZE = group('size', 'single', 1, 1, [choice('half'), choice('full', 100)]);
const EXTRAS = group('extras', 'multi', 0, 2, [choice('butter', 20, { isDefault: true }), choice('cheese', 30)]);
const COMBO = [group('burger', 'single', 1, 1, [choice('aloo', 0, { itemId: 'd-burger' })])];

// ── The round "+" ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a dish with no required choice is added at once; a size, a thali group or a combo opens the sheet', () => {
  assert.equal(canQuickAdd(dish('naan')), true);
  assert.equal(canQuickAdd(dish('naan', { options: [EXTRAS] })), true, 'optional extras alone do not block a quick add');
  assert.equal(canQuickAdd(dish('biryani', { options: [SIZE] })), false, 'a required size');
  assert.equal(canQuickAdd(dish('biryani', { options: [SIZE, EXTRAS] })), false);
  assert.equal(canQuickAdd(dish('combo', { options: COMBO })), false, 'a combo');
  assert.equal(canQuickAdd(dish('combo', { options: [EXTRAS, ...COMBO] })), false);
});

test('a sold-out dish, or one whose required part is sold out, is not added at all', () => {
  assert.equal(canQuickAdd(dish('naan', { isAvailable: false })), false);
  assert.equal(canQuickAdd(dish('thali', { options: [group('sabzi', 'single', 1, 1, [choice('a', 0, { available: false })])] })), false);
  assert.equal(canQuickAdd({ isAvailable: true }), true, 'a stub with no options at all counts as none');
});

test('every dish that can be added at once resolves into the cart with its quick-add choices, so the cart never refuses the "+"', () => {
  const dishes = [dish('plain'), dish('extras', { options: [EXTRAS] }), dish('extras-none', { options: [group('x', 'multi', 0, 2, [choice('a', 5), choice('b', 5)])] })];
  for (const d of dishes) {
    assert.equal(canQuickAdd(d), true);
    const lines = addLine([], d, quickAddChoices(d));
    assert.ok(lines, `${d.id} resolves`);
    assert.equal(lines.length, 1);
  }
});

test('a quick add carries the dish\'s own defaults, the same ones its sheet starts with', () => {
  assert.deepEqual(quickAddChoices(dish('plain')), []);
  assert.deepEqual(quickAddChoices(dish('extras', { options: [EXTRAS] })), ['butter']);
  assert.deepEqual(quickAddChoices({}), [], 'a stub with no options');
  const lines = addLine([], dish('extras', { options: [EXTRAS] }), quickAddChoices(dish('extras', { options: [EXTRAS] })));
  assert.equal(lines[0].price, 120, 'the default extra is on the line');
  assert.equal(lines[0].itemId, 'extras:butter');
});

// ── Layout decisions ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('the first four plates of the page load at once, whichever section they are in', () => {
  assert.equal(PRIORITY_PLATES, 4);
  assert.deepEqual(sectionStarts([3, 2, 5]), [0, 3, 5]);
  assert.deepEqual(sectionStarts([0, 5, 2]), [0, 0, 5], 'an empty first section (no Popular) starts the next at 0');
  assert.deepEqual(sectionStarts([]), []);
  const priority = [3, 2, 5].flatMap((n, section) => Array.from({ length: n }, (_, i) => isPriorityPlate(sectionStarts([3, 2, 5])[section] + i)));
  assert.deepEqual(priority, [true, true, true, true, false, false, false, false, false, false], 'ten cards: the first four');
});

test('Popular shows first only for two or more popular dishes and no search or filter', () => {
  assert.equal(showsPopular(2, false), true);
  assert.equal(showsPopular(1, false), false);
  assert.equal(showsPopular(0, false), false);
  assert.equal(showsPopular(5, true), false);
});

test('diet tabs: only the kinds the menu has, in the order Veg, Non-veg, Egg; fewer than two kinds draws no tabs', () => {
  const menu = (...kinds) => [{ items: kinds.map((dietary) => dish('x', { dietary })) }];
  assert.deepEqual(dietKinds(menu('egg', 'veg', 'non_veg', 'veg')), ['veg', 'non_veg', 'egg']);
  assert.deepEqual(dietKinds(menu('egg', 'veg')), ['veg', 'egg']);
  assert.deepEqual(dietKinds(menu('veg', null)), ['veg'], 'a dish with no mark is not a kind');
  assert.deepEqual(dietKinds([]), []);
  assert.equal(showsDietTabs(dietKinds(menu('veg', 'veg'))), false);
  assert.equal(showsDietTabs(dietKinds(menu('veg', 'non_veg'))), true);
});

test('the foot note appears for a shown dish with a library picture, in either of its two forms, and for no other picture', () => {
  const menu = (...imageUrls) => [{ items: imageUrls.map((imageUrl) => ({ imageUrl })) }];
  assert.equal(showsLibraryNote(menu('/food-library/masala_dosa.webp')), true, 'the demo restaurant keeps the in-app path');
  assert.equal(showsLibraryNote(menu('https://x.supabase.co/storage/v1/object/public/media/r1/library/masala_dosa.webp')), true, 'a live restaurant keeps its own copy');
  assert.equal(showsLibraryNote(menu('https://x.supabase.co/storage/v1/object/public/media/r1/dishes/d1.webp', null)), false, "the restaurant's own photo, and no photo");
  assert.equal(showsLibraryNote([]), false);
});

// ── The tag on a card ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a card shows one tag: Popular first while the dish can be ordered, then its tags by priority', () => {
  assert.deepEqual(cardTag(dish('a', { isPopular: true, badges: ['best_seller'] })), { badge: 'popular', key: 'menu.popular' });
  assert.deepEqual(cardTag(dish('a', { badges: ['new', 'chef_special'] })), { badge: 'chef_special', key: 'menu.badges.chefSpecial' }, 'chef special outranks new');
  assert.deepEqual(cardTag(dish('a', { badges: ['thali'] })), { badge: 'thali', key: 'menu.badges.thali' });
  assert.equal(cardTag(dish('a')), null);
  assert.deepEqual(cardTag(dish('a', { isPopular: true, isAvailable: false, badges: ['must_try'] })), { badge: 'must_try', key: 'menu.badges.mustTry' }, 'a sold-out dish is not "Popular"');
});

// ── The offer line ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

const offer = (code, over = {}) => ({ code, title: { en: `Title ${code}` }, description: {}, percentOff: 10, minSubtotal: 0, maxDiscount: null, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, createdAt: '2026-12-01T00:00:00Z', ...over });
const buyGet = (code, buy, get, percentOff, scope, over = {}) => offer(code, { kind: 'buy_get', buyQty: buy, getQty: get, percentOff, scope, autoApply: true, ...over });

test('the offer that leads is one that applies by itself, then the larger share off, the lower minimum, the older, the smaller code', () => {
  const typedBig = offer('BIG', { percentOff: 50 });
  const autoSmall = buyGet('AUTO10', 1, 1, 10, { type: 'all' });
  const autoBig = buyGet('AUTO100', 1, 1, 100, { type: 'all' });
  assert.deepEqual(rankOffers([typedBig, autoSmall, autoBig]).map((o) => o.code), ['AUTO100', 'AUTO10', 'BIG']);

  const cheap = buyGet('CHEAP', 1, 1, 50, { type: 'all' }, { minSubtotal: 100 });
  const dear = buyGet('DEAR', 1, 1, 50, { type: 'all' }, { minSubtotal: 300 });
  assert.deepEqual(rankOffers([dear, cheap]).map((o) => o.code), ['CHEAP', 'DEAR'], 'the lower minimum order first');

  const older = buyGet('B-OLD', 1, 1, 50, { type: 'all' }, { createdAt: '2026-11-01T00:00:00Z' });
  const newer = buyGet('A-NEW', 1, 1, 50, { type: 'all' }, { createdAt: '2026-12-05T00:00:00Z' });
  assert.deepEqual(rankOffers([newer, older]).map((o) => o.code), ['B-OLD', 'A-NEW'], 'the older offer before the smaller code');
  const a = buyGet('A', 1, 1, 50, { type: 'all' });
  const b = buyGet('B', 1, 1, 50, { type: 'all' });
  assert.deepEqual(rankOffers([b, a]).map((o) => o.code), ['A', 'B']);

  const input = [typedBig, autoSmall];
  rankOffers(input);
  assert.deepEqual(input.map((o) => o.code), ['BIG', 'AUTO10'], 'the list that went in is untouched');
});

/** A `t` for the guest messages in one language (the real words, not a stub); a missing key throws so a test cannot pass on a typo. */
function sayIn(lang) {
  const modules = { guestMenuV2: guestMenuV2Messages[lang], guestPortal: guestPortalMessages[lang] };
  return (key, vars = {}) => {
    const [name, ...path] = key.split('.');
    let node = modules[name];
    for (const part of path) node = node?.[part];
    if (typeof node !== 'string') throw new Error(`no message ${key} in ${lang}`);
    return node.replace(/\{(\w+)\}/g, (_, v) => (v in vars ? String(vars[v]) : `{${v}}`));
  };
}
const rupees = (n) => `₹${n}`;
const ctxFor = (lang) => ({ t: sayIn(lang), locale: lang, number: String, currency: rupees });

const MENU = [
  { id: 'c1', name: { en: 'Starters', hi: 'स्टार्टर', gu: 'સ્ટાર્ટર' }, sortOrder: 1, items: [dish('d1', { name: { en: 'Hara bhara kebab', hi: 'हरा भरा कबाब', gu: 'હરા ભરા કબાબ' } }), dish('d2', { name: { en: 'Paneer tikka' } }), dish('d3', { name: { en: 'Corn chaat' } }), dish('d4', { name: { en: 'Samosa' } }), dish('d5', { name: { en: 'Spring roll' } })] },
];

test('the offer line says the best offer as one sentence, in English, Hindi and Gujarati', () => {
  const kebab = buyGet('KEBAB', 1, 1, 100, { type: 'items', itemIds: ['d1'] });
  assert.equal(offerWords(kebab, MENU, ctxFor('en')).line, 'Buy 1 Get 1 free on Hara bhara kebab');
  assert.equal(offerWords(kebab, MENU, ctxFor('hi')).line, 'हरा भरा कबाब पर 1 खरीदें, 1 मुफ़्त पाएँ');
  assert.equal(offerWords(kebab, MENU, ctxFor('gu')).line, `હરા ભરા કબાબ પર ${sayIn('gu')('guestPortal.chipBuyGetFree', { buy: 1, get: 1 })}`);
  assert.ok(!/[{}]/.test(offerWords(kebab, MENU, ctxFor('gu')).line), 'no placeholder is left over');

  const category = buyGet('STARTERS', 2, 1, 100, { type: 'category', categoryId: 'c1' });
  assert.equal(offerWords(category, MENU, ctxFor('en')).line, 'Buy 2 Get 1 free on Starters');
  assert.equal(offerWords(buyGet('ANY', 1, 1, 50, { type: 'all' }), MENU, ctxFor('en')).line, 'Buy 1 get 1 at 50% off on any dish');
  assert.equal(offerWords(buyGet('ANY', 1, 1, 50, { type: 'all' }), MENU, ctxFor('hi')).line, 'किसी भी व्यंजन पर 1 खरीदें, 1 पर 50% छूट पाएँ');
});

test('a percent offer says its claim alone; one whose dishes are gone from the menu says only the claim', () => {
  assert.equal(offerWords(offer('P10'), MENU, ctxFor('en')).line, '10% off');
  assert.equal(offerWords(offer('P10', { minSubtotal: 300 }), MENU, ctxFor('en')).line, '10% off on ₹300 or more');
  assert.equal(offerWords(buyGet('GONE', 1, 1, 100, { type: 'items', itemIds: ['nope'] }), MENU, ctxFor('en')).line, 'Buy 1 Get 1 free');
  assert.equal(offerWords(offer('NOCLAIM', { percentOff: 0, title: { en: "Chef's surprise" } }), MENU, ctxFor('en')).line, "Chef's surprise", "the owner's title when the fields make no claim");
});

test('the sheet lists what an offer counts and its conditions, and a code only where the guest must type one', () => {
  const typed = offerWords(offer('BIG10', { percentOff: 10, minSubtotal: 500, maxDiscount: 150 }), MENU, ctxFor('en'));
  assert.equal(typed.headline, '10% off on ₹500 or more');
  assert.equal(typed.details, 'Up to ₹150 off');
  assert.equal(typed.typedCode, 'BIG10');
  assert.equal(typed.auto, false);

  const auto = offerWords(buyGet('THREE', 2, 1, 100, { type: 'all' }, { minSubtotal: 300 }), MENU, ctxFor('en'));
  assert.equal(auto.details, 'On any dish · On orders of ₹300 or more');
  assert.equal(auto.typedCode, null, 'an offer that applies by itself never shows its code');
  assert.equal(auto.auto, true);
  assert.equal(auto.title, 'Title THREE');
});

test('a scope names up to three dishes and counts the rest', () => {
  const many = buyGet('MANY', 1, 1, 100, { type: 'items', itemIds: ['d1', 'd2', 'd3', 'd4', 'd5'] });
  assert.equal(offerWords(many, MENU, ctxFor('en')).line, 'Buy 1 Get 1 free on Hara bhara kebab, Paneer tikka, Corn chaat +2');
  assert.equal(scopeNames(null, 'en', String), null);
  assert.equal(scopeNames({ kind: 'whole' }, 'en', String), null);
  assert.equal(scopeNames({ kind: 'category', name: { en: 'Starters', hi: 'स्टार्टर' } }, 'hi', String), 'स्टार्टर');
});

// ── Which menu a guest gets ──────────────────────────────────────────────────────────────────────────────────────────────────────

test('the address chooses the menu first, then what is remembered, then the current menu', () => {
  assert.equal(MENU_VERSION_KEY, 'rm:menu-version');
  assert.equal(DEFAULT_MENU_VERSION, 'v1');
  assert.equal(resolveMenuVersion(null, null), 'v1');
  assert.equal(resolveMenuVersion(undefined, undefined), 'v1');
  assert.equal(resolveMenuVersion('v2', null), 'v2');
  assert.equal(resolveMenuVersion(null, 'v2'), 'v2');
  assert.equal(resolveMenuVersion('v1', 'v2'), 'v1', '?menu=v1 turns the new menu off');
  assert.equal(resolveMenuVersion('v2', 'v1'), 'v2');
  assert.equal(resolveMenuVersion('v3', 'v2'), 'v2', 'a value that is neither is ignored');
  assert.equal(resolveMenuVersion('', 'junk'), 'v1');
  assert.equal(parseMenuVersion('v2'), 'v2');
  assert.equal(parseMenuVersion('V2'), null);
  assert.equal(parseMenuVersion(2), null);
});

// ── The words ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('every message of the page has Hindi and Gujarati text with the same placeholders as the English', () => {
  const holes = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join();
  for (const [key, english] of Object.entries(guestMenuV2Messages.en)) {
    for (const lang of ['hi', 'gu']) {
      const text = guestMenuV2Messages[lang][key];
      assert.equal(typeof text, 'string', `${lang}.${key} exists`);
      assert.ok(text.trim().length > 0, `${lang}.${key} is not empty`);
      assert.equal(holes(text), holes(english), `${lang}.${key} keeps the placeholders of the English`);
    }
  }
  assert.deepEqual(Object.keys(guestMenuV2Messages.hi).sort(), Object.keys(guestMenuV2Messages.en).sort());
  assert.deepEqual(Object.keys(guestMenuV2Messages.gu).sort(), Object.keys(guestMenuV2Messages.en).sort());
});
