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
import { chooseOption } from './helpers/select';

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
          { id: 'i1', categoryId: 'c1', name: { en: 'Paneer tikka', hi: 'पनीर टिक्का', gu: 'પનીર ટીક્કા' }, description: { en: 'Grilled, "smoky"', hi: 'ग्रिल्ड' }, price: 260.5, imageUrl: null, dietary: 'veg' as const, isAvailable: true, isPopular: true },
          { id: 'i2', categoryId: 'c1', name: { en: '=SUM(1,2)' }, description: {}, price: 10, imageUrl: null, dietary: null, isAvailable: false, isPopular: false },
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
    await expect(count(page)).toHaveText('14 of 14 dishes');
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
    await expect(count(page)).toHaveText('2 of 14 dishes');
    await searchBox(page).fill('मखनी');
    await expect.poll(() => rowIds(page)).toEqual(['dal-makhani']);
    await searchBox(page).fill('પનીર');
    await expect(count(page)).toHaveText('2 of 14 dishes');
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
    await expect(count(page)).toHaveText('2 of 14 dishes');
    await expect(page).toHaveURL(/[?&]cat=cat-breads/, { timeout: 15_000 });
    await chooseOption(page, 'filter-category', '');

    // Dietary markers combine: veg or egg.
    await page.getByTestId('filter-diet-egg').click();
    await expect.poll(() => rowIds(page)).toEqual(['egg-bhurji']);
    await page.getByTestId('filter-diet-veg').click();
    await expect(count(page)).toHaveText('11 of 14 dishes');
    await page.getByTestId('filter-diet-veg').click();
    await page.getByTestId('filter-diet-egg').click();
    await page.getByTestId('filter-diet-non_veg').click();
    await expect(count(page)).toHaveText('3 of 14 dishes');
    await expect(page.getByTestId('filter-diet-non_veg')).toHaveAttribute('aria-checked', 'true');

    // Availability, popular, and a sort, all together.
    await page.getByTestId('filter-avail').getByRole('button', { name: 'Available', exact: true }).click();
    await expect.poll(() => rowIds(page)).toEqual(['chicken-tikka', 'butter-chicken']);
    await page.getByTestId('filter-popular').click();
    await expect(count(page)).toHaveText('2 of 14 dishes');
    await chooseOption(page, 'filter-sort', 'price-desc');
    await expect.poll(() => rowIds(page, 'cat-starters')).toEqual(['chicken-tikka']);
    await expect(page).toHaveURL(/diet=non_veg/, { timeout: 15_000 });
    await expect(page).toHaveURL(/avail=available/);
    await expect(page).toHaveURL(/pop=1/);
    await expect(page).toHaveURL(/sort=price-desc/);

    // A reload keeps every filter, and so does a shared link.
    await page.reload();
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    await expect(count(page)).toHaveText('2 of 14 dishes');
    await openFilters(page);
    await expect(page.getByTestId('filter-popular')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#filter-sort')).toHaveAttribute('data-value', 'price-desc');

    // Clearing goes back to the whole menu and a clean address.
    await page.getByTestId('clear-filters').click();
    await expect(count(page)).toHaveText('14 of 14 dishes');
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
    await expect(count(page)).toHaveText('14 of 14 dishes');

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
    await expect(count(page)).toHaveText('15 of 15 dishes');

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
    await expect(count(page)).toHaveText('15 of 15 dishes');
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
    expect(await groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks']);
    await expect(page.getByTestId('group-up-cat-starters')).toBeDisabled();
    await expect(page.getByTestId('group-down-cat-drinks')).toBeDisabled();
    await page.getByTestId('group-up-cat-drinks').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('snackbar')).toContainText('Drinks is now number 4');
    await expect.poll(() => groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-drinks', 'cat-desserts']);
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
    expect(await groupIds(page)).toEqual(['cat-starters', 'cat-mains', 'cat-breads', 'cat-drinks', 'cat-desserts']);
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
    await expect(count(page)).toHaveText('3 of 14 dishes');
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
    await expect(page.getByTestId('bulk-count')).toHaveText('14 selected');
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
    await expect(count(page)).toHaveText('12 of 12 dishes');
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
    expect(await order()).toEqual(['Starters', 'Main course', 'Breads', 'Desserts', 'Drinks']);
    await shot(page, 'categories', testInfo);

    await manager.getByRole('button', { name: 'Move Drinks up' }).click();
    await expect(page.getByTestId('snackbar')).toContainText('Drinks is now number 4');
    expect(await order()).toEqual(['Starters', 'Main course', 'Breads', 'Drinks', 'Desserts']);
    // Focus stays on the same arrow so the keyboard can keep moving it.
    await expect(manager.getByRole('button', { name: 'Move Drinks up' })).toBeFocused();
    await expect(manager.getByRole('button', { name: 'Move Starters up' })).toBeDisabled();
    await expect(manager.getByRole('button', { name: 'Move Desserts down' })).toBeDisabled();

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
    expect(await order()).toEqual(['Starters', 'Main course', 'Naan and roti', 'Drinks']);
    await manager.getByTestId('category-manager-done').click();
    await expect(page.getByTestId('dish-row-gulab-jamun')).toHaveCount(0);

    const guest = await context.newPage();
    await openGuestMenu(guest);
    await expect(guest.getByTestId('dish-gulab-jamun')).toHaveCount(0);
    await expect(guest.getByTestId('category-cat-desserts')).toHaveCount(0);
    // Each chip's text starts with its (decorative) check glyph when selected.
    const chips = (await guest.getByTestId('category-nav').getByRole('checkbox').allTextContents()).map((c) => c.replace(/^check/, ''));
    expect(chips).toEqual(['Starters', 'Main course', 'Naan and roti', 'Drinks']);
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
    expect(records).toHaveLength(15);
    const fish = records.find((r) => r[1] === 'Fish tikka')!;
    expect(fish.slice(0, 7)).toEqual(['Starters', 'Fish tikka', 'River fish with ajwain and lemon, finished in the tandoor.', '380', 'non-veg', 'no', 'no']);
    expect(fish[7]).toBe('फिश टिक्का');
    expect(fish[8]).toBe('ફિશ ટીક્કા');
    await expect(page.getByTestId('snackbar')).toContainText('14 dishes downloaded');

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
    await expect(count(page)).toHaveText('16 of 16 dishes');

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
    await expect(count(page)).toHaveText('1,213 of 1,213 dishes');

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
    await expect(count(page)).toHaveText('1 of 1,213 dishes');
    expect(Date.now() - started).toBeLessThan(3000);
    await expect(page.getByTestId(/^dish-row-/)).toHaveCount(1);
    await expect(page.getByTestId(/^dish-row-/)).toContainText('Dish 0599');
    // A word that is in every dish draws a page of each section, not the lot.
    await searchBox(page).fill('description');
    await expect(count(page)).toHaveText('1,199 of 1,213 dishes');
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
    await shot(page, 'offers', testInfo);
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
    await expect(page.getByTestId('offers-list').getByRole('listitem')).toHaveCount(2);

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
    await expect(page.getByTestId('offers-list').getByRole('listitem')).toHaveCount(2);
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
      await page.getByTestId('category-delete-cat-starters').click();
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
      }
    });
  }
});
