// The demo's offer service for the owner (src/lib/services/mock/admin-catalog.ts, `offers`), run against the REAL mock modules over a fake browser storage:
// a buy X get Y offer stays a buy X get Y offer when the owner edits it, the moment an offer was made is set once and never changed, the list carries the same
// fields as the live adapter's, a bad rule is refused with the codes the editor explains, and an offer made here is one the guest's cart really applies.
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
const { readDb } = await import('../../src/lib/services/mock/db.ts');
const { DEMO_RESTAURANT, DEMO_SHOWCASE_OFFER } = await import('../../src/lib/services/mock/demo-data.ts');
const { adminCatalog, asAdminOffer } = await import('../../src/lib/services/mock/admin-catalog.ts');
const { guestOffers, priceWithOffers, UNDATED } = await import('../../src/lib/services/mock/offers.ts');
const { saveErrorKey } = await import('../../src/components/admin/catalog/catalog-utils.ts');
const { draftOf, offerFromDraft } = await import('../../src/components/admin/catalog/offer-form.ts');

beforeEach(() => store.clear());

const offers = adminCatalog.offers;
const list = () => offers.list(DEMO_RESTAURANT);
const save = (offer, previous) => offers.save(DEMO_RESTAURANT, offer, previous);
const find = (all, code) => all.find((o) => o.code === code);
const text = (en) => ({ en, hi: `${en} (hi)`, gu: `${en} (gu)` });
const menuDish = (id) => readDb().menu.flatMap((c) => c.items).find((d) => d.id === id);
const line = (id, quantity = 1) => {
  const dish = menuDish(id);
  return { itemId: dish.id, menuItemId: dish.id, categoryId: dish.categoryId, price: dish.price, quantity };
};
const refusal = async (offer, previous) => {
  const before = JSON.stringify(readDb().offers);
  await assert.rejects(save(offer, previous), (error) => {
    refusal.code = error.message;
    return true;
  });
  assert.equal(JSON.stringify(readDb().offers), before, 'a refused save changes nothing');
  return refusal.code;
};

test('the list has the same fields as the live adapter: kind, counts, scope, automatic, created, on every offer', async () => {
  const all = await list();
  assert.deepEqual(all.map((o) => o.code), ['WELCOME10', 'KEBAB1GET1']);
  for (const offer of all) {
    for (const field of ['kind', 'buyQty', 'getQty', 'scope', 'autoApply', 'createdAt']) assert.ok(field in offer, `${offer.code}.${field}`);
  }
  const welcome = find(all, 'WELCOME10');
  assert.deepEqual([welcome.kind, welcome.buyQty, welcome.getQty, welcome.scope, welcome.autoApply], ['percent', null, null, { type: 'all' }, false]);
  const kebab = find(all, 'KEBAB1GET1');
  assert.deepEqual([kebab.kind, kebab.buyQty, kebab.getQty, kebab.scope, kebab.autoApply], ['buy_get', 1, 1, { type: 'items', itemIds: ['hara-bhara-kebab'] }, true]);
  // The admin sees the owner-only fields too.
  assert.equal(kebab.isActive, true);
  assert.equal(kebab.redeemedCount ?? 0, 0);
  // A stored offer from before the fields existed reads like a percent offer for the whole menu, made before every other.
  assert.deepEqual(asAdminOffer({ code: 'OLDONE12', title: text('Old'), description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null }), {
    code: 'OLDONE12', title: text('Old'), description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, createdAt: UNDATED,
    isActive: true, startsAt: null, endsAt: null, maxRedemptions: null, redeemedCount: 0,
  });
});

test('editing the showcase offer in the editor keeps it a buy 1 get 1 free offer on its dish, automatic, with its creation time', async () => {
  const before = find(await list(), 'KEBAB1GET1');
  // Exactly what the editor sends: the form turned into an offer.
  const menu = readDb().menu;
  const draft = { ...draftOf(before), titles: { en: 'Kebab, buy 1 get 1', hi: '', gu: '' } };
  const after = find(await save(offerFromDraft(draft, menu), 'KEBAB1GET1'), 'KEBAB1GET1');
  assert.equal(after.kind, 'buy_get');
  assert.deepEqual([after.buyQty, after.getQty, after.percentOff], [1, 1, 100]);
  assert.deepEqual(after.scope, { type: 'items', itemIds: ['hara-bhara-kebab'] });
  assert.equal(after.autoApply, true);
  assert.equal(after.createdAt, DEMO_SHOWCASE_OFFER.createdAt, 'an edit never changes when the offer was made');
  assert.equal(after.title.en, 'Kebab, buy 1 get 1');
  // The guest still gets the second kebab free.
  const live = readDb().offers;
  const pricing = priceWithOffers(live, [line('hara-bhara-kebab', 2)], 500, null);
  assert.equal(pricing.ok, true);
  assert.equal(pricing.winner.code, 'KEBAB1GET1');
  assert.equal(pricing.pricing.discount, menuDish('hara-bhara-kebab').price);
});

test('a caller that knows nothing of kinds (only the percent fields) does not turn a buy X get Y offer into a percent offer', async () => {
  const before = find(await list(), 'KEBAB1GET1');
  const old = { code: 'KEBAB1GET1', title: before.title, description: before.description, percentOff: before.percentOff, minSubtotal: before.minSubtotal, maxDiscount: before.maxDiscount };
  const after = find(await save(old, 'KEBAB1GET1'), 'KEBAB1GET1');
  for (const field of ['kind', 'buyQty', 'getQty', 'scope', 'autoApply', 'createdAt']) assert.deepEqual(after[field], before[field], field);
  // The switch on the offers page saves with the whole offer and one field changed.
  const paused = find(await save({ ...before, isActive: false }, 'KEBAB1GET1'), 'KEBAB1GET1');
  assert.equal(paused.isActive, false);
  assert.deepEqual([paused.kind, paused.autoApply, paused.scope], ['buy_get', true, before.scope]);
});

test('an automatic buy 1 get 1 offer made on a category is saved with its time, applies in the cart, and keeps its time when its code is changed', async () => {
  const started = Date.now();
  const draft = { ...draftOf(null), code: 'BREAD2FOR1', kind: 'buy_get', buy: '1', get: '1', freeMode: 'free', scope: 'category', categoryId: 'cat-breads', auto: true, titles: { en: 'Breads: buy 1 get 1', hi: '', gu: '' } };
  const created = find(await save(offerFromDraft(draft, readDb().menu)), 'BREAD2FOR1');
  assert.deepEqual([created.kind, created.buyQty, created.getQty, created.percentOff, created.autoApply], ['buy_get', 1, 1, 100, true]);
  assert.deepEqual(created.scope, { type: 'category', categoryId: 'cat-breads' });
  const madeAt = Date.parse(created.createdAt);
  assert.ok(madeAt >= started - 1000 && madeAt <= Date.now() + 1000, 'made now');
  assert.equal(created.redeemedCount, 0);

  // The guest's cart applies it with no code: two breads, the cheaper one free.
  const winner = priceWithOffers(readDb().offers, [line('butter-naan', 2)], 500, null);
  assert.equal(winner.ok, true);
  assert.equal(winner.winner.code, 'BREAD2FOR1');
  assert.equal(winner.pricing.discount, menuDish('butter-naan').price);
  assert.equal(guestOffers(readDb().offers).some((o) => o.code === 'BREAD2FOR1' && o.autoApply), true);

  // Rename its code: the offer is the same offer, made at the same moment.
  const renamed = find(await save({ ...created, code: 'BREADBOGO' }, 'BREAD2FOR1'), 'BREADBOGO');
  assert.equal(renamed.createdAt, created.createdAt);
  assert.equal(renamed.kind, 'buy_get');
  assert.equal((await list()).some((o) => o.code === 'BREAD2FOR1'), false);
});

test('switching an offer between the kinds in the editor stores the rule of the new kind only', async () => {
  const menu = readDb().menu;
  const toPercent = { ...draftOf(find(await list(), 'KEBAB1GET1')), kind: 'percent', percent: '15' };
  const percent = find(await save(offerFromDraft(toPercent, menu), 'KEBAB1GET1'), 'KEBAB1GET1');
  assert.deepEqual([percent.kind, percent.percentOff, percent.buyQty, percent.getQty, percent.scope], ['percent', 15, null, null, { type: 'all' }]);
  assert.equal(percent.createdAt, DEMO_SHOWCASE_OFFER.createdAt);

  const toBuyGet = { ...draftOf(percent), kind: 'buy_get', buy: '2', get: '1', freeMode: 'half', scope: 'items', itemIds: ['paneer-tikka', 'hara-bhara-kebab'] };
  const buyGet = find(await save(offerFromDraft(toBuyGet, menu), 'KEBAB1GET1'), 'KEBAB1GET1');
  assert.deepEqual([buyGet.kind, buyGet.buyQty, buyGet.getQty, buyGet.percentOff], ['buy_get', 2, 1, 50]);
  assert.deepEqual(buyGet.scope, { type: 'items', itemIds: ['paneer-tikka', 'hara-bhara-kebab'] });
});

test('a bad rule is refused with a code the editor explains, and nothing is saved', async () => {
  const base = { code: 'BADRULE1', title: text('Bad'), description: {}, percentOff: 100, minSubtotal: 0, maxDiscount: null };
  const cases = [
    [{ ...base, kind: 'bogo' }, 'offer-kind-invalid', 'adminCatalog.offers.errKind'],
    [{ ...base, kind: 'buy_get', buyQty: 0, getQty: 1 }, 'offer-buy-get-invalid', 'adminCatalog.offers.errBuyGet'],
    [{ ...base, kind: 'buy_get', buyQty: 1, getQty: 21 }, 'offer-buy-get-invalid', 'adminCatalog.offers.errBuyGet'],
    [{ ...base, kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'category', categoryId: '' } }, 'offer-scope-invalid', 'adminCatalog.offers.errScope'],
    [{ ...base, kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'items', itemIds: [] } }, 'offer-scope-invalid', 'adminCatalog.offers.errScope'],
    [{ ...base, kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'items', itemIds: Array.from({ length: 51 }, (_, i) => `d${i}`) } }, 'offer-scope-invalid', 'adminCatalog.offers.errScope'],
  ];
  for (const [offer, code, key] of cases) {
    assert.equal(await refusal(offer), code);
    assert.equal(saveErrorKey(new Error(code)), key);
  }
  // The live database names the check that failed; the same explanations.
  assert.equal(saveErrorKey(new Error('new row for relation "offers" violates check constraint "offers_kind"')), 'adminCatalog.offers.errKind');
  assert.equal(saveErrorKey(new Error('new row for relation "offers" violates check constraint "offers_buy_get_qty"')), 'adminCatalog.offers.errBuyGet');
  assert.equal(saveErrorKey(new Error('new row for relation "offers" violates check constraint "offers_scope"')), 'adminCatalog.offers.errScope');
});

test('what the owner saves is what is stored: the redemption count is the system\'s, and deleting returns the full list', async () => {
  const created = find(await save({ code: 'COUNTED1', title: text('Counted'), description: {}, percentOff: 5, minSubtotal: 0, maxDiscount: null, redeemedCount: 99 }), 'COUNTED1');
  assert.equal(created.redeemedCount, 0, 'a count typed into the form is ignored');
  const rest = await offers.delete(DEMO_RESTAURANT, 'counted1');
  assert.deepEqual(rest.map((o) => o.code), ['WELCOME10', 'KEBAB1GET1']);
  for (const offer of rest) assert.ok('kind' in offer && 'createdAt' in offer);
});
