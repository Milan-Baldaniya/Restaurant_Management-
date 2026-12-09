// src/components/guest/v2/menu-model.ts, the part that decides what the new guest menu page shows (docs/menu/guest-v2-spec.md, section 3; CONTRACT-F.md item 6): one list
// of dishes at a time, the search results across the categories, Popular first, one category otherwise, and the diet filter (single choice) on every one of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerAtAlias } from './helpers/at-alias.mjs';

registerAtAlias();
const { POPULAR_ID, filterByDiet, pageView, showsPopular } = await import('../../src/components/guest/v2/menu-model.ts');

const dish = (id, dietary = 'veg', over = {}) => ({ id, categoryId: 'c1', name: { en: id }, description: {}, price: 100, imageUrl: null, dietary, isAvailable: true, isPopular: false, badges: [], options: [], ...over });
const none = new Set();
const only = (kind) => new Set([kind]);

const STARTERS = { id: 'starters', items: [dish('tikka'), dish('chaat'), dish('lollipop', 'non_veg')] };
const DRINKS = { id: 'drinks', items: [dish('chai'), dish('lassi')] };
const POPULAR = [dish('tikka'), dish('lollipop', 'non_veg'), dish('chai')];

// ── The diet filter ────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('no diet chosen keeps every dish; a diet keeps only the dishes of that kind', () => {
  const items = [dish('a'), dish('b', 'non_veg'), dish('c', 'egg'), dish('d', null)];
  assert.deepEqual(filterByDiet(items, none).map((i) => i.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(filterByDiet(items, only('veg')).map((i) => i.id), ['a']);
  assert.deepEqual(filterByDiet(items, only('non_veg')).map((i) => i.id), ['b']);
  assert.deepEqual(filterByDiet(items, only('egg')).map((i) => i.id), ['c']);
});

test('a dish with no kind never passes a chosen diet, and the filter does not change the list it is given', () => {
  const items = [dish('plain', null), dish('veg')];
  assert.deepEqual(filterByDiet(items, only('veg')).map((i) => i.id), ['veg']);
  const copy = filterByDiet(items, none);
  assert.notEqual(copy, items, 'a copy, never the same array');
  assert.deepEqual(items.map((i) => i.id), ['plain', 'veg']);
});

// ── What the page shows ────────────────────────────────────────────────────────────────────────────────────────────────────────

test('a search shows every match from every category in one flat list, whichever tab was chosen, and no tab is chosen', () => {
  const view = pageView({ searching: true, popularChosen: true, activeId: 'drinks', visible: [STARTERS, DRINKS], popular: POPULAR, diets: none });
  assert.equal(view.kind, 'results');
  assert.equal(view.tabId, null);
  assert.deepEqual(view.items.map((i) => i.id), ['tikka', 'chaat', 'lollipop', 'chai', 'lassi']);
});

test('a search with no match is an empty results list', () => {
  const view = pageView({ searching: true, popularChosen: true, activeId: 'starters', visible: [], popular: POPULAR, diets: none });
  assert.deepEqual(view, { kind: 'results', tabId: null, items: [] });
});

test('Popular is what a guest sees first when the menu has at least two popular dishes', () => {
  const view = pageView({ searching: false, popularChosen: true, activeId: 'starters', visible: [STARTERS, DRINKS], popular: POPULAR, diets: none });
  assert.equal(view.kind, 'popular');
  assert.equal(view.tabId, POPULAR_ID);
  assert.deepEqual(view.items.map((i) => i.id), ['tikka', 'lollipop', 'chai']);
  assert.equal(showsPopular(POPULAR.length, false), true);
});

test('choosing a category leaves Popular: the page shows that category only', () => {
  const view = pageView({ searching: false, popularChosen: false, activeId: 'drinks', visible: [STARTERS, DRINKS], popular: POPULAR, diets: none });
  assert.equal(view.kind, 'category');
  assert.equal(view.tabId, 'drinks');
  assert.deepEqual(view.items.map((i) => i.id), ['chai', 'lassi']);
});

test('a menu with one popular dish, or none, has no Popular tab: it opens on its first category', () => {
  for (const popular of [[], [dish('tikka')]]) {
    const view = pageView({ searching: false, popularChosen: true, activeId: 'starters', visible: [STARTERS, DRINKS], popular, diets: none });
    assert.equal(view.kind, 'category');
    assert.equal(view.tabId, 'starters');
    assert.equal(view.items.length, 3);
  }
});

test('the diet filter narrows Popular too, and keeps the Popular tab chosen when nothing is left', () => {
  const veg = pageView({ searching: false, popularChosen: true, activeId: 'starters', visible: [STARTERS, DRINKS], popular: POPULAR, diets: only('veg') });
  assert.equal(veg.kind, 'popular');
  assert.deepEqual(veg.items.map((i) => i.id), ['tikka', 'chai']);
  const egg = pageView({ searching: false, popularChosen: true, activeId: 'starters', visible: [STARTERS, DRINKS], popular: POPULAR, diets: only('egg') });
  assert.equal(egg.kind, 'popular');
  assert.deepEqual(egg.items, []);
});

test('a category that the diet filter empties is an empty list for the chosen tab, so the page can offer to clear the filter', () => {
  // `visible` (from useMenuBrowse) drops a category with no matching dish, but the chosen tab stays the guest's.
  const view = pageView({ searching: false, popularChosen: false, activeId: 'drinks', visible: [STARTERS], popular: [], diets: only('non_veg') });
  assert.equal(view.kind, 'category');
  assert.equal(view.tabId, 'drinks');
  assert.deepEqual(view.items, []);
});

test('before the menu has loaded there is no chosen tab and nothing to show', () => {
  const view = pageView({ searching: false, popularChosen: true, activeId: undefined, visible: [], popular: [], diets: none });
  assert.deepEqual(view, { kind: 'category', tabId: null, items: [] });
});

test('the lists in a view are copies: drawing them never changes the menu', () => {
  const view = pageView({ searching: false, popularChosen: false, activeId: 'starters', visible: [STARTERS], popular: [], diets: none });
  assert.notEqual(view.items, STARTERS.items);
  view.items.pop();
  assert.equal(STARTERS.items.length, 3);
});
