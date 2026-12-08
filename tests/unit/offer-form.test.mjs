// src/components/admin/catalog/offer-form.ts: the offer editor's form as data (the draft an owner types, what is wrong with it, the offer it becomes) and the
// sentences that say what an offer does, with the REAL English, Hindi and Gujarati messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';
import { keysOf, messageOf, placeholdersOf, sayIn } from './helpers/admin-messages.mjs';

registerAtAlias();
const form = await import('../../src/components/admin/catalog/offer-form.ts');
const { draftOf, offerFromDraft, problemsOf, freeShare, offerHeadline, offerSummary, offerRuleSentence, offerScopeInfo, liveItemIds, hasGoneDishes, categoryIsGone } = form;

const text = (en) => ({ en, hi: `${en} (hi)`, gu: `${en} (gu)` });
const dish = (id, categoryId, name) => ({ id, categoryId, name: text(name), description: {}, price: 100, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false });
const MENU = [
  { id: 'cat-starters', name: text('Starters'), sortOrder: 1, items: [dish('hara-bhara-kebab', 'cat-starters', 'Hara bhara kebab'), dish('paneer-tikka', 'cat-starters', 'Paneer tikka')] },
  { id: 'cat-breads', name: text('Breads'), sortOrder: 2, items: [dish('butter-naan', 'cat-breads', 'Butter naan')] },
];
const rupees = (n) => `₹${n}`;
const en = sayIn('en');

const welcome = { code: 'WELCOME10', title: text('10% off'), description: text('x'), percentOff: 10, minSubtotal: 300, maxDiscount: 100, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, isActive: true, startsAt: null, endsAt: null, maxRedemptions: null };
const kebab = { code: 'KEBAB1GET1', title: text('Buy 1 get 1 free on Hara bhara kebab'), description: {}, percentOff: 100, minSubtotal: 0, maxDiscount: null, kind: 'buy_get', buyQty: 1, getQty: 1, scope: { type: 'items', itemIds: ['hara-bhara-kebab'] }, autoApply: true, isActive: true, startsAt: null, endsAt: null, maxRedemptions: null };

// ── The draft and the offer it becomes ──────────────────────────────────────────────────────────────────────────────────────────

test('a new offer starts as an empty percent offer that is typed with a code', () => {
  const draft = draftOf(null);
  assert.equal(draft.kind, 'percent');
  assert.equal(draft.auto, false);
  assert.equal(draft.minimum, '0');
  assert.equal(draft.buy, '1');
  assert.equal(draft.get, '1');
  assert.equal(draft.freeMode, 'free');
  assert.equal(draft.scope, 'all');
});

test('an offer goes through the form and comes back the same, whatever its kind', () => {
  const half = { ...kebab, code: 'HALFBREAD', percentOff: 50, buyQty: 2, getQty: 1, scope: { type: 'category', categoryId: 'cat-breads' }, autoApply: false, maxDiscount: 80, minSubtotal: 250 };
  const odd = { ...kebab, code: 'THIRTYOFF', percentOff: 30, buyQty: 1, getQty: 2, scope: { type: 'all' } };
  for (const offer of [welcome, kebab, half, odd]) {
    const back = offerFromDraft(draftOf(offer), MENU);
    for (const field of ['code', 'percentOff', 'minSubtotal', 'maxDiscount', 'kind', 'buyQty', 'getQty', 'scope', 'autoApply', 'isActive', 'startsAt', 'endsAt', 'maxRedemptions']) {
      assert.deepEqual(back[field], offer[field], `${offer.code}.${field}`);
    }
  }
  assert.equal(draftOf(kebab).freeMode, 'free');
  assert.equal(draftOf({ ...kebab, percentOff: 50 }).freeMode, 'half');
  assert.equal(draftOf({ ...kebab, percentOff: 30 }).freeMode, 'other');
  assert.equal(draftOf({ ...kebab, percentOff: 30 }).freePercent, '30');
});

test('"what the dishes they get cost": free is 100, half price is 50, other is the percent typed', () => {
  assert.equal(freeShare({ freeMode: 'free', freePercent: '' }), 100);
  assert.equal(freeShare({ freeMode: 'half', freePercent: '' }), 50);
  assert.equal(freeShare({ freeMode: 'other', freePercent: '30' }), 30);
  for (const bad of ['', '0', '101', '12.5', 'x', '-5']) assert.equal(freeShare({ freeMode: 'other', freePercent: bad }), null, bad);
  // 50 and 100 typed as "other" are still valid percents.
  assert.equal(freeShare({ freeMode: 'other', freePercent: '100' }), 100);
});

test('a percent offer counts the whole menu and has no counts; a buy X get Y offer keeps only the dishes the menu still has', () => {
  const typedBuyGet = { ...draftOf(kebab), kind: 'percent', percent: '15' };
  const asPercent = offerFromDraft(typedBuyGet, MENU);
  assert.deepEqual([asPercent.kind, asPercent.percentOff, asPercent.buyQty, asPercent.getQty, asPercent.scope], ['percent', 15, null, null, { type: 'all' }]);

  const withGone = { ...draftOf(kebab), itemIds: ['hara-bhara-kebab', 'deleted-dish', 'paneer-tikka'] };
  assert.deepEqual(liveItemIds(withGone, MENU), ['hara-bhara-kebab', 'paneer-tikka']);
  assert.equal(hasGoneDishes(withGone, MENU), true);
  assert.equal(hasGoneDishes(draftOf(kebab), MENU), false);
  assert.deepEqual(offerFromDraft(withGone, MENU).scope, { type: 'items', itemIds: ['hara-bhara-kebab', 'paneer-tikka'] });
  // While the menu is not loaded nothing is dropped: an offer that counts dishes keeps them.
  assert.deepEqual(offerFromDraft(withGone, null).scope, { type: 'items', itemIds: ['hara-bhara-kebab', 'deleted-dish', 'paneer-tikka'] });
  assert.equal(categoryIsGone('cat-breads', MENU), false);
  assert.equal(categoryIsGone('cat-gone', MENU), true);
  assert.equal(categoryIsGone('cat-gone', null), false);
});

// ── What is wrong ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

const buyGetDraft = (over = {}) => ({ ...draftOf(null), code: 'BOGO', kind: 'buy_get', titles: { en: 'Buy 1 get 1', hi: '', gu: '' }, ...over });

test('a valid draft of each kind has no problems; the kind decides which fields are checked', () => {
  assert.deepEqual(problemsOf({ ...draftOf(null), code: 'TEST15', percent: '15', titles: { en: 'x', hi: '', gu: '' } }, [], false, MENU), {});
  assert.deepEqual(problemsOf(buyGetDraft(), [], false, MENU), {});
  // A buy X get Y offer does not need a percent, and a percent offer does not need counts.
  assert.equal(problemsOf(buyGetDraft({ percent: '' }), [], false, MENU).percent, undefined);
  assert.equal(problemsOf({ ...draftOf(null), code: 'TEST15', percent: '', buy: '0', titles: { en: 'x', hi: '', gu: '' } }, [], false, MENU).buy, undefined);
  assert.equal(problemsOf({ ...draftOf(null), code: 'TEST15', percent: '', titles: { en: 'x', hi: '', gu: '' } }, [], false, MENU).percent, 'adminCatalog.offers.percentInvalid');
});

test('buy and get are whole numbers from 1 to 20', () => {
  for (const bad of ['', '0', '21', '1.5', 'a', '-1', '100']) {
    assert.equal(problemsOf(buyGetDraft({ buy: bad }), [], false, MENU).buy, 'adminCatalog.offers.buyInvalid', `buy ${bad}`);
    assert.equal(problemsOf(buyGetDraft({ get: bad }), [], false, MENU).get, 'adminCatalog.offers.getInvalid', `get ${bad}`);
  }
  for (const good of ['1', '2', '20', '07']) {
    assert.equal(problemsOf(buyGetDraft({ buy: good, get: good }), [], false, MENU).buy, undefined, good);
  }
});

test('"other discount" needs a percent from 1 to 100; free and half price need nothing', () => {
  assert.equal(problemsOf(buyGetDraft({ freeMode: 'other', freePercent: '' }), [], false, MENU).freePercent, 'adminCatalog.offers.freePercentInvalid');
  assert.equal(problemsOf(buyGetDraft({ freeMode: 'other', freePercent: '101' }), [], false, MENU).freePercent, 'adminCatalog.offers.freePercentInvalid');
  assert.equal(problemsOf(buyGetDraft({ freeMode: 'other', freePercent: '25' }), [], false, MENU).freePercent, undefined);
  assert.equal(problemsOf(buyGetDraft({ freeMode: 'half', freePercent: 'junk' }), [], false, MENU).freePercent, undefined);
});

test('the scope: a category must be chosen and must exist; dishes must be 1 to 50 that exist', () => {
  assert.equal(problemsOf(buyGetDraft({ scope: 'category' }), [], false, MENU).category, 'adminCatalog.offers.categoryRequired');
  assert.equal(problemsOf(buyGetDraft({ scope: 'category', categoryId: 'cat-gone' }), [], false, MENU).category, 'adminCatalog.offers.categoryGone');
  assert.equal(problemsOf(buyGetDraft({ scope: 'category', categoryId: 'cat-breads' }), [], false, MENU).category, undefined);
  assert.equal(problemsOf(buyGetDraft({ scope: 'category', categoryId: 'cat-gone' }), [], false, null).category, undefined, 'menu not loaded: cannot say it is gone');

  assert.equal(problemsOf(buyGetDraft({ scope: 'items' }), [], false, MENU).items, 'adminCatalog.offers.itemsRequired');
  assert.equal(problemsOf(buyGetDraft({ scope: 'items', itemIds: ['deleted-dish'] }), [], false, MENU).items, 'adminCatalog.offers.itemsRequired', 'only dishes that are gone: nothing to count');
  assert.equal(problemsOf(buyGetDraft({ scope: 'items', itemIds: ['paneer-tikka'] }), [], false, MENU).items, undefined);
  const big = Array.from({ length: 51 }, (_, i) => `dish-${i}`);
  const bigMenu = [{ id: 'c', name: text('All'), sortOrder: 1, items: big.map((id) => dish(id, 'c', id)) }];
  assert.equal(problemsOf(buyGetDraft({ scope: 'items', itemIds: big }), [], false, bigMenu).items, 'adminCatalog.offers.itemsTooMany');
  assert.equal(problemsOf(buyGetDraft({ scope: 'items', itemIds: big.slice(0, 50) }), [], false, bigMenu).items, undefined);
  // The scope only matters for buy X get Y.
  assert.equal(problemsOf({ ...draftOf(null), code: 'TEST15', percent: '5', scope: 'items', itemIds: [], titles: { en: 'x', hi: '', gu: '' } }, [], false, MENU).items, undefined);
});

test('the fields both kinds share keep their checks: code, minimum, cap, limit, dates, title', () => {
  const problems = problemsOf(buyGetDraft({ code: 'ab-c', minimum: '-5', maximum: '0', limit: '0', titles: { en: '', hi: '', gu: '' } }), ['TAKEN123'], false, MENU);
  assert.deepEqual(Object.keys(problems).sort(), ['code', 'limit', 'maximum', 'minimum', 'title']);
  assert.equal(problemsOf(buyGetDraft({ code: 'taken123' }), ['TAKEN123'], false, MENU).code, 'adminCatalog.offers.codeTaken');
  assert.equal(problemsOf(buyGetDraft({ startsAt: '2026-12-10T10:00', endsAt: '2026-12-09T10:00' }), [], false, MENU).endsAt, 'adminCatalog.offers.endBeforeStart');
  // With automatic translation one language is enough.
  assert.equal(problemsOf(buyGetDraft({ titles: { en: '', hi: 'शीर्षक', gu: '' } }), [], true, MENU).title, undefined);
  assert.equal(problemsOf(buyGetDraft({ titles: { en: '', hi: 'शीर्षक', gu: '' } }), [], false, MENU).title, 'adminCatalog.offers.titleRequired');
});

// ── What an offer says about itself ─────────────────────────────────────────────────────────────────────────────────────────────

test('the one-line summary: percent offers as before, buy X get Y by what the dishes cost', () => {
  assert.equal(offerSummary(welcome, en, rupees), '10% off · min ₹300 · up to ₹100');
  assert.equal(offerSummary({ ...welcome, percentOff: 100, minSubtotal: 0, maxDiscount: null }, en, rupees), '100% off · no minimum · no limit');
  assert.equal(offerSummary(kebab, en, rupees), 'Buy 1 get 1 free');
  assert.equal(offerSummary({ ...kebab, buyQty: 2, getQty: 1, percentOff: 50 }, en, rupees), 'Buy 2 get 1 at half price');
  assert.equal(offerSummary({ ...kebab, percentOff: 30, getQty: 2 }, en, rupees), 'Buy 1 get 2 at 30% off');
  assert.equal(offerSummary({ ...kebab, minSubtotal: 500, maxDiscount: 200 }, en, rupees), 'Buy 1 get 1 free · min ₹500 · up to ₹200');
  // A form that says nothing yet says nothing about the discount.
  assert.equal(offerSummary({ ...welcome, percentOff: 0 }, en, rupees), 'min ₹300 · up to ₹100');
  assert.equal(offerHeadline({ ...kebab, buyQty: null }, en), null);
  assert.equal(offerHeadline({ ...kebab, percentOff: 0 }, en), null);
});

test('the headline reads right in Hindi and Gujarati too', () => {
  assert.equal(offerHeadline(kebab, sayIn('hi')), '1 खरीदें, 1 मुफ़्त पाएँ');
  assert.equal(offerHeadline({ ...kebab, percentOff: 50 }, sayIn('hi')), '1 खरीदें, 1 आधे दाम पर पाएँ');
  assert.equal(offerHeadline(kebab, sayIn('gu')), '1 ખરીદો, 1 મફત મેળવો');
  assert.equal(offerHeadline({ ...kebab, percentOff: 50 }, sayIn('gu')), '1 ખરીદો, 1 અડધા ભાવે મેળવો');
  assert.equal(offerHeadline(welcome, sayIn('hi')), '10% छूट');
});

test('the rule of a buy X get Y offer in one plain sentence', () => {
  assert.equal(offerRuleSentence(kebab, en), 'The cheapest 1 of every 2 eligible items is free; add-ons on a free item are free too.');
  assert.equal(offerRuleSentence({ ...kebab, buyQty: 2, getQty: 1 }, en), 'The cheapest 1 of every 3 eligible items is free; add-ons on a free item are free too.');
  assert.equal(offerRuleSentence({ ...kebab, buyQty: 2, getQty: 2 }, en), 'The cheapest 2 of every 4 eligible items are free; add-ons on free items are free too.');
  assert.equal(offerRuleSentence({ ...kebab, percentOff: 50 }, en), 'The cheapest 1 of every 2 eligible items is half price; add-ons on it are half price too.');
  assert.equal(offerRuleSentence({ ...kebab, percentOff: 30, getQty: 2 }, en), 'The cheapest 2 of every 3 eligible items are 30% off; add-ons on them are 30% off too.');
  assert.equal(offerRuleSentence(welcome, en), null, 'a percent offer has no rule to explain');
  assert.equal(offerRuleSentence({ ...kebab, getQty: null }, en), null);
  for (const lang of ['hi', 'gu']) {
    const sentence = offerRuleSentence({ ...kebab, buyQty: 2, getQty: 1 }, sayIn(lang));
    assert.match(sentence, /3/, `${lang} names the group size`);
    assert.doesNotMatch(sentence, /\{/, `${lang}: every placeholder is filled`);
  }
});

test('what an offer counts, for its chip: the whole menu, a category, N dishes, or a warning when they are gone', () => {
  assert.deepEqual(offerScopeInfo(welcome, MENU), { kind: 'all' });
  assert.deepEqual(offerScopeInfo({ ...welcome, scope: { type: 'category', categoryId: 'cat-breads' } }, MENU), { kind: 'all' }, 'a percent offer counts everything');
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'all' } }, MENU), { kind: 'all' });
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'category', categoryId: 'cat-breads' } }, MENU), { kind: 'category', name: text('Breads'), gone: false });
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'category', categoryId: 'cat-gone' } }, MENU), { kind: 'category', name: null, gone: true });
  assert.deepEqual(offerScopeInfo(kebab, MENU), { kind: 'items', count: 1, gone: false });
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'items', itemIds: ['hara-bhara-kebab', 'paneer-tikka', 'butter-naan'] } }, MENU), { kind: 'items', count: 3, gone: false });
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'items', itemIds: ['hara-bhara-kebab', 'deleted'] } }, MENU), { kind: 'items', count: 1, gone: false }, 'only the dishes still on the menu are counted');
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'items', itemIds: ['deleted'] } }, MENU), { kind: 'items', count: 0, gone: true });
  // Menu not loaded: nothing is called gone.
  assert.deepEqual(offerScopeInfo(kebab, null), { kind: 'items', count: 1, gone: false });
  assert.deepEqual(offerScopeInfo({ ...kebab, scope: { type: 'category', categoryId: 'x' } }, null), { kind: 'category', name: null, gone: false });
});

// ── The words ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('every message the offer editor and the offer activity use is in all three languages, with the same placeholders, and Hindi and Gujarati are written in their own script', () => {
  for (const area of ['adminCatalog.offers.', 'adminCatalog.activity.']) {
    const keys = keysOf('adminCatalog', 'en').filter((key) => key.startsWith(area));
    assert.ok(keys.length > 10, `${area} has messages`);
    assert.deepEqual(keysOf('adminCatalog', 'hi').filter((key) => key.startsWith(area)), keys, `${area} keys in hi`);
    assert.deepEqual(keysOf('adminCatalog', 'gu').filter((key) => key.startsWith(area)), keys, `${area} keys in gu`);
    for (const key of keys) {
      const english = messageOf('en', key);
      for (const [lang, script] of [['hi', /[ऀ-ॿ]/], ['gu', /[઀-૿]/]]) {
        const words = messageOf(lang, key);
        assert.deepEqual(placeholdersOf(words), placeholdersOf(english), `${key} placeholders in ${lang}`);
        assert.match(words, script, `${key} is written in the script of ${lang}`);
        assert.notEqual(words, english, `${key} is translated in ${lang}`);
      }
    }
  }
});

test('the new activity sentences and the new field names exist for the offer columns', () => {
  for (const key of ['offerAutoOn', 'offerAutoOff', 'offerBecameBuyGet', 'offerBecamePercent', 'offerQuantities', 'offerScope']) {
    for (const lang of ['en', 'hi', 'gu']) assert.match(messageOf(lang, `adminCatalog.activity.${key}`), /\{actor\}.*\{label\}|\{label\}.*\{actor\}/, `${key} ${lang}`);
  }
});
