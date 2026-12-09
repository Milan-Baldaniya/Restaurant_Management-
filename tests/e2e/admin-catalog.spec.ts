// The admin menu and offers screens, end to end against the demo database: what the owner changes here is what a guest sees
// in a second tab of the same browser (they share one localStorage record). Each test starts from a fresh browser context, so
// each starts from the seeded demo restaurant.
import fs from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { deflateSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { LANGUAGES, expectNoHorizontalOverflow, settle, setTheme, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';
import { signInAs } from './helpers/staff';
import { menuToCsv, parseCsv, readImport, templateCsv, toCsv } from '../../src/components/admin/catalog/csv';
import { describeEntry, type DescribeBase } from '../../src/components/admin/orders/activity-sentences';
import { chooseOption } from './helpers/select';
import { adminCatalogMessages } from '../../src/i18n/messages/modules/adminCatalog';
import { CATEGORY_ICONS, type CategoryIcon } from '../../src/lib/menu/category-icons';

// The words of a chip without its icon: the icon is an aria-hidden glyph name in the text ("menu_book"), which `toHaveText` would count.
const words = (chip: Locator) => chip.evaluate((el) => Array.from(el.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('').trim());

// Dialogs fade in, so a screenshot waits for the transition to finish.
const shot = async (page: Page, name: string, testInfo: TestInfo) => {
  if (!process.env.PW_SHOTS) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results-menu/shots/admin-catalog-${name}-${testInfo.project.name}.png` });
};

// ── A real PNG to upload (the dropzone decodes it, so it must be a valid image) ────────────────────────────────────────────────
function crc32(buf: Buffer): number {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}
function samplePng(width = 160, height = 120): Buffer {
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * stride + 1 + x * 3;
      raw[i] = 190 + Math.round((x / width) * 50);
      raw[i + 1] = 110 + Math.round((y / height) * 60);
      raw[i + 2] = 60;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ── Helpers ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function openAdmin(page: Page, path: '/admin/menu' | '/admin/offers', lang?: Lang, query = '') {
  const params = [lang ? `lang=${lang}` : '', query].filter(Boolean).join('&');
  await page.goto(params ? `${path}?${params}` : path);
  await expect(page.getByTestId(path === '/admin/menu' ? 'add-dish' : 'add-offer')).toBeVisible({ timeout: 30_000 });
  await settle(page);
}

const searchBox = (page: Page) => page.locator('[role="search"] input');
const count = (page: Page) => page.getByTestId('result-count');

/** The filter panel is open from the start on a wide screen and closed on a phone. */
async function openFilters(page: Page) {
  if (!(await page.getByTestId('filters-panel').isVisible())) await page.getByTestId('filters-toggle').click();
  await expect(page.getByTestId('filters-panel')).toBeVisible();
}

/** Dish ids in the order they are drawn, for the whole page or for one category. */
const rowIds = (page: Page, category?: string) =>
  page
    .locator(category ? `[data-testid="group-${category}"] [data-testid^="dish-row-"]` : '[data-testid^="dish-row-"]')
    .evaluateAll((els) => els.map((e) => (e.getAttribute('data-testid') ?? '').replace('dish-row-', '')));

const groupIds = (page: Page) => page.locator('[data-testid^="group-cat-"]').evaluateAll((els) => els.map((e) => (e.getAttribute('data-testid') ?? '').replace('group-', '')));

const tick = (page: Page, id: string) => page.getByTestId(`select-${id}`).getByRole('checkbox').check();

// The dev server recompiles under other people's edits, so the guest page gets a longer first-paint allowance than the default 5 s.
async function openGuestMenu(guest: Page, lang?: Lang) {
  await guest.goto(`/r/demo?table=5${lang ? `&lang=${lang}` : ''}`);
  await guest.waitForURL('**/r/demo/menu', { timeout: 30_000 });
  await expect(guest.getByTestId('dish-paneer-tikka')).toBeVisible({ timeout: 30_000 });
}

async function guestOpenCart(guest: Page) {
  const bar = guest.getByTestId('sticky-cart');
  if (await bar.isVisible()) await bar.click();
  else await guest.getByTestId('panel-checkout').click();
  await guest.waitForURL('**/r/demo/cart', { timeout: 30_000 });
  await expect(guest.getByTestId('cart-lines')).toBeVisible({ timeout: 30_000 });
}

/** axe at WCAG 2.2 AA, serious and critical only, over the whole page including the admin navigation. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 120), data: n.any[0]?.data })).slice(0, 4) }));
}

/** Everything a screen must hold at every width and language: no sideways scroll, no control under 44px. */
async function expectLayoutHolds(page: Page, label: string) {
  await expectNoHorizontalOverflow(page);
  // The photo field's real file input is visually hidden (1px) behind its large, labelled drop area; that area is the target.
  const small = (await smallTouchTargets(page)).filter((c) => !(c.tag === 'input' && c.w <= 1 && c.h <= 1));
  expect(small, `controls under 44px: ${label}`).toEqual([]);
}

/**
 * In the open offer form (after a save that found problems): buy X get Y, "other discount" for the dishes they get, the dish list, and automatic on, so the
 * longest the offer editor gets is on screen. The buttons are reached by position, so it holds in every language.
 */
async function openLongestOfferEditor(page: Page) {
  const dialog = page.getByRole('dialog');
  await dialog.getByTestId('offer-kind').locator('button').nth(1).click();
  await dialog.getByTestId('offer-free-mode').locator('button').nth(2).click();
  await dialog.getByTestId('offer-scope-choice').locator('button').nth(2).click();
  await dialog.getByRole('switch').first().click();
  await dialog.locator('#offer-buy').fill('0');
  await dialog.getByTestId('offer-save').click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.locator('#offer-items-search')).toBeVisible();
  await settle(page);
}

/**
 * In the open dish form: one card of every kind (sizes, extras, "choose one"), the thali template, the other languages shown on the first
 * card, a quick pick, three tags, and a save that finds problems, so the longest the sizes and extras part gets is on screen.
 */
async function openEveryOptionCard(page: Page) {
  await page.getByTestId('opt-add-sizes').click();
  await page.getByTestId('opt-add-extras').click();
  await page.getByTestId('opt-add-choose').click();
  await page.getByTestId('opt-thali').click();
  await expect(page.getByTestId('opt-group-4')).toBeVisible();
  await page.getByTestId('opt-languages-0').click();
  await page.getByTestId('opt-preset-0-half').click();
  await page.getByTestId('opt-set-2-drink').click();
  for (const badge of ['best_seller', 'chef_special', 'must_try']) await page.getByTestId(`tag-${badge}`).click();
  await page.getByTestId('dish-save').click();
  await expect(page.getByTestId('opt-problems')).toBeVisible();
}

async function chooseDiet(dialog: Locator, name: 'None' | 'Veg' | 'Non-veg' | 'Egg') {
  await dialog.getByRole('button', { name, exact: true }).click();
}

async function addCategory(page: Page, names: { en: string; hi: string; gu: string }) {
  await page.getByTestId('manage-categories').click();
  const manager = page.getByRole('dialog', { name: 'Categories' });
  await manager.getByTestId('category-add').click();
  const editor = page.getByRole('dialog', { name: 'Add category' });
  await editor.getByLabel('Name in English').fill(names.en);
  await editor.getByLabel('Name in हिन्दी').fill(names.hi);
  await editor.getByLabel('Name in ગુજરાતી').fill(names.gu);
  await editor.getByTestId('category-save').click();
  await expect(page.getByTestId('snackbar')).toContainText(`Category ${names.en} added`);
  await expect(editor).toHaveCount(0);
  await manager.getByTestId('category-manager-done').click();
  await expect(manager).toHaveCount(0);
}

/** Uploads a CSV through the import dialog. */
async function chooseCsv(page: Page, name: string, content: string | Buffer) {
  await page.getByTestId('import-file').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8') });
}

/** Rewrites the demo database in the page's storage (for states the screens cannot make, like an offer someone has already used up). */
async function editDemoDb(page: Page, change: (db: any) => void | Promise<void>) {
  const source = change.toString();
  await page.evaluate((fn) => {
    const key = 'rm:v1:demo-db';
    const db = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    // eslint-disable-next-line no-new-func
    new Function('db', `return (${fn})(db)`)(db);
    window.localStorage.setItem(key, JSON.stringify(db));
  }, source);
}

test.describe.configure({ timeout: 90_000 });

/**
 * The demo menu the screens start from: the fourteen dishes it always had, the showcase combo (`lunch-combo`, in the sixth category `cat-combos`) and the papad that only
 * the combo uses (`papad`, kept off the guest menu). The combo's parts: Papad, Dal makhani, Butter naan x2 (included), "Choose your starter" (Hara bhara kebab, or Paneer
 * tikka for 40 more) and the optional Garlic naan (+40). No spec here deletes a dish the combo uses.
 */
const DEMO_DISHES = 16;
const shownOf = (shown: number, total: number = DEMO_DISHES) => `${shown} of ${total} dishes`;

// ── The CSV reader and writer on their own ─────────────────────────────────────────────────────────────────────────────────────
test.describe('CSV', () => {
  test('reads quotes, embedded commas and line breaks, doubled quotes, a BOM, and every kind of line end', () => {
    const text = '﻿a,b,c\r\n1,"two, with comma","three ""quoted"""\n"line\nbreak",x,\r"5"" pizza",,end';
    expect(parseCsv(text).records).toEqual([
      ['a', 'b', 'c'],
      ['1', 'two, with comma', 'three "quoted"'],
      ['line\nbreak', 'x', ''],
      ['5" pizza', '', 'end'],
    ]);
    // A quote in the middle of a word is just a character; an empty quoted field is empty; no phantom record after a final line end.
    expect(parseCsv('a,5" pizza,""\n').records).toEqual([['a', '5" pizza', '']]);
    expect(parseCsv('a,b\n\n').records).toEqual([['a', 'b'], ['']]);
    expect(parseCsv('').records).toEqual([]);
    expect(parseCsv('x,"open').unclosedQuote).toBe(true);
    expect(parseCsv('x,"closed"').unclosedQuote).toBe(false);
  });

  test('detects a semicolon or tab as the separator, and writes fields back so they read the same', () => {
    expect(parseCsv('a;b;c\n1;2,5;3').records).toEqual([['a', 'b', 'c'], ['1', '2,5', '3']]);
    expect(parseCsv('a\tb\n1\t2').records).toEqual([['a', 'b'], ['1', '2']]);
    const rows = [['name', 'note'], ['Dal, makhani', 'says "hi"\nand more'], [' padded ', '']];
    expect(parseCsv(toCsv(rows)).records).toEqual(rows);
  });

  test('turns a sheet into import rows with the spreadsheet row of each, and names what is wrong', () => {
    const draft = readImport(
      ['Category,Dish Name,Description,Price,Diet,Available,Popular', 'Starters,Tikka,,"₹1,200",Non Veg,yes,', '', 'Starters,,No name,50,,,', 'Starters,Bhel,,abc,,,', ',Chaat,,40,,,', 'Starters,Puri,,70,,maybe,'].join('\r\n'),
    );
    expect(draft.missingColumns).toEqual([]);
    expect(draft.rows.map((r) => r.name)).toEqual(['Tikka', '', 'Bhel', 'Chaat', 'Puri']);
    expect(draft.rows[0]).toEqual({ category: 'Starters', name: 'Tikka', price: '₹1,200', dietary: 'Non Veg', available: true });
    // The blank line is row 3 of the sheet, so the rows after it are 4 to 7.
    expect(draft.sheetRows).toEqual([2, 4, 5, 6, 7]);
    expect(draft.problems).toEqual([
      { row: 4, reason: 'name-invalid' },
      { row: 5, reason: 'price-invalid' },
      { row: 6, reason: 'category-invalid' },
      { row: 7, reason: 'row-invalid' },
    ]);
    expect(readImport('name,price\nTikka,5').missingColumns).toEqual(['category']);
    expect(readImport('').missingColumns).toEqual(['category', 'name', 'price']);
  });

  test('exports with Hindi and Gujarati, and what it exports can be imported again unchanged', () => {
    const menu = [
      {
        id: 'c1',
        sortOrder: 1,
        name: { en: 'Starters', hi: 'स्टार्टर्स' },
        items: [
          { id: 'i1', categoryId: 'c1', name: { en: 'Paneer tikka', hi: 'पनीर टिक्का', gu: 'પનીર ટીક્કા' }, description: { en: 'Grilled, "smoky"', hi: 'ग्रिल्ड' }, price: 260.5, options: [], badges: [], imageUrl: null, dietary: 'veg' as const, isAvailable: true, isPopular: true },
          { id: 'i2', categoryId: 'c1', name: { en: '=SUM(1,2)' }, description: {}, price: 10, options: [], badges: [], imageUrl: null, dietary: null, isAvailable: false, isPopular: false },
        ],
      },
    ];
    const csv = menuToCsv(menu);
    expect(csv.split('\r\n')[0]).toBe('category,name,description,price,dietary,available,popular,name_hi,name_gu,description_hi,description_gu');
    expect(csv).toContain('पनीर टिक्का');
    // A text that a spreadsheet would run as a formula is written as text, and read back as it was.
    expect(csv).toContain("'=SUM(1,2)");
    const back = readImport(csv);
    expect(back.rows).toEqual([
      { category: 'Starters', name: 'Paneer tikka', description: 'Grilled, "smoky"', price: '260.5', dietary: 'veg', available: true, popular: true },
      { category: 'Starters', name: '=SUM(1,2)', price: '10', available: false, popular: false },
    ]);
    expect(back.problems).toEqual([]);
    expect(readImport(templateCsv()).rows).toHaveLength(3);
  });
});

test.beforeEach(async ({ page }) => {
  await signInAs(page, 'owner');
});

// ── Menu ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('Menu management', () => {
  test('lists every dish with its marker, price and availability, and searches', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await expect(page.getByTestId('admin-shell').getByRole('heading', { level: 1 })).toHaveText('Menu');
    const row = page.getByTestId('dish-row-dal-makhani');
    await expect(row).toContainText('Dal makhani');
    await expect(row.getByTestId('price-dal-makhani')).toHaveText('₹240');
    await expect(row).toContainText('Veg');
    await expect(row.locator('[data-dietary="veg"]')).toBeVisible();
    await expect(page.getByTestId('dish-row-chicken-tikka').locator('[data-dietary="non_veg"]')).toBeVisible();
    await expect(page.getByTestId('dish-row-egg-bhurji').locator('[data-dietary="egg"]')).toBeVisible();
    // Popular and sold out are an icon and a word, not a colour.
    await expect(row).toContainText('Popular');
    await expect(page.getByTestId('dish-row-fish-tikka')).toContainText('Sold out');
    await expect(row.getByRole('switch', { name: 'Dal makhani available' })).toBeChecked();
    await expect(page.getByRole('switch', { name: 'Fish tikka available' })).not.toBeChecked();
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES));
    // A dish with no photo has a place-holder, not a gap.
    await expect(page.getByTestId('no-photo-dal-makhani')).toBeVisible();
    // "Add dish" is in the toolbar that stays put while the list scrolls.
    await page.getByTestId('dish-row-sweet-lassi').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('add-dish')).toBeInViewport();
    await shot(page, 'menu', testInfo);

    // The name and the description are searched, in any language, without regard to case.
    await searchBox(page).fill('PANEER');
    await expect(page.getByTestId('dish-row-paneer-tikka')).toBeVisible();
    await expect(page.getByTestId('dish-row-paneer-butter-masala')).toBeVisible();
    await expect(page.getByTestId('dish-row-dal-makhani')).toHaveCount(0);
    await expect(count(page)).toHaveText(shownOf(2));
    await searchBox(page).fill('मखनी');
    await expect.poll(() => rowIds(page)).toEqual(['dal-makhani']);
    await searchBox(page).fill('પનીર');
    await expect(count(page)).toHaveText(shownOf(2));
    await searchBox(page).fill('lentils cream');
    await expect.poll(() => rowIds(page)).toEqual(['dal-makhani']);
    await searchBox(page).fill('zzzz');
    await expect(page.getByTestId('menu-no-results')).toContainText('No dishes match these filters');
    await page.getByTestId('no-results-clear').click();
    await expect(page.getByTestId('dish-row-dal-makhani')).toBeVisible();
    await expect(searchBox(page)).toHaveValue('');
  });

  test('filters by category, dietary marker, availability and popular, sorts, and keeps it all in the address', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await openFilters(page);
    await shot(page, 'filters', testInfo);

    await chooseOption(page, 'filter-category', 'cat-breads');
    await expect.poll(() => rowIds(page)).toEqual(['butter-naan', 'garlic-naan']);
    await expect(count(page)).toHaveText(shownOf(2));
    await expect(page).toHaveURL(/[?&]cat=cat-breads/, { timeout: 15_000 });
    await chooseOption(page, 'filter-category', '');

    // Dietary markers combine: veg or egg.
    await page.getByTestId('filter-diet-egg').click();
    await expect.poll(() => rowIds(page)).toEqual(['egg-bhurji']);
    await page.getByTestId('filter-diet-veg').click();
    await expect(count(page)).toHaveText(shownOf(13));
    await page.getByTestId('filter-diet-veg').click();
    await page.getByTestId('filter-diet-egg').click();
    await page.getByTestId('filter-diet-non_veg').click();
    await expect(count(page)).toHaveText(shownOf(3));
    await expect(page.getByTestId('filter-diet-non_veg')).toHaveAttribute('aria-checked', 'true');

    // Availability, popular, and a sort, all together.
    await page.getByTestId('filter-avail').getByRole('button', { name: 'Available', exact: true }).click();
    await expect.poll(() => rowIds(page)).toEqual(['chicken-tikka', 'butter-chicken']);
    await page.getByTestId('filter-popular').click();
    await expect(count(page)).toHaveText(shownOf(2));
    await chooseOption(page, 'filter-sort', 'price-desc');
    await expect.poll(() => rowIds(page, 'cat-starters')).toEqual(['chicken-tikka']);
    await expect(page).toHaveURL(/diet=non_veg/, { timeout: 15_000 });
    await expect(page).toHaveURL(/avail=available/);
    await expect(page).toHaveURL(/pop=1/);
    await expect(page).toHaveURL(/sort=price-desc/);

    // A reload keeps every filter, and so does a shared link.
    await page.reload();
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    await expect(count(page)).toHaveText(shownOf(2));
    await openFilters(page);
    await expect(page.getByTestId('filter-popular')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#filter-sort')).toHaveAttribute('data-value', 'price-desc');

    // Clearing goes back to the whole menu and a clean address.
    await page.getByTestId('clear-filters').click();
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES));
    await expect(page).not.toHaveURL(/diet=|avail=|pop=|sort=/, { timeout: 15_000 });
    await expect(page.getByTestId('clear-filters')).toHaveCount(0);

    await openAdmin(page, '/admin/menu', undefined, 'q=tikka&avail=soldout&sort=name');
    await expect.poll(() => rowIds(page)).toEqual(['fish-tikka']);
    await expect(searchBox(page)).toHaveValue('tikka');
  });

  test('sorts by name and by price within each category, and says moving is off while a view is changed', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await openFilters(page);
    await chooseOption(page, 'filter-sort', 'price-asc');
    await expect.poll(() => rowIds(page, 'cat-starters')).toEqual(['egg-bhurji', 'hara-bhara-kebab', 'paneer-tikka', 'chicken-tikka', 'fish-tikka']);
    await expect(page.getByTestId('reorder-off')).toContainText('Moving dishes and categories is off');
    await expect(page.getByTestId('down-egg-bhurji')).toBeDisabled();
    await expect(page.getByTestId('group-down-cat-starters')).toBeDisabled();
    await chooseOption(page, 'filter-sort', 'name');
    await expect.poll(() => rowIds(page, 'cat-mains')).toEqual(['butter-chicken', 'dal-makhani', 'paneer-butter-masala', 'veg-biryani']);
    await chooseOption(page, 'filter-sort', 'price-desc');
    await expect.poll(() => rowIds(page, 'cat-breads')).toEqual(['garlic-naan', 'butter-naan']);
    // A search turns moving off too.
    await chooseOption(page, 'filter-sort', 'menu');
    await expect(page.getByTestId('reorder-off')).toHaveCount(0);
    await expect(page.getByTestId('down-butter-naan')).toBeEnabled();
    await searchBox(page).fill('naan');
    await expect(page.getByTestId('reorder-off')).toBeVisible();
    await expect(page.getByTestId('down-butter-naan')).toBeDisabled();
  });

  test('adds a category and a dish in three languages with a photo, and a guest sees it in their own language', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await addCategory(page, { en: 'Chaat', hi: 'चाट', gu: 'ચાટ' });
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES));

    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Dish name')).toBeFocused();
    await dialog.getByLabel('Dish name').fill('Pani puri');
    await dialog.getByLabel('Description').fill('Crisp puris filled with spiced water.');
    // Hindi and Gujarati start empty and say so; typing in each tab clears its warning.
    await expect(dialog.getByTestId('languages-missing')).toContainText('हिन्दी, ગુજરાતી');
    await dialog.getByRole('tab', { name: 'हिन्दी' }).click();
    await dialog.getByLabel('Dish name').fill('पानी पूरी');
    await dialog.getByLabel('Description').fill('मसालेदार पानी से भरी कुरकुरी पूरियाँ।');
    await expect(dialog.getByTestId('languages-missing')).not.toContainText('हिन्दी');
    await dialog.getByRole('tab', { name: 'ગુજરાતી' }).click();
    await dialog.getByLabel('Dish name').fill('પાણીપુરી');
    await dialog.getByLabel('Description').fill('મસાલેદાર પાણીથી ભરેલી ક્રિસ્પી પૂરીઓ.');
    await expect(dialog.getByTestId('languages-missing')).toHaveCount(0);

    await dialog.getByLabel('Price').fill('85.50');
    await chooseOption(dialog, 'dish-category', { label: 'Chaat' });
    await chooseDiet(dialog, 'Veg');
    await expect(dialog.getByTestId('dietary-preview').locator('[data-dietary="veg"]')).toBeVisible();
    await dialog.getByRole('button', { name: 'Hot', exact: true }).click();
    await dialog.getByLabel('Prep time (minutes)').fill('12');
    await dialog.getByTestId('dropzone-input').setInputFiles({ name: 'pani-puri.png', mimeType: 'image/png', buffer: samplePng() });
    await expect(dialog.getByTestId('dropzone-preview')).toBeVisible();
    await shot(page, 'dish-editor', testInfo);
    await dialog.getByTestId('dish-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Pani puri added');
    await expect(dialog).toHaveCount(0);
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Pani puri' });
    await expect(row.getByTestId(/^price-/).first()).toHaveText('₹85.50');
    await expect(row.locator('[data-testid^="thumb-"]')).toBeVisible();
    // The facts that were entered show on the row, as words.
    await expect(row).toContainText('Hot');
    await expect(row).toContainText('12 min');
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES + 1, DEMO_DISHES + 1));

    // The editor opens with what was saved.
    await row.getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(edit.getByRole('button', { name: 'Hot', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(edit.getByLabel('Prep time (minutes)')).toHaveValue('12');
    await page.keyboard.press('Escape');

    // A guest, in a second tab of the same browser.
    const guest = await context.newPage();
    const guestErrors = watchErrors(guest);
    await openGuestMenu(guest);
    const card = guest.locator('article[aria-label="Pani puri"]');
    await expect(card).toContainText('₹85.50');
    await expect(card).toContainText('Crisp puris filled with spiced water.');
    await expect(card.locator('img')).toBeVisible();
    await expect(guest.getByTestId('category-nav')).toContainText('Chaat');
    // The guest switches language with the language control.
    await guest.getByTestId('language-switcher').filter({ visible: true }).getByRole('button', { name: 'हिन्दी' }).click();
    await expect(guest.locator('article[aria-label="पानी पूरी"]')).toContainText('मसालेदार पानी');
    await expect(guest.getByTestId('category-nav')).toContainText('चाट');
    await openGuestMenu(guest, 'gu');
    await expect(guest.locator('article[aria-label="પાણીપુરી"]')).toContainText('મસાલેદાર પાણી');
    await expect(guest.getByTestId('category-nav')).toContainText('ચાટ');
    expect(guestErrors).toEqual([]);
  });

  test('a sold-out switch saves at once, says which dish, and the guest menu shows "Sold out"', async ({ page, context }) => {
    await openAdmin(page, '/admin/menu');
    const toggle = page.getByRole('switch', { name: 'Dal makhani available' });
    await toggle.click();
    await expect(page.getByTestId('snackbar')).toContainText('Dal makhani is now sold out');
    await expect(toggle).not.toBeChecked();
    await expect(page.getByTestId('dish-row-dal-makhani')).toContainText('Sold out');

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-dal-makhani')).toContainText('Sold out');
    await expect(guest.getByTestId('dish-dal-makhani').getByRole('button')).toHaveCount(0);

    await toggle.click();
    await expect(page.getByTestId('snackbar')).toContainText('Dal makhani is available again');
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-dal-makhani').getByTestId('add')).toBeVisible();
    // It survives a reload of the admin page.
    await page.reload();
    await expect(page.getByRole('switch', { name: 'Dal makhani available' })).toBeChecked();
  });

  test('changes a price in place: Enter saves, Escape cancels, a bad price is explained, and the guest sees it', async ({ page, context }) => {
    await openAdmin(page, '/admin/menu');
    const price = page.getByTestId('price-dal-makhani');
    await expect(price).toHaveAccessibleName('Edit price of Dal makhani, now ₹240');

    // Enter saves.
    await price.click();
    const input = page.getByTestId('price-input-dal-makhani');
    await expect(input).toBeFocused();
    await expect(input).toHaveAccessibleName('Price of Dal makhani');
    await expect(input).toHaveAccessibleDescription('Press Enter to save, Escape to cancel.');
    await input.fill('255.50');
    await input.press('Enter');
    await expect(price).toHaveText('₹255.50');
    await expect(price).toBeFocused();
    await expect(page.getByTestId('announcer')).toHaveText('Price of Dal makhani is now ₹255.50');

    // Escape cancels, and says so.
    await price.click();
    await page.getByTestId('price-input-dal-makhani').fill('999');
    await page.keyboard.press('Escape');
    await expect(price).toHaveText('₹255.50');
    await expect(price).toBeFocused();
    await expect(page.getByTestId('announcer')).toHaveText('Price change cancelled');

    // A price that is not one stays open and explains itself; leaving the field cancels it.
    await price.click();
    const again = page.getByTestId('price-input-dal-makhani');
    for (const bad of ['abc', '0', '12.345']) {
      await again.fill(bad);
      await again.press('Enter');
      await expect(page.getByTestId('price-form-dal-makhani').getByRole('alert')).toHaveText('Enter a price above 0, with up to 2 decimals');
      await expect(again).toHaveAttribute('aria-invalid', 'true');
    }
    await again.fill('300');
    await page.getByTestId('add-dish').focus();
    await expect(price).toHaveText('₹255.50');

    // The check button saves too (for a touch screen without an Enter key).
    await price.click();
    await page.getByTestId('price-input-dal-makhani').fill('260');
    await page.getByTestId('price-save-dal-makhani').click();
    await expect(price).toHaveText('₹260');

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-dal-makhani')).toContainText('₹260');
    // It survives a reload of the admin page.
    await page.reload();
    await expect(page.getByTestId('price-dal-makhani')).toHaveText('₹260', { timeout: 30_000 });
  });

  test('duplicates a dish into the editor, prefilled as a copy, and saves it as a new dish', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('more-dal-makhani').click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    const dialog = page.getByRole('dialog', { name: 'Duplicate dish' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('duplicate-hint')).toContainText('This is a copy of Dal makhani');
    await expect(dialog.getByLabel('Dish name')).toHaveValue('Copy of Dal makhani');
    await expect(dialog.getByLabel('Price')).toHaveValue('240');
    await expect(dialog.getByTestId('dish-delete')).toHaveCount(0);
    await dialog.getByLabel('Dish name').fill('Dal makhani large');
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Dal makhani large added');
    // The original is still there, and the copy sits at the end of the same category.
    await expect(page.getByTestId('dish-row-dal-makhani')).toContainText('Dal makhani');
    const mains = await rowIds(page, 'cat-mains');
    expect(mains).toHaveLength(5);
    expect(mains[0]).toBe('dal-makhani');
    expect(mains[4]).toMatch(/^dal-makhani-large-/);
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES + 1, DEMO_DISHES + 1));
  });

  test('moves dishes and categories up and down, from the keyboard, and the guest menu follows', async ({ page, context }) => {
    await openAdmin(page, '/admin/menu');
    expect(await rowIds(page, 'cat-breads')).toEqual(['butter-naan', 'garlic-naan']);
    await expect(page.getByTestId('up-butter-naan')).toBeDisabled();
    await expect(page.getByTestId('down-garlic-naan')).toBeDisabled();

    // Keyboard: focus the arrow and press Enter. Focus stays on the arrow, or moves to its twin when the dish reaches the end.
    await page.getByTestId('down-butter-naan').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => rowIds(page, 'cat-breads')).toEqual(['garlic-naan', 'butter-naan']);
    await expect(page.getByTestId('down-butter-naan')).toBeDisabled();
    await expect(page.getByTestId('up-butter-naan')).toBeFocused();
    await expect(page.getByTestId('announcer')).toHaveText('Butter naan is now number 2 in Breads');

    // Whole categories move the same way.
    expect(await groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks', 'cat-combos']);
    await expect(page.getByTestId('group-up-cat-starters')).toBeDisabled();
    await expect(page.getByTestId('group-down-cat-combos')).toBeDisabled();
    await page.getByTestId('group-up-cat-drinks').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('snackbar')).toContainText('Drinks is now number 4');
    await expect.poll(() => groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-drinks', 'cat-desserts', 'cat-combos']);
    await expect(page.getByTestId('group-up-cat-drinks')).toBeFocused();

    // It is saved: the guest menu and a reload show the same order.
    const guest = await context.newPage();
    await openGuestMenu(guest);
    const guestNames = await guest.locator('article[aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    expect(guestNames.indexOf('Garlic naan')).toBeLessThan(guestNames.indexOf('Butter naan'));
    expect(guestNames.indexOf('Masala chaas')).toBeLessThan(guestNames.indexOf('Gulab jamun'));
    await page.reload();
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    expect(await rowIds(page, 'cat-breads')).toEqual(['garlic-naan', 'butter-naan']);
    expect(await groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-drinks', 'cat-desserts', 'cat-combos']);
  });

  test('bulk actions: select, mark sold out and available, popular, move, and delete after a confirmation that counts', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);

    // Two dishes, marked sold out. The bar says how many, stays in view, and the guest sees the result.
    await tick(page, 'paneer-tikka');
    await tick(page, 'dal-makhani');
    await expect(page.getByTestId('bulk-count')).toHaveText('2 selected');
    await expect(page.getByTestId('bulk-bar')).toBeInViewport();
    await shot(page, 'bulk', testInfo);
    await page.getByTestId('bulk-soldout').click();
    await expect(page.getByTestId('snackbar')).toContainText('2 dishes marked sold out');
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);
    await expect(page.getByTestId('dish-row-paneer-tikka')).toContainText('Sold out');
    await expect(page.getByRole('switch', { name: 'Dal makhani available' })).not.toBeChecked();
    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-paneer-tikka')).toContainText('Sold out');
    await expect(guest.getByTestId('dish-dal-makhani')).toContainText('Sold out');

    // "Select all in view" selects what the filter shows, including a dish in a closed section or beyond "show more", and only that.
    await openFilters(page);
    await page.getByTestId('filter-avail').getByRole('button', { name: 'Sold out', exact: true }).click();
    await expect(count(page)).toHaveText(shownOf(3));
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText('3 selected');
    await page.getByTestId('bulk-available').click();
    await expect(page.getByTestId('snackbar')).toContainText('3 dishes marked available');
    await expect(page.getByTestId('menu-no-results')).toBeVisible();
    await page.getByTestId('no-results-clear').click();
    await expect(page.getByRole('switch', { name: 'Fish tikka available' })).toBeChecked();

    // Popular on and off.
    await tick(page, 'garlic-naan');
    await page.getByTestId('bulk-popular').click();
    await expect(page.getByTestId('snackbar')).toContainText('1 dish marked popular');
    await expect(page.getByTestId('dish-row-garlic-naan')).toContainText('Popular');
    await tick(page, 'garlic-naan');
    await page.getByTestId('bulk-unpopular').click();
    await expect(page.getByTestId('snackbar')).toContainText('1 dish no longer marked popular');
    await expect(page.getByTestId('dish-row-garlic-naan')).not.toContainText('Popular');

    // A selection that leaves the view leaves the selection.
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText(`${DEMO_DISHES} selected`);
    await page.getByTestId('filter-avail').getByRole('button', { name: 'Sold out', exact: true }).click();
    await expect(page.getByTestId('menu-no-results')).toBeVisible();
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);
    await page.getByTestId('no-results-clear').click();

    // Move to another category: the dish arrives at the end of it.
    await tick(page, 'butter-naan');
    await page.getByTestId('bulk-move').click();
    await page.getByRole('menuitem', { name: 'Desserts' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('1 dish moved to Desserts');
    expect(await rowIds(page, 'cat-desserts')).toEqual(['gulab-jamun', 'butter-naan']);
    expect(await rowIds(page, 'cat-breads')).toEqual(['garlic-naan']);

    // Delete asks first, says how many, and can be cancelled.
    await tick(page, 'masala-chaas');
    await tick(page, 'sweet-lassi');
    await page.getByTestId('bulk-delete').click();
    const confirm = page.getByRole('alertdialog', { name: 'Delete 2 dishes?' });
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText('Past orders keep their names and prices');
    await confirm.getByTestId('confirm-cancel').click();
    await expect(confirm).toHaveCount(0);
    await expect(page.getByTestId('dish-row-masala-chaas')).toBeVisible();
    await expect(page.getByTestId('bulk-count')).toHaveText('2 selected');
    await page.getByTestId('bulk-delete').click();
    await page.getByRole('alertdialog', { name: 'Delete 2 dishes?' }).getByTestId('confirm-delete').click();
    await expect(page.getByTestId('snackbar')).toContainText('2 dishes deleted');
    await expect(page.getByTestId('dish-row-masala-chaas')).toHaveCount(0);
    await expect(page.getByTestId('dish-row-sweet-lassi')).toHaveCount(0);
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES - 2, DEMO_DISHES - 2));
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-masala-chaas')).toHaveCount(0);
  });

  test('a category checkbox selects its dishes, and clearing the selection works', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('group-select-cat-mains').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText('4 selected');
    await tick(page, 'butter-naan');
    await expect(page.getByTestId('bulk-count')).toHaveText('5 selected');
    await expect(page.getByTestId('select-all-view').getByRole('checkbox')).toHaveAttribute('data-indeterminate', 'true');
    await page.getByTestId('bulk-clear').click();
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);
    await expect(page.getByTestId('select-dal-makhani').getByRole('checkbox')).not.toBeChecked();
  });

  test('sections open and close, and the dish editor has spice level and prep time with friendly checks', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    // A small menu opens fully; a section closes from its heading, and its count stays.
    await expect(page.getByTestId('group-count-cat-breads')).toHaveText('2 dishes');
    await page.getByTestId('group-toggle-cat-breads').click();
    await expect(page.getByTestId('group-toggle-cat-breads')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByTestId('dish-row-butter-naan')).toHaveCount(0);
    await page.getByTestId('group-toggle-cat-breads').click();
    await expect(page.getByTestId('dish-row-butter-naan')).toBeVisible();

    await page.getByTestId('edit-butter-naan').click();
    const dialog = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(dialog.getByRole('button', { name: 'Not set', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await dialog.getByLabel('Prep time (minutes)').fill('300');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByText('Enter whole minutes from 1 to 240, or leave it empty')).toBeVisible();
    await expect(dialog.getByLabel('Prep time (minutes)')).toBeFocused();
    await dialog.getByLabel('Prep time (minutes)').fill('0');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByText('Enter whole minutes from 1 to 240, or leave it empty')).toBeVisible();
    await dialog.getByLabel('Prep time (minutes)').fill('8');
    await dialog.getByLabel('Price').fill('1000000');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByText('Enter a price below 10,00,000')).toBeVisible();
    await dialog.getByLabel('Price').fill('65');
    await dialog.getByRole('button', { name: 'Extra hot', exact: true }).click();
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Butter naan saved');
    await expect(page.getByTestId('dish-row-butter-naan')).toContainText('Extra hot');
    await expect(page.getByTestId('dish-row-butter-naan')).toContainText('8 min');
    await expect(page.getByTestId('price-butter-naan')).toHaveText('₹65');
  });

  test('checks the form before saving: text errors, focus on the first problem, typed values kept', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await dialog.getByRole('tab', { name: 'ગુજરાતી' }).click();
    await dialog.getByLabel('Dish name').fill('પાણીપુરી');
    await dialog.getByLabel('Price').fill('abc');
    await dialog.getByTestId('dish-save').click();

    // The English name is the first problem, so its tab opens and its field is focused.
    await expect(dialog.getByRole('alert')).toContainText('Fix the fields marked below');
    await expect(dialog.getByRole('tab', { name: 'English' })).toHaveAttribute('aria-selected', 'true');
    await expect(dialog.getByLabel('Dish name')).toBeFocused();
    await expect(dialog.getByText('Enter the dish name in English')).toBeVisible();
    await expect(dialog.getByLabel('Dish name')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByText('Enter a price above 0, with up to 2 decimals')).toBeVisible();
    await shot(page, 'dish-errors', testInfo);

    // Values typed in other tabs and fields are still there.
    await expect(dialog.getByLabel('Price')).toHaveValue('abc');
    await dialog.getByRole('tab', { name: 'ગુજરાતી' }).click();
    await expect(dialog.getByLabel('Dish name')).toHaveValue('પાણીપુરી');
    await dialog.getByRole('tab', { name: 'English' }).click();

    await dialog.getByLabel('Dish name').fill('Pani puri');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByLabel('Price')).toBeFocused();
    for (const bad of ['0', '-5', '12.345', '1,5']) {
      await dialog.getByLabel('Price').fill(bad);
      await dialog.getByTestId('dish-save').click();
      await expect(dialog.getByText('Enter a price above 0, with up to 2 decimals'), `price ${bad}`).toBeVisible();
    }
    await dialog.getByLabel('Price').fill('12.5');
    await expect(dialog.getByText('Enter a price above 0, with up to 2 decimals')).toHaveCount(0);
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Pani puri added');
  });

  test('the editor is a real dialog: focus goes in and stays in, Escape closes it and focus returns', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const trigger = page.getByTestId('edit-dal-makhani');
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const inside = () => page.evaluate(() => !!document.activeElement?.closest('[data-testid="dish-editor"]'));
    expect(await inside()).toBe(true);
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      expect(await inside(), `Tab ${i + 1} stays inside the dialog`).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('deletes a dish only after a confirmation that names it', async ({ page, context }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('edit-masala-chaas').click();
    await page.getByRole('dialog', { name: 'Edit dish' }).getByTestId('dish-delete').click();
    const confirm = page.getByRole('alertdialog', { name: 'Delete Masala chaas?' });
    await expect(confirm).toBeVisible();
    await confirm.getByTestId('confirm-cancel').click();
    await expect(confirm).toHaveCount(0);
    await expect(page.getByTestId('dish-row-masala-chaas')).toBeVisible();

    await page.getByRole('dialog', { name: 'Edit dish' }).getByTestId('dish-delete').click();
    await page.getByRole('alertdialog', { name: 'Delete Masala chaas?' }).getByTestId('confirm-delete').click();
    await expect(page.getByTestId('snackbar')).toContainText('Masala chaas deleted');
    await expect(page.getByTestId('dish-row-masala-chaas')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // From the row's menu too.
    await page.getByTestId('more-sweet-lassi').click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('alertdialog', { name: 'Delete Sweet lassi?' }).getByTestId('confirm-delete').click();
    await expect(page.getByTestId('dish-row-sweet-lassi')).toHaveCount(0);

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-masala-chaas')).toHaveCount(0);
    await expect(guest.getByTestId('dish-sweet-lassi')).toHaveCount(0);
  });

  test('manages categories: rename, reorder, and delete with its dishes after a warning', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('manage-categories').click();
    const manager = page.getByRole('dialog', { name: 'Categories' });
    const order = () => manager.getByTestId('category-list').locator('li p:first-child').allTextContents();
    expect(await order()).toEqual(['Starters', 'Main course', 'Breads', 'Desserts', 'Drinks', 'Combos']);
    await shot(page, 'categories', testInfo);

    await manager.getByRole('button', { name: 'Move Drinks up' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('Drinks is now number 4');
    expect(await order()).toEqual(['Starters', 'Main course', 'Breads', 'Drinks', 'Desserts', 'Combos']);
    // Focus stays on the same arrow so the keyboard can keep moving it.
    await expect(manager.getByRole('button', { name: 'Move Drinks up' })).toBeFocused();
    await expect(manager.getByRole('button', { name: 'Move Starters up' })).toBeDisabled();
    await expect(manager.getByRole('button', { name: 'Move Combos down' })).toBeDisabled();

    await manager.getByRole('button', { name: 'Rename Breads' }).click();
    const editor = page.getByRole('dialog', { name: 'Rename category' });
    await expect(editor.getByLabel('Name in English')).toHaveValue('Breads');
    await editor.getByLabel('Name in English').fill('Naan and roti');
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Naan and roti saved');
    await expect(manager.getByTestId('category-list')).toContainText('Naan and roti');

    // Deleting a category deletes its dishes, and the dialog says so.
    await manager.getByRole('button', { name: 'Delete Desserts' }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Delete Desserts?' });
    await expect(confirm).toContainText('Its 1 dish is deleted with it');
    await confirm.getByTestId('confirm-delete').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Desserts deleted');
    await expect(confirm).toHaveCount(0);
    expect(await order()).toEqual(['Starters', 'Main course', 'Naan and roti', 'Drinks', 'Combos']);
    await manager.getByTestId('category-manager-done').click();
    await expect(page.getByTestId('dish-row-gulab-jamun')).toHaveCount(0);

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-gulab-jamun')).toHaveCount(0);
    await expect(guest.getByTestId('category-cat-desserts')).toHaveCount(0);
    // Each chip's text starts with its (decorative) check glyph when selected.
    const chips = (await guest.getByTestId('category-nav').getByRole('checkbox').allTextContents()).map((c) => c.replace(/^check/, ''));
    expect(chips).toEqual(['Starters', 'Main course', 'Naan and roti', 'Drinks', 'Combos']);
  });

  test('a category needs an English name', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('manage-categories').click();
    await page.getByTestId('category-add').click();
    const editor = page.getByRole('dialog', { name: 'Add category' });
    await editor.getByLabel('Name in हिन्दी').fill('चाट');
    await editor.getByTestId('category-save').click();
    await expect(editor.getByText('Enter the category name in English')).toBeVisible();
    await expect(editor.getByLabel('Name in English')).toBeFocused();
    await expect(editor.getByLabel('Name in हिन्दी')).toHaveValue('चाट');
  });
});

// ── Category icons ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The icon on a category's tab in the guest menu (docs/menu/guest-v2-spec.md): the owner's choice from 24, or "Automatic" (from the name). The category list shows the icon
// each category has now; the demo database is what the guest menu reads, so reading it back shows what a guest receives. The tests start from the seeded demo menu, whose six
// categories are all on Automatic.
test.describe('Category icons', () => {
  /** What each demo category's name gives while the owner has not chosen (src/lib/menu/category-icons.ts). */
  const AUTOMATIC = { 'cat-starters': 'tapas', 'cat-mains': 'dinner_dining', 'cat-breads': 'bakery_dining', 'cat-desserts': 'icecream', 'cat-drinks': 'local_bar', 'cat-combos': 'takeout_dining' } as const;
  const UNTOUCHED = Object.fromEntries(Object.keys(AUTOMATIC).map((id) => [id, 'absent']));

  /** The categories as stored (the same record the guest menu reads): `icon` is 'absent' when the category has no icon key at all. */
  const storedIcons = (page: Page) =>
    page.evaluate(() => {
      const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db') ?? 'null');
      return Object.fromEntries(db.menu.map((c: any) => [c.id, 'icon' in c ? c.icon : 'absent'])) as Record<string, string | null>;
    });

  /** The id of the one category a test added. */
  const addedId = async (page: Page) => {
    const ids = Object.keys(await storedIcons(page)).filter((id) => !(id in AUTOMATIC));
    expect(ids).toHaveLength(1);
    return ids[0];
  };

  /** The words a screen reader gets for an icon, in a language. */
  const nameOfIcon = (lang: Lang, icon: CategoryIcon) => adminCatalogMessages[lang].categoryIcon.names[icon];

  async function openManager(page: Page, lang?: Lang) {
    await openAdmin(page, '/admin/menu', lang);
    await page.getByTestId('manage-categories').click();
    const manager = page.getByRole('dialog', { name: adminCatalogMessages[lang ?? 'en'].category.manageTitle });
    await expect(manager.getByTestId('category-list')).toBeVisible();
    return manager;
  }

  /** The Icon field of the category form that is open on top of the manager. */
  async function openAddForm(page: Page) {
    await page.getByTestId('category-add').click();
    const field = page.getByTestId('category-icon-field');
    await expect(field).toBeVisible();
    return field;
  }

  test('the list shows the icon each category gets from its name, until the owner chooses one', async ({ page }, testInfo) => {
    const manager = await openManager(page);
    for (const [id, icon] of Object.entries(AUTOMATIC)) {
      const mark = manager.getByTestId(`category-row-icon-${id}`);
      await expect(mark, id).toHaveAttribute('data-icon', icon);
      await expect(mark, id).toHaveAttribute('data-icon-source', 'name');
    }
    // The glyph is decorative; a screen reader hears what it is in words.
    await expect(manager.getByTestId('category-row-cat-breads')).toContainText('Icon: Croissant');
    await expect(manager.getByTestId('category-row-cat-drinks')).toContainText('Icon: Cocktail glass');
    await shot(page, 'category-icons-list', testInfo);
  });

  test("choosing an icon: it is saved and listed, a rename keeps it, Automatic gives the name's icon back", async ({ page }, testInfo) => {
    const manager = await openManager(page);
    await manager.getByRole('button', { name: 'Rename Breads' }).click();
    const editor = page.getByRole('dialog', { name: 'Rename category' });
    const field = editor.getByTestId('category-icon-field');
    await expect(field.getByRole('radiogroup', { name: 'Icon' })).toBeVisible();
    await expect(field).toContainText("Shown on this category's tab in the guest menu.");
    // A category on Automatic starts there, and says which icon its name gives.
    const automatic = field.getByTestId('category-icon-auto');
    await expect(automatic).toHaveAttribute('aria-checked', 'true');
    await expect(automatic).toContainText('From the name: Croissant');
    await expect(field.getByTestId('category-icon-auto-preview')).toHaveAttribute('data-icon', 'bakery_dining');
    await expect(field.getByRole('radio', { checked: true })).toHaveCount(1);

    await field.getByRole('radio', { name: 'Cookie', exact: true }).click();
    await expect(field.getByTestId('category-icon-cookie')).toHaveAttribute('aria-checked', 'true');
    await expect(automatic).toHaveAttribute('aria-checked', 'false');
    await expect(field.getByRole('radio', { checked: true })).toHaveCount(1);
    await shot(page, 'category-icon-chosen', testInfo);
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Breads saved');
    await expect(editor).toHaveCount(0);

    const mark = manager.getByTestId('category-row-icon-cat-breads');
    await expect(mark).toHaveAttribute('data-icon', 'cookie');
    await expect(mark).toHaveAttribute('data-icon-source', 'chosen');
    await expect(manager.getByTestId('category-row-cat-breads')).toContainText('Icon: Cookie');
    expect(await storedIcons(page)).toEqual({ ...UNTOUCHED, 'cat-breads': 'cookie' });
    // The other categories did not change.
    await expect(manager.getByTestId('category-row-icon-cat-drinks')).toHaveAttribute('data-icon', 'local_bar');

    // The form opens on the icon that is stored; renaming without touching it keeps it.
    await manager.getByRole('button', { name: 'Rename Breads' }).click();
    await expect(editor.getByTestId('category-icon-cookie')).toHaveAttribute('aria-checked', 'true');
    await expect(editor.getByTestId('category-icon-auto')).toHaveAttribute('aria-checked', 'false');
    await editor.getByLabel('Name in English').fill('Naan and roti');
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Naan and roti saved');
    await expect(manager.getByTestId('category-row-icon-cat-breads')).toHaveAttribute('data-icon', 'cookie');
    expect((await storedIcons(page))['cat-breads']).toBe('cookie');

    // Automatic: the name's icon again, and the stored choice is cleared (null, not an icon).
    await manager.getByRole('button', { name: 'Rename Naan and roti' }).click();
    await editor.getByTestId('category-icon-auto').click();
    await expect(editor.getByTestId('category-icon-auto')).toHaveAttribute('aria-checked', 'true');
    await expect(editor.getByTestId('category-icon-cookie')).toHaveAttribute('aria-checked', 'false');
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Naan and roti saved');
    await expect(manager.getByTestId('category-row-icon-cat-breads')).toHaveAttribute('data-icon', 'bakery_dining');
    await expect(manager.getByTestId('category-row-icon-cat-breads')).toHaveAttribute('data-icon-source', 'name');
    expect((await storedIcons(page))['cat-breads']).toBeNull();
  });

  test('a new category with an icon of its own, and moving categories keeps every icon', async ({ page }) => {
    const manager = await openManager(page);
    const field = await openAddForm(page);
    const editor = page.getByRole('dialog', { name: 'Add category' });
    await editor.getByLabel('Name in English').fill('Chaat');
    await field.getByRole('radio', { name: 'Fruit', exact: true }).click();
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Chaat added');
    const id = await addedId(page);
    await expect(manager.getByTestId(`category-row-icon-${id}`)).toHaveAttribute('data-icon', 'nutrition');
    await expect(manager.getByTestId(`category-row-icon-${id}`)).toHaveAttribute('data-icon-source', 'chosen');
    expect((await storedIcons(page))[id]).toBe('nutrition');

    await manager.getByRole('button', { name: 'Move Chaat up' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('Chaat is now number 6');
    await manager.getByRole('button', { name: 'Move Drinks down' }).click();
    await expect(manager.getByTestId(`category-row-icon-${id}`)).toHaveAttribute('data-icon', 'nutrition');
    await expect(manager.getByTestId('category-row-icon-cat-drinks')).toHaveAttribute('data-icon', 'local_bar');
    expect((await storedIcons(page))[id]).toBe('nutrition');
  });

  test('Automatic follows the name as it is typed, in any language, and a new category left on Automatic is stored without a choice', async ({ page }, testInfo) => {
    const manager = await openManager(page);
    const field = await openAddForm(page);
    const editor = page.getByRole('dialog', { name: 'Add category' });
    const preview = field.getByTestId('category-icon-auto-preview');
    // No name yet: the fork and knife.
    await expect(preview).toHaveAttribute('data-icon', 'restaurant');
    await expect(field.getByTestId('category-icon-auto')).toContainText('From the name: Fork and knife');
    await editor.getByLabel('Name in English').fill('Soups');
    await expect(preview).toHaveAttribute('data-icon', 'soup_kitchen');
    await expect(field.getByTestId('category-icon-auto')).toContainText('From the name: Soup ladle');
    await editor.getByLabel('Name in English').fill('Pizza');
    await expect(preview).toHaveAttribute('data-icon', 'local_pizza');
    // A word in another language counts: the Hindi name alone says tea.
    await editor.getByLabel('Name in English').fill('');
    await editor.getByLabel('Name in हिन्दी').fill('चाय');
    await expect(preview).toHaveAttribute('data-icon', 'emoji_food_beverage');
    await editor.getByLabel('Name in हिन्दी').fill('');
    await editor.getByLabel('Name in ગુજરાતી').fill('સૂપ');
    await expect(preview).toHaveAttribute('data-icon', 'soup_kitchen');
    await editor.getByLabel('Name in ગુજરાતી').fill('');
    await editor.getByLabel('Name in English').fill('Zzz specials of the house');
    await expect(preview).toHaveAttribute('data-icon', 'brunch_dining');
    await editor.getByLabel('Name in English').fill('Soups');
    await expect(preview).toHaveAttribute('data-icon', 'soup_kitchen');
    await shot(page, 'category-icon-automatic', testInfo);

    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Soups added');
    const id = await addedId(page);
    await expect(manager.getByTestId(`category-row-icon-${id}`)).toHaveAttribute('data-icon', 'soup_kitchen');
    await expect(manager.getByTestId(`category-row-icon-${id}`)).toHaveAttribute('data-icon-source', 'name');
    expect((await storedIcons(page))[id]).toBe('absent');
  });

  test('Cancel changes nothing, and what was typed is kept while an icon is chosen', async ({ page }) => {
    const manager = await openManager(page);
    await manager.getByRole('button', { name: 'Rename Desserts' }).click();
    const editor = page.getByRole('dialog', { name: 'Rename category' });
    await editor.getByLabel('Name in English').fill('Sweet things');
    await editor.getByRole('radio', { name: 'Cake', exact: true }).click();
    await expect(editor.getByLabel('Name in English')).toHaveValue('Sweet things');
    await editor.getByTestId('category-cancel').click();
    await expect(editor).toHaveCount(0);
    await expect(manager.getByTestId('category-row-cat-desserts')).toContainText('Desserts');
    await expect(manager.getByTestId('category-row-icon-cat-desserts')).toHaveAttribute('data-icon', 'icecream');
    expect(await storedIcons(page)).toEqual(UNTOUCHED);
  });

  test('the icons are one group for the keyboard: one tab stop, the arrows choose, Home and End jump', async ({ page }) => {
    await openManager(page);
    const field = await openAddForm(page);
    await expect(field.getByRole('radio')).toHaveCount(1 + CATEGORY_ICONS.length);
    const stops = field.locator('[role="radio"][tabindex="0"]');
    await expect(stops).toHaveCount(1);
    await expect(stops).toHaveAttribute('data-testid', 'category-icon-auto');

    const auto = field.getByTestId('category-icon-auto');
    await auto.focus();
    await page.keyboard.press('ArrowRight');
    await expect(field.getByTestId('category-icon-restaurant')).toBeFocused();
    await expect(field.getByTestId('category-icon-restaurant')).toHaveAttribute('aria-checked', 'true');
    await expect(auto).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('ArrowDown');
    await expect(field.getByTestId('category-icon-restaurant_menu')).toBeFocused();
    await expect(field.getByTestId('category-icon-restaurant_menu')).toHaveAttribute('aria-checked', 'true');
    // The tab stop moved with the choice.
    await expect(stops).toHaveCount(1);
    await expect(stops).toHaveAttribute('data-testid', 'category-icon-restaurant_menu');
    await page.keyboard.press('End');
    await expect(field.getByTestId('category-icon-takeout_dining')).toBeFocused();
    await expect(field.getByTestId('category-icon-takeout_dining')).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(auto).toBeFocused();
    await expect(auto).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(field.getByTestId('category-icon-takeout_dining')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(auto).toBeFocused();
    await expect(field.getByRole('radio', { checked: true })).toHaveCount(1);
    // Escape still closes the form from inside the group.
    await page.keyboard.press('Escape');
    await expect(field).toHaveCount(0);
  });

  test('the category form of the dish editor is names only: no Icon field, and the new category stays on Automatic', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('add-dish').click();
    const dishDialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dishDialog).toBeVisible();
    // With categories on the menu, a new one is added from the foot of the category list (the button is for a menu that has none).
    await chooseOption(dishDialog, 'dish-category', { label: 'Add new category' });
    const editor = page.getByRole('dialog', { name: 'Add category' });
    await expect(editor).toBeVisible();
    await expect(page.getByTestId('category-icon-field')).toHaveCount(0);
    await editor.getByLabel('Name in English').fill('Rolls');
    await editor.getByTestId('category-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Category Rolls added');
    const id = await addedId(page);
    expect((await storedIcons(page))[id]).toBe('absent');
  });

  for (const lang of LANGUAGES) {
    test(`every icon is a named 44 px control and the form holds up in ${lang}`, async ({ page }, testInfo) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      const manager = await openManager(page, lang);
      const messages = adminCatalogMessages[lang].categoryIcon;
      // The list: the glyph and its sentence, in the person's language.
      await expect(manager.getByTestId('category-row-cat-breads')).toContainText(messages.rowLabel.replace('{icon}', nameOfIcon(lang, 'bakery_dining')));
      await expectLayoutHolds(page, `category list with icons ${lang}`);

      const field = await openAddForm(page);
      await expect(field.getByRole('radiogroup', { name: messages.label })).toBeVisible();
      await expect(field).toContainText(messages.hint);
      const automatic = field.getByTestId('category-icon-auto');
      await expect(automatic).toContainText(messages.automatic);
      expect((await automatic.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      for (const icon of CATEGORY_ICONS) {
        const button = field.getByTestId(`category-icon-${icon}`);
        await expect(button, icon).toHaveAttribute('aria-label', nameOfIcon(lang, icon));
        const box = (await button.boundingBox())!;
        expect(box.width, `${icon} width`).toBeGreaterThanOrEqual(44);
        expect(box.height, `${icon} height`).toBeGreaterThanOrEqual(44);
      }
      // Picking one says so, and the grid never runs past the dialog.
      await field.getByTestId('category-icon-local_bar').click();
      await expect(field.getByRole('radio', { name: nameOfIcon(lang, 'local_bar'), exact: true })).toHaveAttribute('aria-checked', 'true');
      await expectLayoutHolds(page, `category form with icons ${lang}`);
      await shot(page, `category-icons-${lang}`, testInfo);
      const frame = (await page.getByRole('dialog', { name: adminCatalogMessages[lang].category.addTitle }).boundingBox())!;
      for (const icon of CATEGORY_ICONS) {
        const box = (await field.getByTestId(`category-icon-${icon}`).boundingBox())!;
        expect(box.x, `${icon} starts inside the dialog`).toBeGreaterThanOrEqual(frame.x);
        expect(box.x + box.width, `${icon} ends inside the dialog`).toBeLessThanOrEqual(frame.x + frame.width);
      }
      expect(errors).toEqual([]);
    });

    test(`no serious accessibility violations in the category list and form in ${lang} (light and dark)`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const appearance of ['light', 'dark'] as const) {
        await setTheme(page, { appearance });
        await openAdmin(page, '/admin/menu', lang);
        await waitForMode(page, appearance);
        await page.getByTestId('manage-categories').click();
        await expect(page.getByTestId('category-list')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `category list ${lang} ${appearance}`).toEqual([]);
        await openAddForm(page);
        await settle(page);
        expect(await seriousViolations(page), `category form ${lang} ${appearance}`).toEqual([]);
        // The chosen state (a filled tile and a filled glyph) is the one most likely to fall short of the contrast rules.
        await page.getByTestId('category-icon-cake').click();
        await settle(page);
        expect(await seriousViolations(page), `category form with a chosen icon ${lang} ${appearance}`).toEqual([]);
      }
    });
  }
});

// ── Sizes, extras and tags ─────────────────────────────────────────────────────────────────────────────────────────────────────
// What the owner types in the dish form's "Sizes and extras" and "Tags" parts, and what is stored. The demo database is the stored copy
// the screens share, so reading it back shows exactly what a real restaurant's menu_items row would hold.
test.describe('Sizes, extras and tags', () => {
  /** The dish as stored in the demo database (the same record the guest menu reads). */
  const storedDish = (page: Page, name: string) =>
    page.evaluate((dishName) => {
      const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db') ?? 'null');
      return db.menu.flatMap((c: any) => c.items).find((i: any) => i.name.en === dishName) ?? null;
    }, name);

  /** Opens "Add dish" with a name (and a price) typed. */
  async function startDish(page: Page, name: string, price?: string) {
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Dish name').fill(name);
    if (price) await dialog.getByLabel('Price').fill(price);
    return dialog;
  }
  /** One choice row of one group card. */
  const choiceRow = (dialog: Locator, group: number, choice: number) => dialog.getByTestId(`opt-choice-${group}-${choice}`);

  test('sizes are typed as prices: the dish costs the cheapest, and the editor shows the same prices again', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Dal tadka');
    await expect(dialog.getByTestId('opt-empty')).toBeVisible();
    await dialog.getByTestId('opt-add-sizes').click();
    const sizes = dialog.getByTestId('opt-group-0');
    await expect(sizes).toHaveAttribute('data-mode', 'size');
    await expect(sizes.getByLabel('Group title')).toHaveValue('Size');
    await expect(sizes.getByLabel('Group title')).toBeFocused();
    // A dish has one size group, and sizes are always required, so there is no switch for it.
    await expect(dialog.getByTestId('opt-add-sizes')).toBeDisabled();
    await expect(sizes.getByRole('switch', { name: 'Required' })).toHaveCount(0);
    await expect(sizes).toContainText('Guests always pick a size.');

    // The quick picks fill the rows with the name in all three languages; a used pick is switched off.
    await sizes.getByTestId('opt-preset-0-half').click();
    await sizes.getByTestId('opt-preset-0-full').click();
    await expect(sizes.getByTestId('opt-preset-0-half')).toHaveClass(/Mui-disabled/);
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true })).toHaveValue('Half');
    await expect(choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true })).toHaveValue('Full');
    await choiceRow(dialog, 0, 0).getByLabel('Amount').fill('120');
    await choiceRow(dialog, 0, 1).getByLabel('Amount').fill('220');
    // The price of the dish is now the cheapest size, and cannot be typed over.
    await expect(dialog.getByLabel('Price')).toBeDisabled();
    await expect(dialog.getByLabel('Price')).toHaveValue('120');
    await shot(page, 'dish-sizes', testInfo);
    await dialog.getByTestId('dish-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Dal tadka added');
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Dal tadka' });
    await expect(row.getByTestId(/^price-/).first()).toHaveText('₹120');
    await expect(row.getByTestId('row-options')).toContainText('2 options');
    // Stored: the price is the cheapest size and each size holds what it adds; the owner never typed a delta.
    const stored = await storedDish(page, 'Dal tadka');
    expect(stored.price).toBe(120);
    expect(stored.options).toHaveLength(1);
    expect([stored.options[0].kind, stored.options[0].min, stored.options[0].max]).toEqual(['single', 1, 1]);
    expect(stored.options[0].choices.map((c: any) => [c.name.en, c.name.hi, c.name.gu, c.delta, c.available])).toEqual([
      ['Half', 'आधा', 'અડધો', 0, true],
      ['Full', 'पूरा', 'પૂરો', 100, true],
    ]);

    // Reopened, the sizes read as prices again, and the size group cannot be added twice.
    await row.getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(edit.getByTestId('opt-group-0')).toHaveAttribute('data-mode', 'size');
    await expect(choiceRow(edit, 0, 0).getByLabel('Amount')).toHaveValue('120');
    await expect(choiceRow(edit, 0, 1).getByLabel('Amount')).toHaveValue('220');
    await expect(edit.getByLabel('Price')).toBeDisabled();
    await expect(edit.getByTestId('opt-add-sizes')).toBeDisabled();

    // Change both prices: the cheapest is the new dish price and the difference is kept.
    await choiceRow(edit, 0, 0).getByLabel('Amount').fill('150');
    await choiceRow(edit, 0, 1).getByLabel('Amount').fill('250');
    await expect(edit.getByLabel('Price')).toHaveValue('150');
    await edit.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Dal tadka saved');
    await expect(row.getByTestId(/^price-/).first()).toHaveText('₹150');
    const changed = await storedDish(page, 'Dal tadka');
    expect([changed.price, ...changed.options[0].choices.map((c: any) => c.delta)]).toEqual([150, 0, 100]);

    // Taking the sizes away gives the price field back, holding the cheapest size it had.
    await row.getByTestId(/^edit-/).click();
    const again = page.getByRole('dialog', { name: 'Edit dish' });
    await again.getByTestId('opt-group-remove-0').click();
    await expect(again.getByTestId('opt-empty')).toBeVisible();
    await expect(again.getByLabel('Price')).toBeEnabled();
    await expect(again.getByLabel('Price')).toHaveValue('150');
    await again.getByTestId('dish-save').click();
    await expect(row.getByTestId('row-options')).toHaveCount(0);
    expect(await storedDish(page, 'Dal tadka')).toMatchObject({ price: 150, options: [] });
  });

  test('extras: quick picks bring their Hindi and Gujarati names, amounts are added to the price, and a limit, a default and a sold-out choice are kept', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Burger', '150');
    await dialog.getByTestId('opt-add-extras').click();
    const extras = dialog.getByTestId('opt-group-0');
    await expect(extras).toHaveAttribute('data-mode', 'extra');
    await expect(extras.getByLabel('Group title')).toHaveValue('Extras');
    // The price field stays the owner's: extras add to it.
    await expect(dialog.getByLabel('Price')).toBeEnabled();

    await extras.getByTestId('opt-preset-0-extra_butter').click();
    await extras.getByTestId('opt-preset-0-extra_cheese').click();
    await extras.getByTestId('opt-preset-0-extra_gravy').click();
    await choiceRow(dialog, 0, 0).getByLabel('Extra amount').fill('10');
    await choiceRow(dialog, 0, 1).getByLabel('Extra amount').fill('20.50');
    await choiceRow(dialog, 0, 2).getByLabel('Extra amount').fill('5');

    // Optional to begin with, and the rule is said in words as it changes.
    const required = extras.getByRole('switch', { name: 'Required' });
    await expect(required).not.toBeChecked();
    await expect(extras).toContainText('Guests may choose any number.');
    await extras.getByLabel('Most they can pick').fill('2');
    await expect(extras).toContainText('Guests may choose up to 2.');
    await required.click();
    await expect(required).toBeChecked();
    await expect(extras).toContainText('Guests choose 1 to 2.');

    // One choice pre-selected, one sold out.
    await choiceRow(dialog, 0, 0).getByRole('checkbox', { name: 'Pre-selected' }).check();
    await choiceRow(dialog, 0, 2).getByRole('switch', { name: 'Available' }).click();
    await expect(choiceRow(dialog, 0, 2)).toContainText('Sold out. Guests see it but cannot pick it.');

    // Hindi and Gujarati are one tap away and already filled in by the quick picks.
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name in हिन्दी')).toHaveCount(0);
    await extras.getByTestId('opt-languages-0').click();
    await expect(extras.getByTestId('opt-languages-0')).toHaveAttribute('aria-expanded', 'true');
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name in हिन्दी')).toHaveValue('अतिरिक्त मक्खन');
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name in ગુજરાતી')).toHaveValue('વધારાનું માખણ');
    await dialog.getByTestId('dish-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Burger added');
    const stored = await storedDish(page, 'Burger');
    expect(stored.price).toBe(150);
    const group = stored.options[0];
    expect([group.kind, group.min, group.max, group.name.en]).toEqual(['multi', 1, 2, 'Extras']);
    expect(group.choices.map((c: any) => [c.name.en, c.delta, c.available, c.isDefault === true])).toEqual([
      ['Extra butter', 10, true, true],
      ['Extra cheese', 20.5, true, false],
      ['Extra gravy', 5, false, false],
    ]);
    expect(group.choices[0].name).toEqual({ en: 'Extra butter', hi: 'अतिरिक्त मक्खन', gu: 'વધારાનું માખણ' });
    await expect(page.getByTestId(/^dish-row-/).filter({ hasText: 'Burger' }).getByTestId('row-options')).toContainText('3 options');
  });

  test('the thali template makes two required "choose one" groups to rename, and a tag marks the dish', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Veg thali', '220');
    await dialog.getByTestId('opt-thali').click();
    const sabzi = dialog.getByTestId('opt-group-0');
    const dal = dialog.getByTestId('opt-group-1');
    await expect(sabzi.getByLabel('Group title')).toHaveValue('Choose sabzi');
    await expect(dal.getByLabel('Group title')).toHaveValue('Choose dal/kadhi');
    for (const card of [sabzi, dal]) {
      await expect(card).toHaveAttribute('data-mode', 'choose');
      await expect(card.getByRole('switch', { name: 'Required' })).toBeChecked();
      await expect(card).toContainText('Guests choose 1.');
    }

    // The template has no choices yet, so it cannot be saved as it is.
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByTestId('opt-problems')).toContainText('Every group needs from 1 to 24 choices.');

    await sabzi.getByLabel('Group title').fill('Choose your sabzi');
    await choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true }).fill('Paneer sabzi');
    await choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true }).fill('Mixed veg');
    await choiceRow(dialog, 1, 0).getByLabel('Name', { exact: true }).fill('Dal tadka');
    await choiceRow(dialog, 1, 1).getByLabel('Name', { exact: true }).fill('Kadhi');
    await dialog.getByTestId('tag-thali').click();
    await dialog.getByTestId('dish-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Veg thali added');
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Veg thali' });
    await expect(row.getByTestId('row-badge-thali')).toHaveText('Thali');
    await expect(row.getByTestId('row-options')).toContainText('4 options');
    const stored = await storedDish(page, 'Veg thali');
    expect(stored.price).toBe(220);
    expect(stored.badges).toEqual(['thali']);
    expect(stored.options.map((g: any) => [g.name.en, g.kind, g.min, g.max, g.choices.map((c: any) => [c.name.en, c.delta])])).toEqual([
      ['Choose your sabzi', 'single', 1, 1, [['Paneer sabzi', 0], ['Mixed veg', 0]]],
      ['Choose dal/kadhi', 'single', 1, 1, [['Dal tadka', 0], ['Kadhi', 0]]],
    ]);
    // The titles came with their Hindi and Gujarati.
    expect(stored.options[1].name).toEqual({ en: 'Choose dal/kadhi', hi: 'दाल/कढ़ी चुनें', gu: 'દાળ/કઢી પસંદ કરો' });
  });

  test('"choose one" groups: quick picks come in sets, and the owner can reorder and remove choices', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Combo meal', '180');
    await dialog.getByTestId('opt-add-choose').click();
    const group = dialog.getByTestId('opt-group-0');
    await expect(group.getByLabel('Group title')).toHaveValue('');
    await group.getByLabel('Group title').fill('Choose your bread');
    // The sets are chips; a set shows its picks only once it is chosen.
    await expect(group.getByTestId('opt-preset-0-naan')).toHaveCount(0);
    await group.getByTestId('opt-set-0-bread-rice').click();
    await group.getByTestId('opt-preset-0-plain_roti').click();
    await group.getByTestId('opt-preset-0-naan').click();
    await group.getByTestId('opt-preset-0-butter_naan').click();
    await choiceRow(dialog, 0, 1).getByLabel('Extra amount').fill('20');
    await choiceRow(dialog, 0, 2).getByLabel('Extra amount').fill('30');
    // Move Butter naan up above Naan, then remove Plain roti.
    await dialog.getByTestId('opt-choice-up-0-2').click();
    await expect(choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true })).toHaveValue('Butter naan');
    await expect(dialog.getByTestId('opt-choice-up-0-0')).toBeDisabled();
    await dialog.getByTestId('opt-choice-remove-0-0').click();
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true })).toHaveValue('Butter naan');
    await expect(choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true })).toHaveValue('Naan');
    // Pre-selecting one choice of a single group clears the other.
    await choiceRow(dialog, 0, 0).getByRole('checkbox', { name: 'Pre-selected' }).check();
    await choiceRow(dialog, 0, 1).getByRole('checkbox', { name: 'Pre-selected' }).check();
    await expect(choiceRow(dialog, 0, 0).getByRole('checkbox', { name: 'Pre-selected' })).not.toBeChecked();
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Combo meal added');
    const stored = await storedDish(page, 'Combo meal');
    expect(stored.options[0].choices.map((c: any) => [c.name.en, c.delta, c.isDefault === true])).toEqual([
      ['Butter naan', 30, false],
      ['Naan', 20, true],
    ]);
  });

  test('what is wrong with the sizes and extras is said in plain sentences, and the first box to fix is focused', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Test dish', '50');
    await dialog.getByTestId('opt-add-choose').click(); // its title is empty on purpose
    const group = dialog.getByTestId('opt-group-0');
    await choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true }).fill('Roti');
    await choiceRow(dialog, 0, 0).getByLabel('Extra amount').fill('abc');
    await dialog.getByTestId('dish-save').click();

    const problems = dialog.getByTestId('opt-problems');
    await expect(problems).toContainText('Give every group a title in English, up to 60 characters.');
    await expect(problems).toContainText('Every amount must be from 0 to 10,000, with up to 2 decimals.');
    // The form-level alert is still the one alert, and the first box to fix has the keyboard.
    await expect(dialog.getByRole('alert')).toContainText('Fix the fields marked below');
    await expect(group.getByLabel('Group title')).toBeFocused();
    await expect(group.getByLabel('Group title')).toHaveAttribute('aria-invalid', 'true');
    await expect(group.getByText('Enter a name in English')).toBeVisible();
    await expect(choiceRow(dialog, 0, 0).getByLabel('Extra amount')).toHaveAttribute('aria-invalid', 'true');
    await expect(choiceRow(dialog, 0, 0).getByText('Enter an amount from 0 to 10,000, with up to 2 decimals')).toBeVisible();
    await shot(page, 'dish-option-errors', testInfo);

    // What was typed is kept. A second choice with an amount and no name is its own sentence.
    await expect(choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true })).toHaveValue('Roti');
    await group.getByLabel('Group title').fill('Choose your bread');
    await choiceRow(dialog, 0, 0).getByLabel('Extra amount').fill('');
    await group.getByTestId('opt-add-choice-0').click();
    await choiceRow(dialog, 0, 1).getByLabel('Extra amount').fill('5');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByTestId('opt-problems')).toContainText('Give every choice a name in English, up to 60 characters.');
    await expect(dialog.getByTestId('opt-problems')).not.toContainText('Give every group a title');
    await expect(choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true })).toBeFocused();

    await choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true }).fill('Naan');
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Test dish added');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a sizes price must be a price, and the numbers of a group are checked: no size price, too many groups', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Size check');
    await dialog.getByTestId('opt-add-sizes').click();
    await choiceRow(dialog, 0, 0).getByLabel('Name', { exact: true }).fill('Half');
    await choiceRow(dialog, 0, 0).getByLabel('Amount').fill('100');
    await choiceRow(dialog, 0, 1).getByLabel('Name', { exact: true }).fill('Full');
    await dialog.getByTestId('dish-save').click();
    await expect(dialog.getByTestId('opt-problems')).toContainText('Enter a price above 0 for every size, with up to 2 decimals.');
    await expect(choiceRow(dialog, 0, 1).getByLabel('Amount')).toHaveAttribute('aria-invalid', 'true');
    await expect(choiceRow(dialog, 0, 1).getByLabel('Amount')).toBeFocused();
    await choiceRow(dialog, 0, 1).getByLabel('Amount').fill('0');
    await dialog.getByTestId('dish-save').click();
    await expect(choiceRow(dialog, 0, 1).getByLabel('Amount')).toHaveAttribute('aria-invalid', 'true');

    // Eight groups is the most: the buttons that add more are switched off, and the template needs room for two.
    await choiceRow(dialog, 0, 1).getByLabel('Amount').fill('180');
    for (let i = 0; i < 7; i++) await dialog.getByTestId('opt-add-extras').click();
    await expect(dialog.getByTestId('opt-group-7')).toBeVisible();
    await expect(dialog.getByTestId('opt-add-extras')).toBeDisabled();
    await expect(dialog.getByTestId('opt-add-choose')).toBeDisabled();
    await expect(dialog.getByTestId('opt-thali')).toBeDisabled();
    await expect(dialog.getByTestId('opt-limit-note')).toContainText('A dish can have up to 8 groups.');
  });

  test('tags: up to three, shown on the row, kept when reopened; Popular is still its own switch', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Tag test', '99');
    const tag = (name: string) => dialog.getByTestId(`tag-${name}`);
    for (const badge of ['best_seller', 'must_try', 'new']) await tag(badge).click();
    for (const badge of ['best_seller', 'must_try', 'new']) await expect(tag(badge)).toHaveAttribute('aria-checked', 'true');
    // Three is the most: the rest are switched off, and a line says why.
    await expect(tag('thali')).toHaveAttribute('aria-disabled', 'true');
    await expect(dialog.getByTestId('tags-full')).toContainText('You have chosen 3');
    await tag('must_try').click();
    await expect(tag('thali')).not.toHaveAttribute('aria-disabled', 'true');
    await expect(dialog.getByTestId('tags-full')).toHaveCount(0);
    await tag('chef_special').click();
    await dialog.getByRole('switch', { name: 'Popular' }).click();
    await dialog.getByTestId('dish-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Tag test added');
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Tag test' });
    await expect(row.getByTestId('row-badge-best_seller')).toContainText('Best seller');
    await expect(row.getByTestId('row-badge-chef_special')).toContainText("Chef's special");
    await expect(row.getByTestId('row-badge-new')).toContainText('New');
    await expect(row.getByTestId('row-badge-must_try')).toHaveCount(0);
    await expect(row).toContainText('Popular');
    const stored = await storedDish(page, 'Tag test');
    expect(stored.badges).toEqual(['best_seller', 'new', 'chef_special']);
    expect(stored.isPopular).toBe(true);

    await row.getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(edit.getByTestId('tag-best_seller')).toHaveAttribute('aria-checked', 'true');
    await expect(edit.getByTestId('tag-must_try')).toHaveAttribute('aria-checked', 'false');
    await expect(edit.getByRole('switch', { name: 'Popular' })).toBeChecked();
    // Clearing every tag saves an empty list.
    for (const badge of ['best_seller', 'new', 'chef_special']) await edit.getByTestId(`tag-${badge}`).click();
    await edit.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Tag test saved');
    await expect(row.locator('[data-testid^="row-badge-"]')).toHaveCount(0);
    expect((await storedDish(page, 'Tag test')).badges).toEqual([]);
  });

  test('copies sizes and extras to a whole category in one step; each dish keeps its own price', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const before = await storedDish(page, 'Butter naan');
    const dialog = await startDish(page, 'Copy source', '100');
    await dialog.getByTestId('opt-add-sizes').click();
    // A new size group starts from the price already typed.
    await expect(choiceRow(dialog, 0, 0).getByLabel('Amount')).toHaveValue('100');
    await dialog.getByTestId('opt-preset-0-half').click();
    await dialog.getByTestId('opt-preset-0-full').click();
    await choiceRow(dialog, 0, 1).getByLabel('Amount').fill('150');

    await dialog.getByTestId('opt-copy').click();
    const copy = page.getByRole('dialog', { name: 'Copy sizes and extras' });
    await expect(copy).toBeVisible();
    await expect(copy.getByTestId('copy-sizes-note')).toContainText('Each dish keeps its own price');
    await expect(copy.getByTestId('copy-confirm')).toBeDisabled();
    await expect(copy.getByTestId('copy-confirm')).toContainText('Choose dishes');
    // A whole category at once, or dish by dish.
    await copy.getByTestId('copy-pick-category-cat-breads').getByRole('checkbox').check();
    await expect(copy.getByTestId('copy-pick-butter-naan').getByRole('checkbox')).toBeChecked();
    await expect(copy.getByTestId('copy-pick-garlic-naan').getByRole('checkbox')).toBeChecked();
    await expect(copy.getByTestId('copy-confirm')).toContainText('Copy to 2 dishes');
    await copy.getByTestId('copy-pick-garlic-naan').getByRole('checkbox').uncheck();
    await expect(copy.getByTestId('copy-confirm')).toContainText('Copy to 1 dish');
    await copy.getByTestId('copy-pick-garlic-naan').getByRole('checkbox').check();
    await copy.getByTestId('copy-confirm').click();
    await expect(copy).toHaveCount(0);
    await expect(page.getByTestId('snackbar')).toContainText('Sizes and extras copied to 2 dishes');

    // The dish being edited is still open and unsaved: Save adds it.
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Copy source added');
    for (const id of ['butter-naan', 'garlic-naan']) await expect(page.getByTestId(`dish-row-${id}`).getByTestId('row-options')).toContainText('2 options');
    const source = await storedDish(page, 'Copy source');
    const butter = await storedDish(page, 'Butter naan');
    const garlic = await storedDish(page, 'Garlic naan');
    expect(butter.options).toEqual(source.options);
    expect(garlic.options).toEqual(source.options);
    expect(source.price).toBe(100);
    // Nothing else about the copied-to dishes changed, least of all their price.
    expect(butter.price).toBe(before.price);
    expect(butter.name).toEqual(before.name);

    // A dish that already has options says so in the picker, and a menu without other dishes says that.
    await page.getByTestId(`edit-${source.id}`).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await edit.getByTestId('opt-copy').click();
    const again = page.getByRole('dialog', { name: 'Copy sizes and extras' });
    await expect(again.getByTestId('copy-pick-butter-naan').locator('xpath=ancestor::li[1]')).toContainText('2 options now');
    await expect(again.getByTestId(`copy-pick-${source.id}`)).toHaveCount(0);
  });

  test('the sizes and extras copy button waits until they are valid', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Copy blocked', '60');
    await expect(dialog.getByTestId('opt-copy')).toHaveCount(0);
    await dialog.getByTestId('opt-add-extras').click();
    await dialog.getByTestId('opt-copy').click();
    await expect(page.getByRole('dialog', { name: 'Copy sizes and extras' })).toHaveCount(0);
    await expect(dialog.getByTestId('opt-problems')).toBeVisible();
  });

  test('the activity log says in a sentence what changed in the sizes, extras and tags', () => {
    const base: DescribeBase = {
      t: (key, vars) => `${key}${vars ? ` ${JSON.stringify(vars)}` : ''}`,
      currency: (n) => `₹${n}`,
      date: (iso) => iso,
      list: (items) => items.join(' and '),
    };
    const entry = (changes: Record<string, unknown>) =>
      ({ id: '1', at: '2026-12-01T10:00:00.000Z', actor: null, action: 'update', entity: 'menu_items', entityId: null, changes: { _label: 'Burger', ...changes } }) as Parameters<typeof describeEntry>[0];
    const group = { id: 'size0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'half0001', name: { en: 'Half' }, delta: 0, available: true }] };
    const say = (changes: Record<string, unknown>) => describeEntry(entry(changes), base, 'Asha');

    expect(say({ options: { from: [], to: [group] } }).text).toContain('adminCatalog.activity.optionsAdded');
    expect(say({ options: { from: [group], to: [] } }).text).toContain('adminCatalog.activity.optionsRemoved');
    expect(say({ options: { from: [group], to: [group, group] } }).text).toContain('adminCatalog.activity.optionsChanged');
    // A sentence about the dish, never the JSON of the groups.
    expect(say({ options: { from: [], to: [group] } }).text).not.toContain('half0001');
    expect(say({ options: { from: [], to: [group] } }).text).toContain('"label":"Burger"');
    const tags = say({ badges: { from: [], to: ['best_seller', 'new'] } }).text;
    expect(tags).toContain('adminCatalog.activity.tagsSet');
    expect(tags).toContain('menu.badges.bestSeller and menu.badges.new');
    expect(say({ badges: { from: ['new'], to: [] } }).text).toContain('adminCatalog.activity.tagsCleared');
    // Several things at once name them in words.
    const both = say({ price: { from: 100, to: 120 }, options: { from: [], to: [group] }, badges: { from: [], to: ['new'] } }).text;
    expect(both).toContain('adminOrders.activity.s.dishFields');
    expect(both).toContain('adminCatalog.activity.fieldOptions');
    expect(both).toContain('adminCatalog.activity.fieldBadges');
    // An odd value never breaks it.
    expect(say({ options: { from: null, to: 'x' } }).text.length).toBeGreaterThan(0);
    expect(say({ badges: { from: null, to: [1, 'nope', null] } }).text).toContain('adminCatalog.activity.tagsCleared');
  });
});

// ── Combos made of the menu's own dishes ──────────────────────────────────────────────────────────────────────────────────────────
// docs/menu/combo-spec.md: a combo is a dish whose parts are LINKS to dishes already on the menu, picked from a list and never typed, so there is no "burger" and "barger".
// What the owner picks and sets here is what a restaurant's menu_items row would hold: the demo database is that stored copy. The showcase combo the demo ships with
// (`lunch-combo`, see DEMO_DISHES above) is what the specs that open an existing combo read; the specs that build one start from plain dishes.
test.describe('Combos made of the menu\'s own dishes', () => {
  /** The dish as stored in the demo database (the same record the guest menu reads). */
  const stored = (page: Page, id: string) =>
    page.evaluate((dishId) => {
      const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db') ?? 'null');
      return db.menu.flatMap((c: any) => c.items).find((i: any) => i.id === dishId) ?? null;
    }, id);
  const storedNamed = (page: Page, name: string) =>
    page.evaluate((dishName) => {
      const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db') ?? 'null');
      return db.menu.flatMap((c: any) => c.items).find((i: any) => i.name.en === dishName) ?? null;
    }, name);

  async function startDish(page: Page, name: string, price: string) {
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Dish name').fill(name);
    await dialog.getByLabel('Price').fill(price);
    return dialog;
  }

  /** Opens the dish picker with one of the three buttons, ticks these dishes and confirms. Returns nothing: the editor shows what was made. */
  async function pickDishes(page: Page, button: string, title: string, ids: string[]) {
    await page.getByRole('dialog', { name: /^(Add|Edit|Duplicate) dish$/ }).getByTestId(button).click();
    const picker = page.getByRole('dialog', { name: title });
    await expect(picker).toBeVisible();
    for (const id of ids) await picker.getByTestId(`combo-pick-${id}`).getByRole('checkbox').check();
    await picker.getByTestId('combo-pick-confirm').click();
    await expect(picker).toHaveCount(0);
  }

  const editorOf = (page: Page) => page.getByRole('dialog', { name: /^(Add|Edit|Duplicate) dish$/ });

  test('"Show on the menu" is kept, the row says when a dish is off the menu, and the guest menu leaves it out', async ({ page, context }) => {
    await openAdmin(page, '/admin/menu');
    // The papad that only the showcase combo uses is kept off the menu: the row says so, in words, and the combo row says what it is made of.
    await expect(page.getByTestId('dish-row-papad')).toContainText('Not on the menu');
    await expect(page.getByTestId('dish-row-papad').getByTestId('row-unlisted')).toBeVisible();
    await expect(page.getByTestId('dish-row-dal-makhani').getByTestId('row-unlisted')).toHaveCount(0);
    await expect(page.getByTestId('dish-row-lunch-combo').getByTestId('row-combo')).toContainText('Combo, 5 parts');
    // A combo's dishes are parts, not options.
    await expect(page.getByTestId('dish-row-lunch-combo').getByTestId('row-options')).toHaveCount(0);

    await page.getByTestId('edit-papad').click();
    const papad = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(papad.getByRole('switch', { name: 'Show on the menu' })).not.toBeChecked();
    await expect(papad).toContainText('It can still be part of a combo.');
    await papad.getByRole('switch', { name: 'Show on the menu' }).click();
    await papad.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Papad saved');
    await expect(page.getByTestId('dish-row-papad').getByTestId('row-unlisted')).toHaveCount(0);
    expect((await stored(page, 'papad')).isListed).toBe(true);

    // And the other way: Dal makhani off the menu is still a dish of the menu list, still part of the combo, and not on the guest menu.
    await page.getByTestId('edit-dal-makhani').click();
    const dal = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(dal.getByRole('switch', { name: 'Show on the menu' })).toBeChecked();
    await dal.getByRole('switch', { name: 'Show on the menu' }).click();
    await dal.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Dal makhani saved');
    await expect(page.getByTestId('dish-row-dal-makhani')).toContainText('Not on the menu');
    expect((await stored(page, 'dal-makhani')).isListed).toBe(false);
    // A price edit sends the whole dish: it must not put the dish back on the menu.
    await page.getByTestId('price-dal-makhani').click();
    await page.getByTestId('price-input-dal-makhani').fill('250');
    await page.getByTestId('price-input-dal-makhani').press('Enter');
    await expect(page.getByTestId('price-dal-makhani')).toHaveText('₹250');
    expect((await stored(page, 'dal-makhani')).isListed).toBe(false);

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-dal-makhani')).toHaveCount(0);
    await expect(guest.getByTestId('dish-paneer-tikka')).toBeVisible();
  });

  test('builds a combo from dishes on the menu: included with a count, a "choose one of" with a charge and a default, optional dishes; saved as links', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Naan meal', '199');
    await expect(dialog.getByTestId('combo-empty')).toBeVisible();
    await expect(dialog.getByTestId('combo-used-by')).toHaveCount(0);

    // Included: the list is the menu's own dishes, grouped by category, each with its price and what to know about it.
    await dialog.getByTestId('combo-add-included').click();
    const picker = page.getByRole('dialog', { name: 'Pick the included dishes' });
    await expect(picker).toBeVisible();
    await expect(picker.getByTestId('combo-pick-butter-naan')).toContainText('₹60');
    await expect(picker.getByTestId('combo-pick-butter-naan').locator('[data-dietary="veg"]')).toBeVisible();
    await expect(picker.getByTestId('combo-pick-lunch-combo')).toHaveCount(0); // a combo cannot be a part of a combo
    await expect(picker).toContainText('Combos cannot go inside other combos');
    await expect(picker.getByTestId('combo-pick-papad')).toContainText('Not on the menu');
    await expect(picker.getByTestId('combo-pick-fish-tikka')).toContainText('Sold out');
    await expect(picker.getByTestId('combo-pick-veg-biryani')).toContainText('Its own sizes and extras are ignored in a combo');
    await expect(picker.getByTestId('combo-pick-paneer-butter-masala')).toContainText('Its own sizes and extras are ignored in a combo');
    await expect(picker.getByTestId('combo-pick-butter-naan')).not.toContainText('ignored');
    await expect(picker.getByTestId('combo-pick-count')).toHaveText('No dishes picked yet');
    await expect(picker.getByTestId('combo-pick-confirm')).toBeDisabled();
    // A search narrows the list; a pick survives it.
    await picker.getByLabel('Search dishes').fill('naan');
    await expect(picker.getByTestId('combo-pick-garlic-naan')).toBeVisible();
    await expect(picker.getByTestId('combo-pick-dal-makhani')).toHaveCount(0);
    await picker.getByLabel('Search dishes').fill('zzzz');
    await expect(picker.getByTestId('combo-pick-empty')).toHaveText('No matches');
    await picker.getByLabel('Search dishes').fill('naan');
    await picker.getByTestId('combo-pick-butter-naan').getByRole('checkbox').check();
    await expect(picker.getByTestId('combo-pick-count')).toHaveText('1 picked');
    await expect(picker.getByTestId('combo-pick-confirm')).toHaveText('Add 1 dish');
    await shot(page, 'combo-picker', testInfo);
    await picker.getByTestId('combo-pick-confirm').click();
    await expect(picker).toHaveCount(0);

    const included = dialog.getByTestId('combo-group-0');
    await expect(included).toHaveAttribute('data-mode', 'included');
    await expect(included.getByTestId('combo-name-0-0')).toHaveText('Butter naan');
    await expect(included.getByLabel('How many')).toHaveValue('1');
    await included.getByLabel('How many').fill('2');

    // Choose one of: at least two dishes, the owner names the group, one dish costs more, one is pre-selected.
    await dialog.getByTestId('combo-add-choose').click();
    const choose = page.getByRole('dialog', { name: 'Pick the dishes to choose from' });
    await choose.getByTestId('combo-pick-hara-bhara-kebab').getByRole('checkbox').check();
    await expect(choose.getByTestId('combo-pick-confirm')).toBeDisabled();
    await expect(choose).toContainText('Pick at least 2 dishes.');
    await choose.getByTestId('combo-pick-paneer-tikka').getByRole('checkbox').check();
    await choose.getByTestId('combo-pick-confirm').click();
    const starter = dialog.getByTestId('combo-group-1');
    await expect(starter).toHaveAttribute('data-mode', 'choose');
    await starter.getByLabel('Group name').fill('Starter');
    await expect(starter.getByTestId('combo-name-1-0')).toHaveText('Hara bhara kebab');
    await expect(starter.getByTestId('combo-name-1-1')).toHaveText('Paneer tikka');
    await starter.getByTestId('combo-choice-1-1').getByLabel('Extra charge').fill('40');
    await starter.getByTestId('combo-choice-1-0').getByRole('checkbox', { name: 'Pre-selected' }).check();
    await starter.getByTestId('combo-choice-1-1').getByRole('checkbox', { name: 'Pre-selected' }).check();
    await expect(starter.getByTestId('combo-choice-1-0').getByRole('checkbox', { name: 'Pre-selected' })).not.toBeChecked();
    await starter.getByTestId('combo-choice-1-0').getByRole('checkbox', { name: 'Pre-selected' }).check();

    // Optional dishes: named "Add-ons" to begin with, renamed, with a dish removed and put back from the list.
    await pickDishes(page, 'combo-add-optional', 'Pick the optional dishes', ['masala-chaas', 'sweet-lassi']);
    const addons = dialog.getByTestId('combo-group-2');
    await expect(addons).toHaveAttribute('data-mode', 'optional');
    await expect(addons.getByLabel('Group name')).toHaveValue('Add-ons');
    await expect(addons.getByTestId('combo-choices-2').getByRole('listitem')).toHaveCount(2);
    await addons.getByTestId('combo-choice-remove-2-1').click();
    await expect(addons.getByTestId('combo-choices-2').getByRole('listitem')).toHaveCount(1);
    await addons.getByTestId('combo-add-dishes-2').click();
    const more = page.getByRole('dialog', { name: 'Pick the optional dishes' });
    await expect(more.getByTestId('combo-pick-masala-chaas')).toContainText('Already in the combo');
    await expect(more.getByTestId('combo-pick-masala-chaas').getByRole('checkbox')).toBeDisabled();
    await more.getByTestId('combo-pick-sweet-lassi').getByRole('checkbox').check();
    await more.getByTestId('combo-pick-confirm').click();
    await expect(addons.getByTestId('combo-name-2-1')).toHaveText('Sweet lassi');
    await addons.getByTestId('combo-choice-2-1').getByLabel('Extra charge').fill('10');
    await shot(page, 'combo-editor', testInfo);

    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Naan meal added');
    const saved = await storedNamed(page, 'Naan meal');
    expect(saved.price).toBe(199);
    const [g0, g1, g2] = saved.options;
    // An included dish: required, single, pre-selected, with its count; named "Included".
    expect([g0.kind, g0.min, g0.max, g0.choices.length, g0.choices[0].itemId, g0.choices[0].qty, g0.choices[0].isDefault, g0.choices[0].delta]).toEqual(['single', 1, 1, 1, 'butter-naan', 2, true, 0]);
    expect(g0.name).toEqual({ en: 'Included', hi: 'शामिल', gu: 'સામેલ' });
    // The choice's name is only a cache of the dish's own names, in all three languages.
    expect(g0.choices[0].name).toEqual({ en: 'Butter naan', hi: 'बटर नान', gu: 'બટર નાન' });
    // A "choose one of" group: a required single group, the charge on the dearer dish, one default, the owner's name.
    expect([g1.name.en, g1.kind, g1.min, g1.max]).toEqual(['Starter', 'single', 1, 1]);
    expect(g1.choices.map((c: any) => [c.itemId, c.delta, c.isDefault === true, 'qty' in c])).toEqual([['hara-bhara-kebab', 0, true, false], ['paneer-tikka', 40, false, false]]);
    // Optional dishes: a multi group, any number.
    expect([g2.kind, g2.min, g2.max]).toEqual(['multi', 0, 2]);
    expect(g2.choices.map((c: any) => [c.itemId, c.delta])).toEqual([['masala-chaas', 0], ['sweet-lassi', 10]]);

    // The row says what it is; the dishes are parts, not options.
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: 'Naan meal' });
    await expect(row.getByTestId('row-combo')).toContainText('Combo, 3 parts');
    await expect(row.getByTestId('row-options')).toHaveCount(0);

    // Reopened, the same parts come back, shown by the dish's name.
    await row.getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(edit.getByTestId('combo-group-0').getByLabel('How many')).toHaveValue('2');
    await expect(edit.getByTestId('combo-group-1').getByLabel('Group name')).toHaveValue('Starter');
    await expect(edit.getByTestId('combo-group-1').getByTestId('combo-choice-1-1').getByLabel('Extra charge')).toHaveValue('40');
    await expect(edit.getByTestId('combo-group-1').getByTestId('combo-choice-1-0').getByRole('checkbox', { name: 'Pre-selected' })).toBeChecked();
    await expect(edit.getByTestId('combo-group-2').getByTestId('combo-name-2-1')).toHaveText('Sweet lassi');
    await page.keyboard.press('Escape');
    await expect(edit).toHaveCount(0);

    // Rename a dish and every combo shows the new name at once; the combo's own copy of the name is refreshed the next time the combo is saved.
    await page.getByTestId('edit-butter-naan').click();
    const naan = page.getByRole('dialog', { name: 'Edit dish' });
    await naan.getByLabel('Dish name').fill('Soft naan');
    await naan.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Soft naan saved');
    expect((await storedNamed(page, 'Naan meal')).options[0].choices[0].name.en).toBe('Butter naan');
    await row.getByTestId(/^edit-/).click();
    const again = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(again.getByTestId('combo-name-0-0')).toHaveText('Soft naan');
    await again.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Naan meal saved');
    expect((await storedNamed(page, 'Naan meal')).options[0].choices[0].name).toEqual({ en: 'Soft naan', hi: 'बटर नान', gu: 'બટર નાન' });
  });

  test('a dish that is not on the menu yet is created from the picker, picked at once, and can be kept off the menu', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Chips meal', '149');
    await dialog.getByTestId('combo-add-included').click();
    const picker = page.getByRole('dialog', { name: 'Pick the included dishes' });
    await expect(picker.locator('[data-testid^="combo-pick-chips"]')).toHaveCount(0);
    await picker.getByTestId('combo-create-dish').click();
    const create = page.getByRole('dialog', { name: 'Create a new dish' });
    await expect(create).toBeVisible();
    await expect(create.getByRole('switch', { name: 'Show on the menu' })).toBeChecked();
    // Nothing is saved until the dish is complete, and the first thing to fix has the keyboard.
    await create.getByTestId('combo-new-save').click();
    await expect(create.getByRole('alert')).toContainText('Fix the fields marked below');
    await expect(create.getByLabel('Dish name')).toBeFocused();
    await expect(create.getByLabel('Dish name')).toHaveAttribute('aria-invalid', 'true');
    await create.getByLabel('Dish name').fill('Chips');
    await create.getByTestId('combo-new-save').click();
    await expect(create.getByLabel('Price')).toBeFocused();
    await create.getByLabel('Price').fill('30');
    await create.getByRole('button', { name: 'Veg', exact: true }).click();
    await create.getByRole('switch', { name: 'Show on the menu' }).click();
    await create.getByTestId('combo-new-save').click();

    // The new dish is an ordinary dish on the menu list, off the guest menu, and it is picked in the picker.
    await expect(page.getByTestId('snackbar')).toContainText('Chips added');
    await expect(create).toHaveCount(0);
    await expect(picker.getByTestId('combo-pick-count')).toHaveText('1 picked');
    const chips = picker.locator('[data-testid^="combo-pick-chips"]');
    await expect(chips).toHaveCount(1);
    await expect(chips).toContainText('₹30');
    await expect(chips).toContainText('Not on the menu');
    await expect(chips.getByRole('checkbox')).toBeChecked();
    await picker.getByTestId('combo-pick-confirm').click();
    await expect(dialog.getByTestId('combo-group-0').getByTestId('combo-name-0-0')).toHaveText('Chips');
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Chips meal added');

    const chipsDish = await storedNamed(page, 'Chips');
    expect([chipsDish.price, chipsDish.dietary, chipsDish.isListed, chipsDish.options, chipsDish.categoryId, chipsDish.isAvailable]).toEqual([30, 'veg', false, [], 'cat-starters', true]);
    const meal = await storedNamed(page, 'Chips meal');
    expect(meal.options[0].choices[0].itemId).toBe(chipsDish.id);
    await expect(page.getByTestId(`dish-row-${chipsDish.id}`).getByTestId('row-unlisted')).toBeVisible();
  });

  test('a dish that combos use cannot become a combo, and a combo cannot hold itself or another combo', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    // Dal makhani is part of the showcase combo: its editor says which combo, and offers no way to make it one.
    await page.getByTestId('edit-dal-makhani').click();
    const dal = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(dal.getByTestId('combo-used-by')).toContainText('This dish is part of Veg lunch combo, so it cannot be a combo itself');
    await expect(dal.getByTestId('combo-add-included')).toHaveCount(0);
    await expect(dal.getByTestId('combo-add-choose')).toHaveCount(0);
    await expect(dal.getByTestId('combo-add-optional')).toHaveCount(0);
    // It can still have sizes and extras of its own.
    await expect(dal.getByTestId('opt-add-extras')).toBeEnabled();
    await page.keyboard.press('Escape');

    // The combo's own list leaves out itself and every combo.
    await page.getByTestId('edit-lunch-combo').click();
    const combo = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(combo.getByTestId('combo-used-by')).toHaveCount(0);
    await combo.getByTestId('combo-add-included').click();
    const picker = page.getByRole('dialog', { name: 'Pick the included dishes' });
    await expect(picker.getByTestId('combo-pick-lunch-combo')).toHaveCount(0);
    await expect(picker.getByTestId('combo-pick-garlic-naan')).toBeVisible();
    // A dish already included in this combo is shown, ticked and switched off, so it cannot be added twice.
    await expect(picker.getByTestId('combo-pick-papad')).toContainText('Already in the combo');
    await expect(picker.getByTestId('combo-pick-papad').getByRole('checkbox')).toBeDisabled();
    await expect(picker.getByTestId('combo-pick-masala-chaas').getByRole('checkbox')).toBeEnabled();
  });

  test('an existing combo opens as its parts, shown by each dish\'s live name in the owner\'s language, with what to know about each', async ({ page }) => {
    await openAdmin(page, '/admin/menu', 'hi');
    await page.getByTestId('edit-lunch-combo').click();
    const combo = page.getByRole('dialog');
    await expect(combo.getByTestId('combo-groups').locator('> li')).toHaveCount(5);
    // The parts, in the order they were made; the names are the dishes' own, in Hindi.
    for (const [index, mode] of ['included', 'included', 'included', 'choose', 'optional'].entries()) await expect(combo.getByTestId(`combo-group-${index}`)).toHaveAttribute('data-mode', mode);
    await expect(combo.getByTestId('combo-name-0-0')).toHaveText('पापड़');
    await expect(combo.getByTestId('combo-note-unlisted-0-0')).toBeVisible();
    await expect(combo.getByTestId('combo-name-1-0')).toHaveText('दाल मखनी');
    await expect(combo.getByTestId('combo-group-2').getByRole('textbox')).toHaveValue('2'); // two Butter naan
    await expect(combo.getByTestId('combo-name-3-0')).toHaveText('हरा भरा कबाब');
    await expect(combo.getByTestId('combo-name-3-1')).toHaveText('पनीर टिक्का');
    await expect(combo.getByTestId('combo-choice-3-1').getByRole('textbox')).toHaveValue('40');
    await expect(combo.getByTestId('combo-name-4-0')).toHaveText('लहसुन नान');
    await page.keyboard.press('Escape');

    // The owner changes the language: the same parts read in English.
    await openAdmin(page, '/admin/menu', 'en');
    await page.getByTestId('edit-lunch-combo').click();
    const english = page.getByRole('dialog', { name: 'Edit dish' });
    await expect(english.getByTestId('combo-name-1-0')).toHaveText('Dal makhani');
    await expect(english.getByTestId('combo-group-3').getByLabel('Group name')).toHaveValue('Choose your starter');
    await expect(english.getByTestId('combo-group-2').getByLabel('How many')).toHaveValue('2');

    // A dish renamed elsewhere is renamed here.
    await page.keyboard.press('Escape');
    await editDemoDb(page, (db) => {
      for (const c of db.menu) for (const i of c.items) if (i.id === 'dal-makhani') i.name = { ...i.name, en: 'Dal makhani deluxe' };
    });
    await page.reload();
    await expect(page.getByTestId('dish-row-lunch-combo')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('edit-lunch-combo').click();
    await expect(page.getByRole('dialog', { name: 'Edit dish' }).getByTestId('combo-name-1-0')).toHaveText('Dal makhani deluxe');
  });

  test('a dish that left the menu is shown as removed and stops the combo from being saved until it is taken out; then the group is filled again from the list', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await editDemoDb(page, (db) => {
      for (const c of db.menu) c.items = c.items.filter((i: any) => i.id !== 'hara-bhara-kebab');
    });
    await page.reload();
    await expect(page.getByTestId('dish-row-lunch-combo')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('edit-lunch-combo').click();
    const combo = page.getByRole('dialog', { name: 'Edit dish' });
    // The choice is still there, and says plainly that its dish is gone.
    await expect(combo.getByTestId('combo-note-gone-3-0')).toContainText('Removed from the menu');
    await expect(combo.getByTestId('combo-choice-3-0')).toHaveAttribute('data-gone', 'true');
    await combo.getByTestId('dish-save').click();
    await expect(combo.getByTestId('combo-problems')).toContainText('A dish in the combo is no longer on your menu. Remove it from the combo.');
    await expect(combo.getByTestId('combo-choice-3-0')).toContainText('This dish is no longer on your menu. Remove it from the combo to save.');
    await expect(combo.getByTestId('combo-problems')).toBeFocused();
    await expect(page.getByRole('dialog', { name: 'Edit dish' })).toBeVisible();

    // Taken out, the group has one dish left, and a "choose one of" group needs two.
    await combo.getByTestId('combo-choice-remove-3-0').click();
    await expect(combo.getByTestId('combo-choice-3-0')).toContainText('Paneer tikka');
    await combo.getByTestId('dish-save').click();
    await expect(combo.getByTestId('combo-problems')).toContainText('A "choose one of" group needs at least 2 dishes.');
    await combo.getByTestId('combo-add-dishes-3').click();
    const picker = page.getByRole('dialog', { name: 'Pick the dishes to choose from' });
    await expect(picker.getByTestId('combo-pick-hara-bhara-kebab')).toHaveCount(0);
    await expect(picker.getByTestId('combo-pick-paneer-tikka')).toContainText('Already in the combo');
    await picker.getByTestId('combo-pick-egg-bhurji').getByRole('checkbox').check();
    // One more dish is enough here, because the group already has one.
    await expect(picker.getByTestId('combo-pick-confirm')).toBeEnabled();
    await picker.getByTestId('combo-pick-confirm').click();
    await combo.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Veg lunch combo saved');
    const saved = await stored(page, 'lunch-combo');
    expect(saved.options[3].choices.map((c: any) => c.itemId)).toEqual(['paneer-tikka', 'egg-bhurji']);
    // Everything else about the combo is as it was.
    expect(saved.options.map((g: any) => g.choices.map((c: any) => [c.itemId, c.qty ?? 1, c.delta]))).toEqual([
      [['papad', 1, 0]],
      [['dal-makhani', 1, 0]],
      [['butter-naan', 2, 0]],
      [['paneer-tikka', 1, 40], ['egg-bhurji', 1, 0]],
      [['garlic-naan', 1, 40]],
    ]);
  });

  test('says each thing that is wrong with a combo in plain words, and puts the keyboard on the first box to fix', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    const dialog = await startDish(page, 'Test combo', '100');
    await pickDishes(page, 'combo-add-included', 'Pick the included dishes', ['butter-naan']);
    await pickDishes(page, 'combo-add-choose', 'Pick the dishes to choose from', ['masala-chaas', 'sweet-lassi']);
    const included = dialog.getByTestId('combo-group-0');
    await included.getByLabel('How many').fill('0');
    const choose = dialog.getByTestId('combo-group-1');
    await choose.getByLabel('Group name').fill('');
    await choose.getByTestId('combo-choice-1-0').getByLabel('Extra charge').fill('abc');
    await dialog.getByTestId('dish-save').click();

    const problems = dialog.getByTestId('combo-problems');
    await expect(problems).toContainText('Every count must be a whole number from 1 to 10.');
    await expect(problems).toContainText('Give every group a title in English, up to 60 characters.');
    await expect(problems).toContainText('Every amount must be from 0 to 10,000, with up to 2 decimals.');
    await expect(dialog.getByRole('alert').first()).toContainText('Fix the fields marked below');
    await expect(included.getByLabel('How many')).toBeFocused();
    await expect(included.getByLabel('How many')).toHaveAttribute('aria-invalid', 'true');
    await expect(included.getByText('Enter a whole number from 1 to 10')).toBeVisible();
    await expect(choose.getByLabel('Group name')).toHaveAttribute('aria-invalid', 'true');
    await expect(choose.getByText('Enter a group name in English')).toBeVisible();
    await expect(choose.getByTestId('combo-choice-1-0').getByLabel('Extra charge')).toHaveAttribute('aria-invalid', 'true');

    // What was typed stays; fixing each one clears its sentence, and then the dish saves.
    await included.getByLabel('How many').fill('3');
    await choose.getByLabel('Group name').fill('Drink');
    await choose.getByTestId('combo-choice-1-0').getByLabel('Extra charge').fill('');
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Test combo added');
    expect((await storedNamed(page, 'Test combo')).options[0].choices[0].qty).toBe(3);
  });

  test('duplicating a combo copies its dishes, and the copy is a combo of the same dishes', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    await page.getByTestId('more-lunch-combo').click();
    await page.getByRole('menuitem', { name: 'Duplicate' }).click();
    const dialog = page.getByRole('dialog', { name: 'Duplicate dish' });
    await expect(dialog.getByTestId('combo-groups').locator('> li')).toHaveCount(5);
    await expect(dialog.getByTestId('combo-name-0-0')).toHaveText('Papad');
    await dialog.getByLabel('Dish name').fill('Veg lunch combo two');
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Veg lunch combo two added');
    const original = await stored(page, 'lunch-combo');
    const copy = await storedNamed(page, 'Veg lunch combo two');
    expect(copy.id).not.toBe(original.id);
    expect(copy.options).toEqual(original.options);
    await expect(page.getByTestId(`dish-row-${copy.id}`).getByTestId('row-combo')).toContainText('Combo, 5 parts');
    // Two combos use the same dishes now: neither dish can be deleted from the menu, and the message names both combos.
    await page.getByTestId('more-dal-makhani').click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog', { name: "You can't delete Dal makhani yet" })).toContainText('Veg lunch combo and Veg lunch combo two');
  });

  test('copying a combo to other dishes copies the links, says which dishes cannot get them, and the database refusals are sentences', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    // A second combo, made the same way, so there is a dish that "another combo uses".
    const pack = await startDish(page, 'Lassi pack', '120');
    await pickDishes(page, 'combo-add-included', 'Pick the included dishes', ['sweet-lassi']);
    await pack.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Lassi pack added');

    await page.getByTestId('edit-lunch-combo').click();
    const combo = page.getByRole('dialog', { name: 'Edit dish' });
    await combo.getByTestId('combo-copy').click();
    const copy = page.getByRole('dialog', { name: 'Copy to other dishes' });
    await expect(copy).toBeVisible();
    await expect(copy.getByTestId('copy-combo-note')).toContainText('The combo dishes are copied too');
    await expect(copy.getByTestId('copy-pick-lunch-combo')).toHaveCount(0);
    // The combo's own dishes and a dish that another combo uses cannot become a combo; the others can.
    await expect(copy.getByTestId('copy-blocked-dal-makhani')).toHaveText('One of the dishes in this combo');
    await expect(copy.getByTestId('copy-pick-dal-makhani').getByRole('checkbox')).toBeDisabled();
    await expect(copy.getByTestId('copy-blocked-sweet-lassi')).toHaveText('Part of another combo, so it cannot become a combo');
    await expect(copy.getByTestId('copy-pick-sweet-lassi').getByRole('checkbox')).toBeDisabled();
    await expect(copy.getByTestId('copy-pick-masala-chaas').getByRole('checkbox')).toBeEnabled();
    await expect(copy.getByTestId('copy-confirm')).toBeDisabled();
    await copy.getByTestId('copy-pick-masala-chaas').getByRole('checkbox').check();
    await expect(copy.getByTestId('copy-confirm')).toContainText('Copy to 1 dish');
    await copy.getByTestId('copy-confirm').click();
    await expect(copy).toHaveCount(0);
    await expect(page.getByTestId('snackbar')).toContainText('Copied to 1 dish');

    const original = await stored(page, 'lunch-combo');
    const chaas = await stored(page, 'masala-chaas');
    expect(chaas.options).toEqual(original.options);
    expect(chaas.price).toBe(50);
    await expect(page.getByTestId('dish-row-masala-chaas').getByTestId('row-combo')).toContainText('Combo, 5 parts');
    // Masala chaas now uses Dal makhani and the rest, and is a combo itself: it can no longer be chosen as a part.
    await combo.getByTestId('combo-add-optional').click();
    await expect(page.getByRole('dialog', { name: 'Pick the optional dishes' }).getByTestId('combo-pick-masala-chaas')).toHaveCount(0);
  });

  test('a refusal that only the data store makes is said in a sentence: a dish turned into a combo behind the editor\'s back', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    // The editor is open on Masala chaas, which nothing uses; meanwhile another tab makes a combo that uses it.
    await page.getByTestId('edit-masala-chaas').click();
    const dialog = page.getByRole('dialog', { name: 'Edit dish' });
    await pickDishes(page, 'combo-add-included', 'Pick the included dishes', ['sweet-lassi']);
    await editDemoDb(page, (db) => {
      const combo = db.menu.flatMap((c: any) => c.items).find((i: any) => i.id === 'lunch-combo');
      combo.options = [...combo.options, { id: 'gchaas001', name: { en: 'Masala chaas' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'cchaas001', name: { en: 'Masala chaas' }, delta: 0, available: true, itemId: 'masala-chaas' }] }];
    });
    await dialog.getByTestId('dish-save').click();
    // The database's own words, as a sentence, with what was typed kept.
    await expect(dialog.getByRole('alert')).toContainText('This dish is part of another combo, so it cannot be a combo itself. Take it out of that combo first.');
    await expect(dialog.getByTestId('combo-group-0').getByTestId('combo-name-0-0')).toHaveText('Sweet lassi');
  });

  test('the activity log says in a sentence that a dish went on or off the menu, and what happened to a combo\'s dishes', () => {
    const base: DescribeBase = {
      t: (key, vars) => `${key}${vars ? ` ${JSON.stringify(vars)}` : ''}`,
      currency: (n) => `₹${n}`,
      date: (iso) => iso,
      list: (items) => items.join(' and '),
    };
    const entry = (changes: Record<string, unknown>) =>
      ({ id: '1', at: '2026-12-01T10:00:00.000Z', actor: null, action: 'update', entity: 'menu_items', entityId: null, changes: { _label: 'Veg lunch combo', ...changes } }) as Parameters<typeof describeEntry>[0];
    const say = (changes: Record<string, unknown>) => describeEntry(entry(changes), base, 'Asha');
    const linked = { id: 'inclchips', name: { en: 'Included' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'cchips001', name: { en: 'Chips' }, delta: 0, available: true, default: true, itemId: 'chips-1', qty: 2 }] };
    const size = { id: 'size0001', name: { en: 'Size' }, kind: 'single', min: 1, max: 1, choices: [{ id: 'half0001', name: { en: 'Half' }, delta: 0, available: true }] };

    expect(say({ is_listed: { from: true, to: false } }).text).toContain('adminCatalog.activity.listedOff');
    expect(say({ is_listed: { from: false, to: true } }).text).toContain('adminCatalog.activity.listedOn');
    expect(say({ options: { from: [], to: [linked] } }).text).toContain('adminCatalog.activity.comboMade');
    expect(say({ options: { from: [size], to: [linked, size] } }).text).toContain('adminCatalog.activity.comboMade');
    expect(say({ options: { from: [linked], to: [] } }).text).toContain('adminCatalog.activity.comboUnmade');
    expect(say({ options: { from: [linked], to: [linked, { ...linked, id: 'inclmore' }] } }).text).toContain('adminCatalog.activity.comboChanged');
    // A sentence about the dish, never the JSON of the groups; sizes alone read as before.
    expect(say({ options: { from: [], to: [linked] } }).text).not.toContain('chips-1');
    expect(say({ options: { from: [], to: [size] } }).text).toContain('adminCatalog.activity.optionsAdded');
    const both = say({ is_listed: { from: true, to: false }, options: { from: [], to: [linked] } }).text;
    expect(both).toContain('adminOrders.activity.s.dishFields');
    expect(both).toContain('adminCatalog.activity.fieldListed');
    expect(say({ options: { from: [{ choices: 'nope' }, null], to: [{ choices: [null, { itemId: 5 }] }] } }).text.length).toBeGreaterThan(0);
  });
});

// The combo editor and every dialog it opens, in each language, at every width.
test.describe('Combo editor layout and accessibility', () => {
  for (const lang of LANGUAGES) {
    test(`the combo editor, its picker and the new dish dialog hold up in ${lang}`, async ({ page }, testInfo) => {
      test.setTimeout(150_000);
      const errors = watchErrors(page);
      await openAdmin(page, '/admin/menu', lang);
      // The showcase combo's row: its marker, the papad kept off the menu.
      await expect(page.getByTestId('dish-row-lunch-combo').getByTestId('row-combo')).toBeVisible();
      await expectLayoutHolds(page, `menu with a combo ${lang}`);

      await page.getByTestId('edit-lunch-combo').click();
      await expect(page.getByTestId('combo-group-4')).toBeVisible();
      await expectLayoutHolds(page, `combo editor ${lang}`);
      await shot(page, `combo-editor-${lang}`, testInfo);
      // The other languages of a group's name, open.
      await page.getByTestId('combo-languages-3').click();
      await expect(page.getByTestId('combo-languages-panel-3')).toBeVisible();
      await expectLayoutHolds(page, `combo editor languages ${lang}`);

      // The picker over it, with a dish ticked and the search typed, then the dialog that creates a dish with its checks showing.
      await page.getByTestId('combo-add-dishes-3').click();
      const picker = page.getByTestId('combo-picker');
      await expect(picker).toBeVisible();
      await picker.getByTestId('combo-pick-egg-bhurji').getByRole('checkbox').check();
      await expectLayoutHolds(page, `combo picker ${lang}`);
      await shot(page, `combo-picker-${lang}`, testInfo);
      await picker.getByTestId('combo-create-dish').click();
      const create = page.getByTestId('combo-new-dish');
      await expect(create).toBeVisible();
      await create.getByTestId('combo-new-save').click();
      await expect(create.getByRole('alert')).toBeVisible();
      await expectLayoutHolds(page, `new dish ${lang}`);
      await shot(page, `combo-new-dish-${lang}`, testInfo);
      await create.getByTestId('combo-new-languages-toggle').click();
      await expectLayoutHolds(page, `new dish languages ${lang}`);
      await page.keyboard.press('Escape');
      await expect(create).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(picker).toHaveCount(0);

      // The fixes a save asks for, with a problem showing in the combo part.
      await page.getByTestId('combo-group-2').getByRole('textbox').fill('0');
      await page.getByTestId('dish-save').click();
      await expect(page.getByTestId('combo-problems')).toBeVisible();
      await expectLayoutHolds(page, `combo problems ${lang}`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      // The delete that is refused, and the copy dialog with a combo in it.
      await page.getByTestId('more-hara-bhara-kebab').click();
      await page.getByRole('menuitem').last().click();
      await expect(page.getByTestId('delete-blocked')).toBeVisible();
      await expectLayoutHolds(page, `delete blocked ${lang}`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.getByTestId('edit-lunch-combo').click();
      await page.getByTestId('combo-copy').click();
      await expect(page.getByTestId('copy-combo-note')).toBeVisible();
      await expectLayoutHolds(page, `copy combo ${lang}`);
      await shot(page, `combo-copy-${lang}`, testInfo);
      expect(errors).toEqual([]);
    });

    test(`no serious accessibility violations in the combo editor and its dialogs in ${lang} (light and dark)`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const appearance of ['light', 'dark'] as const) {
        await setTheme(page, { appearance });
        await openAdmin(page, '/admin/menu', lang);
        await waitForMode(page, appearance);
        expect(await seriousViolations(page), `menu with a combo ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('edit-lunch-combo').click();
        await expect(page.getByTestId('combo-group-4')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `combo editor ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('combo-add-dishes-3').click();
        await expect(page.getByTestId('combo-picker')).toBeVisible();
        await page.getByTestId('combo-pick-egg-bhurji').getByRole('checkbox').check();
        await settle(page);
        expect(await seriousViolations(page), `combo picker ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('combo-create-dish').click();
        await page.getByTestId('combo-new-save').click();
        await expect(page.getByTestId('combo-new-dish').getByRole('alert')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `new dish ${lang} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
    });
  }
});

// ── Import and export ───────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('Import and export', () => {
  test('exports the whole menu as a CSV with a BOM, and the template is a CSV too', async ({ page }) => {
    await openAdmin(page, '/admin/menu');
    // The export is the whole menu, whatever the view shows.
    await searchBox(page).fill('paneer');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-csv').click()]);
    expect(download.suggestedFilename()).toMatch(/^menu-demo-\d{4}-\d{2}-\d{2}\.csv$/);
    const bytes = fs.readFileSync((await download.path())!);
    expect(Array.from(bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const text = bytes.toString('utf8').replace(/^﻿/, '');
    const records = parseCsv(text).records;
    expect(records[0]).toEqual(['category', 'name', 'description', 'price', 'dietary', 'available', 'popular', 'name_hi', 'name_gu', 'description_hi', 'description_gu']);
    expect(records).toHaveLength(DEMO_DISHES + 1); // the header and every dish
    const fish = records.find((r) => r[1] === 'Fish tikka')!;
    expect(fish.slice(0, 7)).toEqual(['Starters', 'Fish tikka', 'River fish with ajwain and lemon, finished in the tandoor.', '380', 'non-veg', 'no', 'no']);
    expect(fish[7]).toBe('फिश टिक्का');
    expect(fish[8]).toBe('ફિશ ટીક્કા');
    await expect(page.getByTestId('snackbar')).toContainText(`${DEMO_DISHES} dishes downloaded`);

    await page.getByTestId('import-csv').click();
    const dialog = page.getByRole('dialog', { name: 'Import dishes from CSV' });
    const [template] = await Promise.all([page.waitForEvent('download'), dialog.getByTestId('import-template').click()]);
    expect(template.suggestedFilename()).toBe('menu-template.csv');
    expect(readImport(fs.readFileSync((await template.path())!, 'utf8')).rows).toHaveLength(3);
  });

  test('imports a spreadsheet with good and bad rows: a preview first, then a summary by row, and the menu follows', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/menu');
    // A BOM, CRLF line ends, a quoted price with a comma, a line break inside a quoted cell, a blank line, and a lower-case category.
    const csv =
      '﻿' +
      [
        'category,name,description,price,dietary,available,popular',
        'starters,paneer TIKKA,"Updated, with a new description",299,veg,yes,',
        'Chaat,Pani puri,"Crisp,\nspicy and cold","₹1,200",veg,yes,no',
        '',
        'Chaat,Sev puri,,85.50,vegetarian,,yes',
        'Chaat,,Missing name,50,,,',
        'Chaat,Bhel,,abc,,,',
        ',No category,,40,,,',
        'Chaat,Maybe,,70,,maybe,',
      ].join('\r\n');
    await page.getByTestId('import-csv').click();
    const dialog = page.getByRole('dialog', { name: 'Import dishes from CSV' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('import-start')).toBeDisabled();

    // Not a CSV, and a file with the wrong columns, are explained and import nothing.
    await dialog.getByTestId('import-file').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: samplePng(8, 8) });
    await expect(dialog.getByRole('alert')).toContainText('does not look like a CSV file');
    await chooseCsv(page, 'wrong.csv', 'dish,cost\nTikka,5\n');
    await expect(dialog.getByRole('alert')).toContainText('The file needs these columns: category, price');
    await expect(dialog.getByTestId('import-start')).toBeDisabled();

    await chooseCsv(page, 'menu.csv', csv);
    await expect(dialog.getByTestId('import-rowcount')).toHaveText('Rows found: 7');
    await expect(dialog.getByTestId('import-preview-table').locator('tbody tr')).toHaveCount(5);
    await expect(dialog.getByTestId('import-preview-table')).toContainText('paneer TIKKA');
    await expect(dialog.getByTestId('import-preview-table')).toContainText('₹1,200');
    await expect(dialog.getByTestId('import-preview')).toContainText('Showing the first 5 of 7 rows');
    // The rows that are obviously wrong are named before anything is sent, by their row in the spreadsheet (the header is row 1).
    const problems = dialog.getByTestId('import-problems');
    await expect(problems).toContainText('Rows that will be skipped: 4');
    await expect(problems).toContainText('Row 6: The dish name is empty or longer than 80 characters');
    await expect(problems).toContainText('Row 7: The price is missing or is not an amount like 250 or 249.50');
    await expect(problems).toContainText('Row 8: The category is empty or longer than 60 characters');
    await expect(problems).toContainText('Row 9: A yes or no column holds another word');
    await expect(dialog.getByTestId('import-start')).toHaveText('Import 7 rows');
    await shot(page, 'import-preview', testInfo);

    await dialog.getByTestId('import-start').click();
    const result = dialog.getByTestId('import-result');
    await expect(result).toBeVisible();
    await expect(result.getByTestId('import-added')).toHaveText('2');
    await expect(result.getByTestId('import-updated')).toHaveText('1');
    await expect(result.getByTestId('import-categories')).toHaveText('1');
    await expect(result.getByTestId('import-skipped')).toHaveText('4');
    const errors = await result.getByTestId('import-error-row').evaluateAll((els) => els.map((e) => ({ row: e.getAttribute('data-row'), text: e.textContent })));
    expect(errors.map((e) => e.row)).toEqual(['6', '7', '8', '9']);
    expect(errors[0].text).toContain('The dish name is empty');
    expect(errors[3].text).toContain('A yes or no column holds another word');
    await shot(page, 'import-result', testInfo);
    await expect(page.getByTestId('snackbar')).toContainText('Import finished: 2 added, 1 updated');
    await dialog.getByTestId('import-close').click();
    await expect(dialog).toHaveCount(0);

    // The menu follows: the match was by category and name without regard to case, the new category exists, prices were read.
    await expect(page.getByTestId('price-paneer-tikka')).toHaveText('₹299');
    await expect(page.getByTestId('dish-row-paneer-tikka')).toContainText('Updated, with a new description');
    const chaat = (await groupIds(page)).find((id) => id.startsWith('cat-chaat'))!;
    expect(chaat).toBeTruthy();
    const added = page.getByTestId(`group-${chaat}`).getByTestId(/^dish-row-/);
    await expect(added).toHaveCount(2);
    await expect(added.first()).toContainText('Pani puri');
    await expect(added.first().getByTestId(/^price-/)).toHaveText('₹1,200');
    await expect(added.nth(1)).toContainText('Sev puri');
    await expect(added.nth(1)).toContainText('Popular');
    await expect(added.nth(1)).toContainText('Veg');
    await expect(count(page)).toHaveText(shownOf(DEMO_DISHES + 2, DEMO_DISHES + 2));

    // The guest sees the new category and dishes.
    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.locator('article[aria-label="Pani puri"]')).toContainText('₹1,200');

    // Importing the same file again updates the same dishes and adds none.
    await page.getByTestId('import-csv').click();
    await chooseCsv(page, 'menu.csv', csv);
    await page.getByRole('dialog', { name: 'Import dishes from CSV' }).getByTestId('import-start').click();
    const again = page.getByRole('dialog', { name: 'Import dishes from CSV' }).getByTestId('import-result');
    await expect(again.getByTestId('import-added')).toHaveText('0');
    await expect(again.getByTestId('import-updated')).toHaveText('3');
    await expect(again.getByTestId('import-categories')).toHaveText('0');
    await expect(again.getByTestId('import-skipped')).toHaveText('4');
  });

  test('a big file goes in several calls, the page stays light, and a long menu is folded', async ({ page }) => {
    test.setTimeout(150_000);
    await openAdmin(page, '/admin/menu');
    const rows = ['category,name,description,price,dietary,available,popular'];
    for (let i = 1; i <= 1200; i++) rows.push(`${i <= 600 ? 'Bulk A' : 'Bulk B'},Dish ${String(i).padStart(4, '0')},Description of dish ${i},${50 + (i % 40)},${i % 3 === 0 ? 'non-veg' : 'veg'},yes,`);
    // One bad row in the middle of the third call: its row in the spreadsheet is reported, not its place in the call.
    rows[1100] = 'Bulk B,,no name,10,,,';
    await page.getByTestId('import-csv').click();
    const dialog = page.getByRole('dialog', { name: 'Import dishes from CSV' });
    await chooseCsv(page, 'big.csv', rows.join('\n'));
    await expect(dialog.getByTestId('import-rowcount')).toHaveText('Rows found: 1,200');
    await dialog.getByTestId('import-start').click();
    const result = dialog.getByTestId('import-result');
    await expect(result).toBeVisible({ timeout: 60_000 });
    await expect(result.getByTestId('import-added')).toHaveText('1,199');
    await expect(result.getByTestId('import-categories')).toHaveText('2');
    await expect(result.getByTestId('import-skipped')).toHaveText('1');
    await expect(result.getByTestId('import-error-row')).toHaveAttribute('data-row', '1101');
    await dialog.getByTestId('import-close').click();
    await expect(count(page)).toHaveText('1,215 of 1,215 dishes');

    // With this many dishes only the first category is open, and it has not drawn the whole menu.
    await expect(page.getByTestId('group-toggle-cat-starters')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByTestId('group-toggle-cat-mains')).toHaveAttribute('aria-expanded', 'false');
    expect((await rowIds(page)).length).toBeLessThanOrEqual(5);

    // A category of 600 shows 50 and a "show more".
    const bulkA = (await groupIds(page)).find((id) => id.startsWith('cat-bulk-a'))!;
    await page.getByTestId(`group-toggle-${bulkA}`).click();
    await expect(page.getByTestId(`group-${bulkA}`).getByTestId(/^dish-row-/)).toHaveCount(50);
    await expect(page.getByTestId(`group-count-${bulkA}`)).toHaveText('600 dishes');
    await expect(page.getByTestId(`group-more-${bulkA}`)).toContainText('Show more (550 left)');
    await page.getByTestId(`group-more-${bulkA}`).click();
    await expect(page.getByTestId(`group-${bulkA}`).getByTestId(/^dish-row-/)).toHaveCount(100);

    // Search reaches dishes that are not drawn, and opens the section they are in; the page answers fast.
    const started = Date.now();
    await searchBox(page).fill('dish 0599');
    await expect(count(page)).toHaveText('1 of 1,215 dishes');
    expect(Date.now() - started).toBeLessThan(3000);
    await expect(page.getByTestId(/^dish-row-/)).toHaveCount(1);
    await expect(page.getByTestId(/^dish-row-/)).toContainText('Dish 0599');
    // A word that is in every dish draws a page of each section, not the lot.
    await searchBox(page).fill('description');
    await expect(count(page)).toHaveText('1,199 of 1,215 dishes');
    expect((await rowIds(page)).length).toBeLessThanOrEqual(100);
    // Select-all reaches every dish in the view, drawn or not.
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText('1,199 selected');
  });
});

// ── Offers ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const localInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000);

test.describe('Offer management', () => {
  test('lists the offers the way a guest would read them, with their state', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/offers');
    await expect(page.getByTestId('admin-shell').getByRole('heading', { level: 1 })).toHaveText('Offers');
    const row = page.getByTestId('offer-WELCOME10');
    await expect(row.getByTestId('offer-code')).toHaveText('WELCOME10');
    await expect(row).toContainText('10% off your order');
    await expect(row.getByTestId('offer-summary')).toHaveText('10% off · min ₹300 · up to ₹100');
    await expect(row).toContainText('On orders of ₹300 or more, up to ₹100 off.');
    await expect(row.getByTestId('offer-status')).toContainText('Active');
    await expect(row.getByTestId('offer-schedule')).toContainText('No start or end date');
    await expect(row.getByTestId('offer-usage')).toContainText('Used 0 times');
    await expect(row.getByRole('switch', { name: 'Offer WELCOME10 active' })).toBeChecked();
    // A code the guest types counts the whole menu and is not automatic.
    await expect.poll(() => words(row.getByTestId('offer-scope'))).toBe('Whole menu');
    await expect(row.getByTestId('offer-automatic')).toHaveCount(0);
    await shot(page, 'offers', testInfo);
  });

  test('tells the two kinds of offer apart at a glance: what each does, what it counts, and whether it applies by itself', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    // The demo's showcase offer: automatic, buy 1 get 1 free, on one dish.
    const showcase = page.getByTestId('offer-KEBAB1GET1');
    await expect(showcase.getByTestId('offer-code')).toHaveText('KEBAB1GET1');
    await expect(showcase.getByTestId('offer-summary')).toHaveText('Buy 1 get 1 free');
    await expect.poll(() => words(showcase.getByTestId('offer-scope'))).toBe('1 dish');
    await expect(showcase.getByTestId('offer-scope')).toHaveAttribute('data-scope', 'items');
    await expect(showcase.getByTestId('offer-automatic')).toHaveText('Automatic');
    await expect(showcase.getByTestId('offer-status')).toContainText('Active');
    // Every existing control and test id is still there.
    await expect(showcase.getByRole('switch', { name: 'Offer KEBAB1GET1 active' })).toBeChecked();
    await expect(page.getByTestId('edit-offer-KEBAB1GET1')).toBeVisible();
    await expect(page.getByTestId('delete-offer-KEBAB1GET1')).toBeVisible();
    await expect(showcase.getByTestId('offer-usage')).toContainText('Used 0 times');
    // The percent offer keeps its summary and has no "Automatic" chip.
    await expect(page.getByTestId('offer-WELCOME10').getByTestId('offer-summary')).toHaveText('10% off · min ₹300 · up to ₹100');
    await expect(page.getByTestId('offers-list').getByTestId('offer-automatic')).toHaveCount(1);
  });

  test('creates TEST15, which a guest applies in the cart; edits its code; then deletes it', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await expect(dialog.getByLabel('Code')).toBeFocused();
    await dialog.getByLabel('Code').fill('test15');
    await expect(dialog.getByLabel('Code')).toHaveValue('TEST15');
    await dialog.getByLabel('Percent off').fill('15');
    await dialog.getByLabel('Minimum order').fill('200');
    await dialog.getByLabel('Offer title').fill('15% off for testers');
    await dialog.getByLabel('Description').fill('On orders of ₹200 or more.');
    await dialog.getByRole('tab', { name: 'हिन्दी' }).click();
    await dialog.getByLabel('Offer title').fill('परीक्षकों के लिए 15% छूट');
    await dialog.getByLabel('Description').fill('₹200 या उससे ज़्यादा के ऑर्डर पर।');
    await dialog.getByRole('tab', { name: 'ગુજરાતી' }).click();
    await dialog.getByLabel('Offer title').fill('ટેસ્ટર માટે 15% છૂટ');
    await dialog.getByLabel('Description').fill('₹200 કે તેથી વધુના ઓર્ડર પર.');
    // The preview is the guest banner, in the language of the tab being written.
    const preview = dialog.getByTestId('offer-preview');
    await expect(preview).toContainText('ટેસ્ટર માટે 15% છૂટ');
    await expect(preview).toContainText('કોડ TEST15');
    await expect(dialog.getByTestId('offer-terms')).toHaveText('15% off · min ₹200 · no limit');
    await dialog.getByRole('tab', { name: 'English' }).click();
    await expect(preview).toContainText('Code TEST15');
    await shot(page, 'offer-editor', testInfo);
    await dialog.getByTestId('offer-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Offer TEST15 saved');
    const row = page.getByTestId('offer-TEST15');
    await expect(row.getByTestId('offer-summary')).toHaveText('15% off · min ₹200 · no limit');
    await expect(row.getByTestId('offer-status')).toContainText('Active');

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('offers')).toContainText('TEST15');
    await expect(guest.getByTestId('offers')).toContainText('15% off for testers');
    await guest.getByTestId('dish-paneer-tikka').getByTestId('add').click(); // 260
    await guest.getByTestId('dish-butter-chicken').getByTestId('add').click(); // 360
    await guestOpenCart(guest);
    await guest.getByRole('textbox', { name: 'Promo code' }).fill('test15');
    await guest.getByRole('button', { name: 'Apply' }).click();
    await expect(guest.getByTestId('promo-applied')).toContainText('TEST15 applied');
    await expect(guest.getByTestId('discount')).toHaveText('−₹93');

    // Change the code and the percentage: the old code stops working, the new one is listed.
    await row.getByRole('button', { name: 'Edit offer TEST15' }).click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(editor.getByLabel('Code')).toHaveValue('TEST15');
    await editor.getByLabel('Code').fill('SAVE20');
    await editor.getByLabel('Percent off').fill('20');
    await editor.getByLabel('Maximum discount').fill('150');
    await editor.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer SAVE20 saved');
    await expect(page.getByTestId('offer-TEST15')).toHaveCount(0);
    await expect(page.getByTestId('offer-SAVE20').getByTestId('offer-summary')).toHaveText('20% off · min ₹200 · up to ₹150');
    await expect(page.getByTestId('offers-list').getByRole('listitem')).toHaveCount(3); // the two seeded offers and this one

    // Delete it, after a confirmation naming the code.
    await page.getByRole('button', { name: 'Delete offer SAVE20' }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Delete SAVE20?' });
    await confirm.getByTestId('confirm-cancel').click();
    await expect(confirm).toHaveCount(0);
    await expect(page.getByTestId('offer-SAVE20')).toBeVisible();
    await page.getByRole('button', { name: 'Delete offer SAVE20' }).click();
    await page.getByRole('alertdialog', { name: 'Delete SAVE20?' }).getByTestId('confirm-delete').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer SAVE20 deleted');
    await expect(page.getByTestId('offer-SAVE20')).toHaveCount(0);
    await openGuestMenu(guest);
    await expect(guest.getByTestId('offers')).not.toContainText('SAVE20');
    await expect(guest.getByTestId('offers')).toContainText('WELCOME10');
  });

  test('rejects a code that is already taken, in words, and keeps what was typed', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await dialog.getByLabel('Code').fill('welcome10');
    await dialog.getByLabel('Percent off').fill('5');
    await dialog.getByLabel('Offer title').fill('A second welcome');
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Another offer already uses WELCOME10. Choose a different code.')).toBeVisible();
    await expect(dialog.getByLabel('Code')).toBeFocused();
    await expect(dialog.getByLabel('Offer title')).toHaveValue('A second welcome');
    await shot(page, 'offer-errors', testInfo);
    await dialog.getByLabel('Code').fill('WELCOME11');
    await dialog.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer WELCOME11 saved');
    await expect(page.getByTestId('offers-list').getByRole('listitem')).toHaveCount(3); // the two seeded offers and this one
  });

  test('checks every field of an offer', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await dialog.getByLabel('Code').fill('ab-c');
    await dialog.getByLabel('Percent off').fill('101');
    await dialog.getByLabel('Minimum order').fill('-5');
    await dialog.getByLabel('Maximum discount').fill('0');
    await dialog.getByLabel('Redemption limit').fill('0');
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Use only the letters A to Z and the digits 0 to 9')).toBeVisible();
    await expect(dialog.getByText('Enter a whole number from 1 to 100')).toBeVisible();
    await expect(dialog.getByText('Enter 0 or more, with up to 2 decimals')).toBeVisible();
    await expect(dialog.getByText('Enter an amount above 0, or leave it empty')).toBeVisible();
    await expect(dialog.getByText('Enter a whole number above 0, or leave it empty')).toBeVisible();
    await expect(dialog.getByText('Enter the offer title in English')).toBeVisible();
    await expect(dialog.getByLabel('Code')).toBeFocused();

    await dialog.getByLabel('Code').fill('abc');
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Use 4 to 16 characters')).toBeVisible();
    await dialog.getByLabel('Code').fill('A'.repeat(17));
    await expect(dialog.getByText('Use 4 to 16 characters')).toBeVisible();
    await dialog.getByLabel('Code').fill('ABCD');
    await dialog.getByLabel('Percent off').fill('100');
    await dialog.getByLabel('Minimum order').fill('0');
    await dialog.getByLabel('Maximum discount').fill('');
    await dialog.getByLabel('Redemption limit').fill('');
    await dialog.getByLabel('Offer title').fill('Everything off');
    await dialog.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer ABCD saved');
    await expect(page.getByTestId('offer-ABCD').getByTestId('offer-summary')).toHaveText('100% off · no minimum · no limit');
  });

  test('a schedule and a limit: the end must follow the start, and every state has an icon and a word', async ({ page, context }) => {
    await openAdmin(page, '/admin/offers');
    const create = async (code: string, fields: { starts?: Date; ends?: Date; limit?: string }) => {
      await page.getByTestId('add-offer').click();
      const dialog = page.getByRole('dialog', { name: 'Add offer' });
      await dialog.getByLabel('Code').fill(code);
      await dialog.getByLabel('Percent off').fill('5');
      await dialog.getByLabel('Offer title').fill(`${code} title`);
      if (fields.starts) await dialog.locator('#offer-starts').fill(localInput(fields.starts));
      if (fields.ends) await dialog.locator('#offer-ends').fill(localInput(fields.ends));
      if (fields.limit) await dialog.getByLabel('Redemption limit').fill(fields.limit);
      return dialog;
    };

    // An end before the start is refused in words, on the end field.
    const bad = await create('BADWINDOW', { starts: daysFromNow(3), ends: daysFromNow(2) });
    await bad.getByTestId('offer-save').click();
    await expect(bad.getByText('The end must be after the start')).toBeVisible();
    await expect(bad.locator('#offer-ends')).toBeFocused();
    await expect(bad.getByText('Times use this device')).toBeVisible();
    // Clearing a time is one tap, and then the offer is saved with no end.
    await bad.getByTestId('offer-ends-clear').click();
    await expect(bad.locator('#offer-ends')).toHaveValue('');
    await bad.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer BADWINDOW saved');
    await expect(page.getByTestId('offer-BADWINDOW').getByTestId('offer-status')).toContainText('Scheduled');
    await expect(page.getByTestId('offer-BADWINDOW').getByTestId('offer-schedule')).toContainText('From ');

    const expired = await create('PASTONE', { starts: daysFromNow(-3), ends: daysFromNow(-1) });
    await expired.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-PASTONE').getByTestId('offer-status')).toContainText('Expired');
    await expect(page.getByTestId('offer-PASTONE').getByTestId('offer-schedule')).toContainText(' to ');

    const limited = await create('LIMIT5', { limit: '5' });
    await limited.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-usage')).toContainText('Used 0 of 5');
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-status')).toContainText('Active');

    // Paused: the switch applies at once, the guest stops seeing it, and switching it on again brings it back.
    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('offers')).toContainText('WELCOME10');
    await page.getByRole('switch', { name: 'Offer WELCOME10 active' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer WELCOME10 is paused');
    await expect(page.getByTestId('offer-WELCOME10').getByTestId('offer-status')).toContainText('Paused');
    await openGuestMenu(guest);
    await expect(guest.getByTestId('offers')).not.toContainText('WELCOME10');
    // Scheduled, expired and used up offers are not shown to guests either.
    await expect(guest.getByTestId('offers')).not.toContainText('BADWINDOW');
    await expect(guest.getByTestId('offers')).not.toContainText('PASTONE');
    await page.getByRole('switch', { name: 'Offer WELCOME10 active' }).click();
    await expect(page.getByTestId('offer-WELCOME10').getByTestId('offer-status')).toContainText('Active');

    // Used up, and what the system counts is kept when the offer is edited. (Orders count it; here the stored count is set directly.)
    await editDemoDb(page, (db) => {
      db.offers = db.offers.map((o: any) => (o.code === 'LIMIT5' ? { ...o, redeemedCount: 5 } : o));
    });
    await page.reload();
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-status')).toContainText('Used up', { timeout: 30_000 });
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-usage')).toContainText('Used 5 of 5');
    await page.getByTestId('edit-offer-LIMIT5').click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(editor.getByTestId('offer-redeemed')).toHaveText('Used 5 of 5');
    await editor.getByLabel('Redemption limit').fill('8');
    await editor.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-usage')).toContainText('Used 5 of 8');
    await expect(page.getByTestId('offer-LIMIT5').getByTestId('offer-status')).toContainText('Active');
  });

  // ── Buy X get Y, and offers that apply by themselves ───────────────────────────────────────────────────────────────────────────────
  // The kind buttons and the scope buttons are toggle buttons named by their label; fields are reached by id (the label of a required field carries a star).
  const kindButton = (dialog: Locator, name: 'Percentage discount' | 'Buy X get Y') => dialog.getByTestId('offer-kind').getByRole('button', { name });
  const scopeButton = (dialog: Locator, name: 'Whole menu' | 'One category' | 'Specific dishes') => dialog.getByTestId('offer-scope-choice').getByRole('button', { name });
  const freeButton = (dialog: Locator, name: 'Free' | 'Half price' | 'Other discount') => dialog.getByTestId('offer-free-mode').getByRole('button', { name });
  const demoOffer = (page: Page, code: string) =>
    page.evaluate((c) => JSON.parse(window.localStorage.getItem('rm:v1:demo-db')!).offers.find((o: any) => o.code === c), code);

  test('the offer type switches between the percent fields and the buy X get Y fields, and each keeps what was typed', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });

    // A new offer is a percent offer: a percent, a minimum, a cap and a limit; no counts, no scope, no rule to explain.
    await expect(kindButton(dialog, 'Percentage discount')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.locator('#offer-percent')).toBeVisible();
    await expect(dialog.getByTestId('offer-buyget-fields')).toHaveCount(0);
    await expect(dialog.getByTestId('offer-rule')).toHaveCount(0);
    await dialog.locator('#offer-percent').fill('15');
    await expect(dialog.getByTestId('offer-terms')).toHaveText('15% off · no minimum · no limit');

    // Buy X get Y: the percent goes, and the counts, the price of the dishes they get and what the offer counts come in.
    await kindButton(dialog, 'Buy X get Y').click();
    await expect(kindButton(dialog, 'Buy X get Y')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.locator('#offer-percent')).toHaveCount(0);
    await expect(dialog.getByTestId('offer-buyget-fields')).toBeVisible();
    await expect(dialog.locator('#offer-buy')).toHaveValue('1');
    await expect(dialog.locator('#offer-get')).toHaveValue('1');
    await expect(freeButton(dialog, 'Free')).toHaveAttribute('aria-pressed', 'true');
    await expect(scopeButton(dialog, 'Whole menu')).toHaveAttribute('aria-pressed', 'true');
    // The minimum, the cap and the limit apply to both kinds.
    await expect(dialog.locator('#offer-minimum')).toBeVisible();
    await expect(dialog.locator('#offer-maximum')).toBeVisible();
    await expect(dialog.locator('#offer-limit')).toBeVisible();
    // What the guest will see: the summary, the rule in plain words, and the chip itself.
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 1 get 1 free');
    await expect(dialog.getByTestId('offer-rule')).toHaveText('The cheapest 1 of every 2 eligible items is free; add-ons on a free item are free too.');
    await expect(dialog.getByTestId('offer-chip-preview')).toContainText(/buy 1 get 1 free/i);
    await dialog.locator('#offer-buy').fill('2');
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 2 get 1 free');
    await expect(dialog.getByTestId('offer-rule')).toHaveText('The cheapest 1 of every 3 eligible items is free; add-ons on a free item are free too.');
    await freeButton(dialog, 'Half price').click();
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 2 get 1 at half price');
    await expect(dialog.getByTestId('offer-rule')).toHaveText('The cheapest 1 of every 3 eligible items is half price; add-ons on it are half price too.');
    await freeButton(dialog, 'Other discount').click();
    await dialog.locator('#offer-free-percent').fill('30');
    await dialog.locator('#offer-get').fill('2');
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 2 get 2 at 30% off');
    await expect(dialog.getByTestId('offer-rule')).toHaveText('The cheapest 2 of every 4 eligible items are 30% off; add-ons on them are 30% off too.');
    await shot(page, 'offer-editor-buy-get', testInfo);

    // The scope fields come and go too: nothing for the whole menu, a category list, a dish list.
    await expect(dialog.locator('#offer-category')).toHaveCount(0);
    await scopeButton(dialog, 'One category').click();
    await expect(dialog.getByTestId('offer-category')).toBeVisible();
    await expect(dialog.locator('#offer-items-search')).toHaveCount(0);
    await scopeButton(dialog, 'Specific dishes').click();
    await expect(dialog.locator('#offer-items-search')).toBeVisible();
    await expect(dialog.getByTestId('offer-category')).toHaveCount(0);
    await expect(dialog.getByTestId('offer-items-count')).toHaveText('No dishes chosen yet');

    // Back to a percent: its own value is where it was left, and the buy X get Y fields are gone again.
    await kindButton(dialog, 'Percentage discount').click();
    await expect(dialog.locator('#offer-percent')).toHaveValue('15');
    await expect(dialog.getByTestId('offer-buyget-fields')).toHaveCount(0);
    await expect(dialog.getByTestId('offer-terms')).toHaveText('15% off · no minimum · no limit');
    await expect(dialog.getByTestId('offer-rule')).toHaveCount(0);
    await kindButton(dialog, 'Buy X get Y').click();
    await expect(dialog.locator('#offer-buy')).toHaveValue('2');
    await expect(dialog.locator('#offer-free-percent')).toHaveValue('30');
  });

  test('says in plain words what is wrong with the new fields, and puts the cursor on the first one', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await dialog.getByLabel('Code').fill('BADBOGO1');
    await dialog.getByLabel('Offer title').fill('Bad buy get');
    await kindButton(dialog, 'Buy X get Y').click();
    await dialog.locator('#offer-buy').fill('0');
    await dialog.locator('#offer-get').fill('21');
    await freeButton(dialog, 'Other discount').click();
    await dialog.locator('#offer-free-percent').fill('150');
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Fix the fields marked below, then save.')).toBeVisible();
    await expect(dialog.getByText('Enter how many to buy, a whole number from 1 to 20')).toBeVisible();
    await expect(dialog.getByText('Enter how many they get, a whole number from 1 to 20')).toBeVisible();
    await expect(dialog.getByText('Enter a whole number from 1 to 100')).toBeVisible();
    await expect(dialog.locator('#offer-buy')).toBeFocused();
    // The percent field of the other kind is not checked, and nothing was saved.
    await expect(page.getByTestId('offer-BADBOGO1')).toHaveCount(0);

    await dialog.locator('#offer-buy').fill('1');
    await dialog.locator('#offer-get').fill('1');
    await freeButton(dialog, 'Free').click();
    // A category has to be chosen, and dishes have to be picked.
    await scopeButton(dialog, 'One category').click();
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Choose the category the offer counts')).toBeVisible();
    await scopeButton(dialog, 'Specific dishes').click();
    await dialog.getByTestId('offer-save').click();
    await expect(dialog.getByText('Choose at least 1 dish')).toBeVisible();
    await expect(dialog.locator('#offer-items-search')).toBeFocused();
    await expect(page.getByTestId('offer-BADBOGO1')).toHaveCount(0);
    // Fixing it saves it.
    await dialog.getByTestId('offer-pick-butter-naan').getByRole('checkbox').check();
    await dialog.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer BADBOGO1 saved');
    await expect.poll(() => words(page.getByTestId('offer-BADBOGO1').getByTestId('offer-scope'))).toBe('1 dish');
  });

  test('creates an automatic buy 1 get 1 free offer on a category: the owner sees what it is, and a guest gets it without a code', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await dialog.getByLabel('Code').fill('breadbogo');
    await dialog.getByLabel('Offer title').fill('Breads: buy 1 get 1 free');
    await kindButton(dialog, 'Buy X get Y').click();
    await scopeButton(dialog, 'One category').click();
    await chooseOption(dialog, 'offer-category', { label: 'Breads' });
    const auto = dialog.getByRole('switch', { name: 'Apply automatically' });
    await expect(auto).not.toBeChecked();
    await expect(dialog.getByText('Guests get it without typing a code. If two offers fit, the bigger saving is used. Only one offer applies to an order.')).toBeVisible();
    // A typed offer shows its code to guests; an automatic one has none to show.
    await expect(dialog.getByTestId('offer-preview')).toContainText('Code BREADBOGO');
    await expect(dialog.getByTestId('offer-how')).toHaveCount(0);
    await auto.click();
    await expect(auto).toBeChecked();
    await expect(dialog.getByTestId('offer-preview')).not.toContainText('Code');
    await expect(dialog.getByTestId('offer-how')).toHaveText('Applies by itself, without a code.');
    await expect(dialog.getByText('A name for this offer, 4 to 16 letters or digits. Guests do not type it.')).toBeVisible();
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 1 get 1 free');
    await expect(dialog.getByTestId('offer-chip-preview')).toContainText('On Breads');
    await expect(dialog.getByTestId('offer-chip-preview')).not.toContainText('BREADBOGO');
    await shot(page, 'offer-editor-automatic', testInfo);
    await dialog.getByTestId('offer-save').click();

    await expect(page.getByTestId('snackbar')).toContainText('Offer BREADBOGO saved');
    const row = page.getByTestId('offer-BREADBOGO');
    await expect(row.getByTestId('offer-summary')).toHaveText('Buy 1 get 1 free');
    await expect.poll(() => words(row.getByTestId('offer-scope'))).toBe('Category: Breads');
    await expect(row.getByTestId('offer-scope')).toHaveAttribute('data-scope', 'category');
    await expect(row.getByTestId('offer-automatic')).toHaveText('Automatic');
    await expect(row.getByTestId('offer-status')).toContainText('Active');
    await expect(page.getByTestId('offers-list').getByRole('listitem')).toHaveCount(3); // the two seeded offers and this one
    const stored = await demoOffer(page, 'BREADBOGO');
    expect(stored).toMatchObject({ kind: 'buy_get', buyQty: 1, getQty: 1, percentOff: 100, autoApply: true, scope: { type: 'category', categoryId: 'cat-breads' } });
    expect(Date.now() - Date.parse(stored.createdAt)).toBeLessThan(120_000);
    await shot(page, 'offers-two-kinds', testInfo);

    // A guest in another tab of the same browser: the chip names it (without a code), and two breads get one free with nothing typed.
    const guest = await context.newPage();
    await openGuestMenu(guest);
    const chip = guest.getByTestId('offer-chip-BREADBOGO');
    await expect(chip.getByTestId('offer-headline')).toHaveText('Buy 1 Get 1 free');
    await expect(chip.getByTestId('offer-details')).toHaveText('On Breads');
    await expect(guest.getByTestId('offers')).not.toContainText('BREADBOGO');
    await guest.getByTestId('dish-butter-naan').getByTestId('add').click();
    await guest.getByTestId('dish-butter-naan').getByTestId('increase').click();
    await guestOpenCart(guest);
    await expect(guest.getByTestId('offer-applied')).toContainText('Offer applied: Breads: buy 1 get 1 free');
    await expect(guest.getByTestId('discount')).toHaveText('−₹60');
    await expect(guest.getByTestId('promo-applied')).toHaveCount(0);
  });

  test('picks specific dishes from a searchable list, keeps the picks while searching, and says when none are left', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    await page.getByTestId('add-offer').click();
    const dialog = page.getByRole('dialog', { name: 'Add offer' });
    await dialog.getByLabel('Code').fill('TIKKA2FOR1');
    await dialog.getByLabel('Offer title').fill('Tikka: buy 1 get 1');
    await kindButton(dialog, 'Buy X get Y').click();
    await scopeButton(dialog, 'Specific dishes').click();
    const pick = (id: string) => dialog.getByTestId(`offer-pick-${id}`).getByRole('checkbox');

    // The whole menu is listed under its categories; a search narrows it by name.
    await expect(dialog.getByTestId('offer-pick-butter-naan')).toBeVisible();
    await dialog.locator('#offer-items-search').fill('tikka');
    await expect(dialog.getByTestId('offer-pick-paneer-tikka')).toBeVisible();
    await expect(dialog.getByTestId('offer-pick-chicken-tikka')).toBeVisible();
    await expect(dialog.getByTestId('offer-pick-butter-naan')).toHaveCount(0);
    await pick('paneer-tikka').check();
    await pick('chicken-tikka').check();
    await expect(dialog.getByTestId('offer-items-count')).toHaveText('2 of 50 dishes chosen');
    // A search with no match says so; a dish picked earlier stays picked when the list changes.
    await dialog.locator('#offer-items-search').fill('zzzz');
    await expect(dialog.getByTestId('offer-items-nomatch')).toHaveText('No matches');
    await expect(dialog.getByTestId('offer-items-count')).toHaveText('2 of 50 dishes chosen');
    await dialog.locator('#offer-items-search').fill('');
    await expect(pick('paneer-tikka')).toBeChecked();
    await pick('chicken-tikka').uncheck();
    await expect(dialog.getByTestId('offer-items-count')).toHaveText('1 of 50 dishes chosen');
    await pick('butter-naan').check();
    await expect(dialog.getByTestId('offer-terms')).toHaveText('Buy 1 get 1 free');
    // The chip names the dishes, in the order they were picked.
    await expect(dialog.getByTestId('offer-chip-preview')).toContainText('On Paneer tikka, Butter naan');
    await dialog.getByTestId('offer-save').click();

    const row = page.getByTestId('offer-TIKKA2FOR1');
    await expect.poll(() => words(row.getByTestId('offer-scope'))).toBe('2 dishes');
    await expect(row.getByTestId('offer-automatic')).toHaveCount(0);
    // Editing it brings the picks back; clearing them is one tap, and the form then refuses to save.
    await page.getByTestId('edit-offer-TIKKA2FOR1').click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(editor.getByRole('button', { name: 'Specific dishes' })).toHaveAttribute('aria-pressed', 'true');
    await expect(editor.getByTestId('offer-pick-paneer-tikka').getByRole('checkbox')).toBeChecked();
    await expect(editor.getByTestId('offer-pick-butter-naan').getByRole('checkbox')).toBeChecked();
    await expect(editor.getByTestId('offer-items-count')).toHaveText('2 of 50 dishes chosen');
    await editor.getByTestId('offer-items-clear').click();
    await expect(editor.getByTestId('offer-items-count')).toHaveText('No dishes chosen yet');
    await editor.getByTestId('offer-save').click();
    await expect(editor.getByText('Choose at least 1 dish')).toBeVisible();
    await expect(editor.locator('#offer-items-search')).toBeFocused();
  });

  test('a category or dishes that left the menu are said on the offer, in the editor and on its row', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    await editDemoDb(page, (db) => {
      const base = { description: {}, percentOff: 100, minSubtotal: 0, maxDiscount: null, kind: 'buy_get', buyQty: 1, getQty: 1, autoApply: true, createdAt: '2026-12-09T00:00:00.000Z' };
      db.offers = [
        ...db.offers,
        { ...base, code: 'GONECAT1', title: { en: 'Gone category' }, scope: { type: 'category', categoryId: 'cat-deleted' } },
        { ...base, code: 'GONEDISH1', title: { en: 'Gone dishes' }, scope: { type: 'items', itemIds: ['deleted-one', 'deleted-two'] } },
        { ...base, code: 'HALFGONE1', title: { en: 'Some gone' }, scope: { type: 'items', itemIds: ['butter-naan', 'deleted-one'] } },
      ];
    });
    await page.reload();
    await expect(page.getByTestId('offer-GONECAT1')).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => words(page.getByTestId('offer-GONECAT1').getByTestId('offer-scope'))).toBe('Category removed');
    await expect.poll(() => words(page.getByTestId('offer-GONEDISH1').getByTestId('offer-scope'))).toBe('Dishes removed');
    // Dishes that are still on the menu are counted; the ones that are not, are not.
    await expect.poll(() => words(page.getByTestId('offer-HALFGONE1').getByTestId('offer-scope'))).toBe('1 dish');

    await page.getByTestId('edit-offer-GONECAT1').click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(editor.getByTestId('offer-category')).toContainText('Removed category');
    await editor.getByTestId('offer-save').click();
    await expect(editor.getByText('That category is no longer on your menu. Choose another.')).toBeVisible();
    await chooseOption(editor, 'offer-category', { label: 'Starters' });
    await editor.getByTestId('offer-save').click();
    await expect.poll(() => words(page.getByTestId('offer-GONECAT1').getByTestId('offer-scope'))).toBe('Category: Starters');

    await page.getByTestId('edit-offer-HALFGONE1').click();
    const dishes = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(dishes.getByTestId('offer-items-gone')).toHaveText('Some chosen dishes are no longer on your menu. They will be left out.');
    await expect(dishes.getByTestId('offer-items-count')).toHaveText('1 of 50 dishes chosen');
    await dishes.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer HALFGONE1 saved');
    expect((await demoOffer(page, 'HALFGONE1')).scope).toEqual({ type: 'items', itemIds: ['butter-naan'] });
  });

  test('editing the showcase offer keeps it an automatic buy 1 get 1 free offer on its dish, and keeps when it was made', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    const before = await demoOffer(page, 'KEBAB1GET1');
    expect(before).toMatchObject({ kind: 'buy_get', buyQty: 1, getQty: 1, percentOff: 100, autoApply: true });
    await page.getByTestId('edit-offer-KEBAB1GET1').click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    // The form shows the offer as it is, not as a percent offer.
    await expect(kindButton(editor, 'Buy X get Y')).toHaveAttribute('aria-pressed', 'true');
    await expect(editor.locator('#offer-percent')).toHaveCount(0);
    await expect(editor.locator('#offer-buy')).toHaveValue('1');
    await expect(editor.locator('#offer-get')).toHaveValue('1');
    await expect(freeButton(editor, 'Free')).toHaveAttribute('aria-pressed', 'true');
    await expect(scopeButton(editor, 'Specific dishes')).toHaveAttribute('aria-pressed', 'true');
    await expect(editor.getByTestId('offer-pick-hara-bhara-kebab').getByRole('checkbox')).toBeChecked();
    await expect(editor.getByTestId('offer-items-count')).toHaveText('1 of 50 dishes chosen');
    await expect(editor.getByRole('switch', { name: 'Apply automatically' })).toBeChecked();
    await expect(editor.getByTestId('offer-how')).toBeVisible();

    // Saving it with a new title changes nothing about its rule.
    await editor.getByLabel('Offer title').fill('Kebabs: buy 1 get 1 free');
    await editor.getByTestId('offer-save').click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer KEBAB1GET1 saved');
    const row = page.getByTestId('offer-KEBAB1GET1');
    await expect(row).toContainText('Kebabs: buy 1 get 1 free');
    await expect(row.getByTestId('offer-summary')).toHaveText('Buy 1 get 1 free');
    await expect.poll(() => words(row.getByTestId('offer-scope'))).toBe('1 dish');
    await expect(row.getByTestId('offer-automatic')).toBeVisible();
    const after = await demoOffer(page, 'KEBAB1GET1');
    expect(after).toMatchObject({ kind: 'buy_get', buyQty: 1, getQty: 1, percentOff: 100, autoApply: true, scope: { type: 'items', itemIds: ['hara-bhara-kebab'] } });
    expect(after.createdAt).toBe(before.createdAt);
    expect(after.title.en).toBe('Kebabs: buy 1 get 1 free');

    // Pausing it with the switch on the row keeps it a buy X get Y offer too.
    await page.getByRole('switch', { name: 'Offer KEBAB1GET1 active' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('Offer KEBAB1GET1 is paused');
    expect(await demoOffer(page, 'KEBAB1GET1')).toMatchObject({ kind: 'buy_get', autoApply: true, isActive: false, scope: { type: 'items', itemIds: ['hara-bhara-kebab'] } });

    // Changing what the guest gets: buy 1 get 1 free becomes buy 1 get 2 at half price.
    await page.getByTestId('edit-offer-KEBAB1GET1').click();
    const again = page.getByRole('dialog', { name: 'Edit offer' });
    await again.locator('#offer-get').fill('2');
    await freeButton(again, 'Half price').click();
    await again.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-KEBAB1GET1').getByTestId('offer-summary')).toHaveText('Buy 1 get 2 at half price');
    expect(await demoOffer(page, 'KEBAB1GET1')).toMatchObject({ kind: 'buy_get', buyQty: 1, getQty: 2, percentOff: 50, createdAt: before.createdAt });
  });

  test('an offer can be turned from one kind into the other, and a percent offer made automatic', async ({ page }) => {
    await openAdmin(page, '/admin/offers');
    // WELCOME10 (a typed code) becomes automatic: it keeps its percent, its minimum and its cap.
    await page.getByTestId('edit-offer-WELCOME10').click();
    const editor = page.getByRole('dialog', { name: 'Edit offer' });
    await expect(kindButton(editor, 'Percentage discount')).toHaveAttribute('aria-pressed', 'true');
    await expect(editor.locator('#offer-percent')).toHaveValue('10');
    await editor.getByRole('switch', { name: 'Apply automatically' }).click();
    await editor.getByTestId('offer-save').click();
    const row = page.getByTestId('offer-WELCOME10');
    await expect(row.getByTestId('offer-automatic')).toBeVisible();
    await expect(row.getByTestId('offer-summary')).toHaveText('10% off · min ₹300 · up to ₹100');
    expect(await demoOffer(page, 'WELCOME10')).toMatchObject({ kind: 'percent', percentOff: 10, autoApply: true, scope: { type: 'all' }, buyQty: null, getQty: null });

    // KEBAB1GET1 becomes a percent offer: the counts and the dishes it counted are gone, its time is not.
    const made = (await demoOffer(page, 'KEBAB1GET1')).createdAt;
    await page.getByTestId('edit-offer-KEBAB1GET1').click();
    const second = page.getByRole('dialog', { name: 'Edit offer' });
    await kindButton(second, 'Percentage discount').click();
    await second.locator('#offer-percent').fill('20');
    await second.getByTestId('offer-save').click();
    await expect(page.getByTestId('offer-KEBAB1GET1').getByTestId('offer-summary')).toHaveText('20% off · no minimum · no limit');
    await expect.poll(() => words(page.getByTestId('offer-KEBAB1GET1').getByTestId('offer-scope'))).toBe('Whole menu');
    expect(await demoOffer(page, 'KEBAB1GET1')).toMatchObject({ kind: 'percent', percentOff: 20, buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: true, createdAt: made });
  });

  test('the activity log says in a sentence what changed in the rule of an offer', () => {
    const base: DescribeBase = {
      t: (key, vars) => `${key}${vars ? ` ${JSON.stringify(vars)}` : ''}`,
      currency: (n) => `₹${n}`,
      date: (iso) => iso,
      list: (items) => items.join(' and '),
    };
    const say = (changes: Record<string, unknown>) =>
      describeEntry({ id: '1', at: '2026-12-10T10:00:00.000Z', actor: null, action: 'update', entity: 'offers', entityId: null, changes: { _label: 'BOGO1234', ...changes } } as Parameters<typeof describeEntry>[0], base, 'Asha').text;
    expect(say({ auto_apply: { from: false, to: true } })).toContain('adminCatalog.activity.offerAutoOn');
    expect(say({ auto_apply: { from: true, to: false } })).toContain('adminCatalog.activity.offerAutoOff');
    expect(say({ kind: { from: 'percent', to: 'buy_get' }, buy_qty: { from: null, to: 1 }, get_qty: { from: null, to: 1 } })).toContain('adminCatalog.activity.offerBecameBuyGet');
    expect(say({ kind: { from: 'buy_get', to: 'percent' }, buy_qty: { from: 1, to: null } })).toContain('adminCatalog.activity.offerBecamePercent');
    expect(say({ buy_qty: { from: 1, to: 2 } })).toContain('adminCatalog.activity.offerQuantities');
    expect(say({ scope_kind: { from: 'all', to: 'items' }, scope_item_ids: { from: [], to: ['a'] } })).toContain('adminCatalog.activity.offerScope');
    // Never the raw JSON of the dish list.
    expect(say({ scope_item_ids: { from: [], to: ['a-dish-id'] } })).not.toContain('a-dish-id');
    // Several things at once name them in words, each once.
    const several = say({ auto_apply: { from: false, to: true }, scope_kind: { from: 'all', to: 'category' }, scope_category_id: { from: null, to: 'c' }, title: { from: 'a', to: 'b' } });
    expect(several).toContain('adminOrders.activity.s.offerFields');
    expect(several).toContain('adminCatalog.activity.fieldAuto');
  });
});

// ── Every width, every language, both themes ───────────────────────────────────────────────────────────────────────────────────
test.describe('Layout and accessibility', () => {
  for (const lang of LANGUAGES) {
    test(`both screens and their dialogs hold up in ${lang}`, async ({ page }, testInfo) => {
      test.setTimeout(150_000);
      const errors = watchErrors(page);
      await openAdmin(page, '/admin/menu', lang);
      await expectLayoutHolds(page, `menu ${lang}`);
      await shot(page, `menu-${lang}`, testInfo);

      // The filters open, with a search and a view that is changed, then a selection and its bar.
      await openFilters(page);
      await expectLayoutHolds(page, `filters ${lang}`);
      await shot(page, `filters-${lang}`, testInfo);
      await page.getByTestId('filter-diet-veg').click();
      await page.getByTestId('filter-diet-none').click();
      await expect(page.getByTestId('reorder-off')).toBeVisible();
      await expectLayoutHolds(page, `filtered ${lang}`);
      await page.getByTestId('select-all-view').getByRole('checkbox').check();
      await expect(page.getByTestId('bulk-bar')).toBeVisible();
      await expectLayoutHolds(page, `bulk ${lang}`);
      await shot(page, `bulk-${lang}`, testInfo);
      await page.getByTestId('bulk-clear').click();
      await page.getByTestId('clear-filters').click();

      // The row's menu, and a price in the middle of being changed.
      await page.getByTestId('more-dal-makhani').click();
      await expect(page.getByRole('menu')).toBeVisible();
      // The menu grows into place; its items are measured once it has.
      await page.waitForTimeout(500);
      await expectLayoutHolds(page, `row menu ${lang}`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toHaveCount(0);
      await page.getByTestId('price-dal-makhani').click();
      await page.getByTestId('price-input-dal-makhani').fill('abc');
      await page.getByTestId('price-input-dal-makhani').press('Enter');
      await expect(page.getByTestId('price-form-dal-makhani').getByRole('alert')).toBeVisible();
      await expectLayoutHolds(page, `price edit ${lang}`);
      await page.keyboard.press('Escape');

      // The dish editor with every check failing and long text typed, which is the longest it gets.
      await page.getByTestId('add-dish').click();
      const editor = page.getByTestId('dish-editor');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByTestId('dish-save').click();
      await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
      await expectLayoutHolds(page, `dish editor ${lang}`);
      await shot(page, `dish-editor-${lang}`, testInfo);

      // The same form with a card of every kind, the thali template, the other languages open, three tags, and a save that finds problems.
      await openEveryOptionCard(page);
      await expectLayoutHolds(page, `dish editor options ${lang}`);
      await shot(page, `dish-editor-options-${lang}`, testInfo);
      await page.keyboard.press('Escape');
      await expect(editor).toHaveCount(0);

      await page.getByTestId('edit-dal-makhani').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectLayoutHolds(page, `edit dish ${lang}`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await page.getByTestId('import-csv').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await chooseCsv(page, 'menu.csv', 'category,name,price\nChaat,Pani puri,50\nChaat,,40\n');
      await expect(page.getByTestId('import-problems')).toBeVisible();
      await expectLayoutHolds(page, `import ${lang}`);
      await shot(page, `import-${lang}`, testInfo);
      await page.getByTestId('import-start').click();
      await expect(page.getByTestId('import-result')).toBeVisible();
      await expectLayoutHolds(page, `import result ${lang}`);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await page.getByTestId('manage-categories').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectLayoutHolds(page, `categories ${lang}`);
      await shot(page, `categories-${lang}`, testInfo);
      await page.getByTestId('category-add').click();
      await page.getByTestId('category-save').click();
      await expectLayoutHolds(page, `category editor ${lang}`);
      await page.keyboard.press('Escape');
      await page.getByTestId('category-delete-cat-desserts').click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await expectLayoutHolds(page, `delete category ${lang}`);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await openAdmin(page, '/admin/offers', lang);
      await expectLayoutHolds(page, `offers ${lang}`);
      await shot(page, `offers-${lang}`, testInfo);
      await page.getByTestId('add-offer').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByTestId('offer-save').click();
      await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
      await expectLayoutHolds(page, `offer editor ${lang}`);
      await shot(page, `offer-editor-${lang}`, testInfo);
      // The buy X get Y form is the longest the editor gets.
      await openLongestOfferEditor(page);
      await expectLayoutHolds(page, `offer editor buy get ${lang}`);
      await shot(page, `offer-editor-buy-get-${lang}`, testInfo);
      expect(errors).toEqual([]);
    });

    test(`no serious accessibility violations in ${lang} (light and dark)`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const appearance of ['light', 'dark'] as const) {
        await setTheme(page, { appearance });
        await openAdmin(page, '/admin/menu', lang);
        await waitForMode(page, appearance);
        expect(await seriousViolations(page), `menu ${lang} ${appearance}`).toEqual([]);

        // With the filters open and a selection made (the bar, the checked rows, the helper text).
        await openFilters(page);
        await page.getByTestId('filter-diet-veg').click();
        await page.getByTestId('filter-popular').click();
        await tick(page, 'paneer-tikka');
        await expect(page.getByTestId('bulk-bar')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `menu filtered and selected ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('bulk-clear').click();
        await page.getByTestId('clear-filters').click();

        await page.getByTestId('more-dal-makhani').click();
        await expect(page.getByRole('menu')).toBeVisible();
        expect(await seriousViolations(page), `row menu ${lang} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');

        await page.getByTestId('add-dish').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByTestId('dish-save').click();
        await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `dish editor ${lang} ${appearance}`).toEqual([]);
        await openEveryOptionCard(page);
        await settle(page);
        expect(await seriousViolations(page), `dish editor options ${lang} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await page.getByTestId('import-csv').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await chooseCsv(page, 'menu.csv', 'category,name,price\nChaat,Pani puri,50\nChaat,,40\n');
        await expect(page.getByTestId('import-problems')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `import ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('import-start').click();
        await expect(page.getByTestId('import-result')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `import result ${lang} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await page.getByTestId('manage-categories').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `categories ${lang} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);

        await openAdmin(page, '/admin/offers', lang);
        await waitForMode(page, appearance);
        expect(await seriousViolations(page), `offers ${lang} ${appearance}`).toEqual([]);
        await page.getByTestId('add-offer').click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByTestId('offer-save').click();
        await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), `offer editor ${lang} ${appearance}`).toEqual([]);
        await openLongestOfferEditor(page);
        expect(await seriousViolations(page), `offer editor buy get ${lang} ${appearance}`).toEqual([]);
      }
    });
  }
});
