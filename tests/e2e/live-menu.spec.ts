// The menu screen against the REAL Supabase project, in the isolated e2e-menu restaurant: a real sign-in, a photo that goes to storage
// and comes back as a public link, the guest menu seeing every change, an import with good and bad rows, filters kept in the address,
// a dish deleted after it was ordered, a cook kept out, and a menu of 300+ dishes.
//
// Each project (mobile, laptop, ...) works on dishes whose names end in its own tag, so two projects can run at once, and every test
// cleans up after itself; the restaurant's own sample menu is only read. Setup and clean-up use the service key from .env.local from
// Node: it is never given to the browser.
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { dishCard, LIVE_READY, LIVE_SKIP_REASON, openGuestMenu, signInLive, tenantId, tenantSlug } from './helpers/live';
import { settle } from './helpers/app';
import { chooseOption } from './helpers/select';

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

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

// ── Setup that only the service key can do ─────────────────────────────────────────────────────────────────────────────────────
const env = readEnv();
const restaurantId = () => tenantId('menu');

function service(): SupabaseClient {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

const must = <T>(result: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as T;
};

async function categoryId(db: SupabaseClient, name: string): Promise<string> {
  const rows = must(await db.from('categories').select('id, name').eq('restaurant_id', restaurantId()), 'categories') as { id: string; name: string }[];
  const found = rows.find((c) => c.name === name);
  if (!found) throw new Error(`The e2e-menu restaurant has no "${name}" category: node scripts/tenants.mjs e2e-setup menu`);
  return found.id;
}

/** A dish row with every key set, so a bulk insert never sends null for a key a row left out. */
const dishRow = (category: string, sort: number, name: string, price: number, extra: Record<string, unknown> = {}) => ({
  restaurant_id: restaurantId(),
  category_id: category,
  sort_order: sort,
  name,
  description: null,
  price,
  dietary: 'veg',
  is_available: true,
  is_popular: false,
  translations: {},
  ...extra,
});

async function addDishes(db: SupabaseClient, rows: ReturnType<typeof dishRow>[]) {
  for (let at = 0; at < rows.length; at += 150) must(await db.from('menu_items').insert(rows.slice(at, at + 150)), 'insert dishes');
}

/** Removes everything this project's tests made: dishes and categories carry the tag in their names. */
async function cleanUp(db: SupabaseClient, tag: string) {
  must(await db.from('menu_items').delete().eq('restaurant_id', restaurantId()).like('name', `% ${tag}%`), 'delete dishes');
  must(await db.from('categories').delete().eq('restaurant_id', restaurantId()).like('name', `% ${tag}%`), 'delete categories');
}

// ── Helpers on the page ────────────────────────────────────────────────────────────────────────────────────────────────────────
const searchBox = (page: Page) => page.locator('[role="search"] input');
const count = (page: Page) => page.getByTestId('result-count');

async function openMenu(page: Page, query = '') {
  await page.goto(`/admin/menu${query}`);
  await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 60_000 });
  await expect(count(page)).toBeVisible({ timeout: 60_000 });
  await settle(page);
}

async function openFilters(page: Page) {
  if (!(await page.getByTestId('filters-panel').isVisible())) await page.getByTestId('filters-toggle').click();
  await expect(page.getByTestId('filters-panel')).toBeVisible();
}

/** Opens the guest menu of the test restaurant with the guest's language chosen. */
async function guestMenu(page: Page, lang?: 'hi' | 'gu') {
  await page.goto(`/r/${tenantSlug('menu')}?table=2${lang ? `&lang=${lang}` : ''}`);
  await page.waitForURL(`**/r/${tenantSlug('menu')}/menu`, { timeout: 45_000 });
  await page.locator('[data-testid^="dish-"]').first().waitFor({ timeout: 45_000 });
}

/** The address of the picture on a dish card, with a possible image-optimiser wrapper taken off. */
async function imageUrlOf(card: ReturnType<typeof dishCard>): Promise<string> {
  const src = (await card.locator('img').first().getAttribute('src')) ?? '';
  return src.startsWith('/_next/image') ? decodeURIComponent(new URL(src, 'http://x').searchParams.get('url') ?? '') : src;
}

let tag = '';
let db: SupabaseClient;

test.describe('live menu management', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.describe.configure({ mode: 'serial', timeout: 240_000 });

  test.beforeAll(async ({}, info: TestInfo) => {
    if (!LIVE_READY) return;
    tag = `${info.project.name}${Date.now().toString(36)}`;
    db = service();
    const starters = await categoryId(db, 'Starters');
    await addDishes(db, [
      dishRow(starters, 100, `Toggle ${tag}`, 120),
      dishRow(starters, 101, `Bulk one ${tag}`, 110),
      dishRow(starters, 102, `Bulk two ${tag}`, 130),
      dishRow(starters, 103, `Bulk three ${tag}`, 140),
      dishRow(starters, 104, `Sort low ${tag}`, 100),
      dishRow(starters, 105, `Sort high ${tag}`, 300),
      dishRow(starters, 106, `Ordered ${tag}`, 150),
    ]);
  });

  test.afterAll(async () => {
    if (LIVE_READY && db) await cleanUp(db, tag);
  });

  test('adds a dish with a Hindi name and a photo; the photo is stored as a public link and the guest sees both', async ({ page, browser }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    const english = `Lasan paneer ${tag}`;
    const hindi = `लहसुन पनीर ${tag}`;
    await dialog.getByLabel('Dish name').fill(english);
    await dialog.getByLabel('Description').fill('Paneer with roasted garlic.');
    await dialog.getByRole('tab', { name: 'हिन्दी' }).click();
    await dialog.getByLabel('Dish name').fill(hindi);
    await dialog.getByLabel('Description').fill('भुने लहसुन के साथ पनीर।');
    await dialog.getByLabel('Price').fill('215.50');
    await chooseOption(dialog, 'dish-category', { label: 'Starters' });
    await dialog.getByRole('button', { name: 'Veg', exact: true }).click();
    await dialog.getByRole('button', { name: 'Medium', exact: true }).click();
    await dialog.getByLabel('Prep time (minutes)').fill('14');
    await dialog.getByTestId('dropzone-input').setInputFiles({ name: 'lasan.png', mimeType: 'image/png', buffer: samplePng() });
    await expect(dialog.getByTestId('dropzone-preview')).toBeVisible();
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText(`${english} added`, { timeout: 60_000 });
    await expect(dialog).toHaveCount(0);

    // In the admin: the row, with its facts, and a picture that is a link, not the data it was uploaded as.
    const row = page.getByTestId(/^dish-row-/).filter({ hasText: english });
    await expect(row).toContainText('Medium');
    await expect(row).toContainText('14 min');
    const thumb = row.locator('img').first();
    await expect(thumb).toBeVisible();

    // The guest menu is where it must show: public link, never a data: URL, and it really serves an image.
    const guest = await (await browser.newContext()).newPage();
    await guestMenu(guest);
    const card = dishCard(guest, english);
    await expect(card).toContainText('₹215.50');
    await expect(card.locator('img').first()).toBeVisible({ timeout: 30_000 });
    const url = await imageUrlOf(card);
    expect(url.startsWith('data:'), `the photo was stored as ${url.slice(0, 30)}`).toBe(false);
    expect(url).toMatch(/^https:\/\/.+\/storage\/v1\/object\/public\/media\/.+\.(webp|png|jpg)$/);
    const served = await guest.request.get(url);
    expect(served.status()).toBe(200);
    expect(served.headers()['content-type']).toMatch(/^image\//);
    // The same link is what the database holds.
    const stored = must(await db.from('menu_items').select('image_url, name, translations, spice_level, prep_minutes').eq('restaurant_id', restaurantId()).eq('name', english).single(), 'read dish') as {
      image_url: string;
      translations: { hi?: { name?: string } };
      spice_level: number;
      prep_minutes: number;
    };
    expect(stored.image_url).toBe(url);
    expect(stored.translations.hi?.name).toBe(hindi);
    expect([stored.spice_level, stored.prep_minutes]).toEqual([1, 14]);

    // A Hindi-reading guest sees the Hindi name.
    await guestMenu(guest, 'hi');
    await expect(guest.locator(`article[aria-label="${hindi}"]`).first()).toBeVisible({ timeout: 30_000 });
  });

  test('a switch makes a dish sold out for the guest, and back', async ({ page, browser }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page, `?q=${encodeURIComponent(`Toggle ${tag}`)}`);
    const toggle = page.getByRole('switch', { name: `Toggle ${tag} available` });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(page.getByTestId('snackbar')).toContainText(`Toggle ${tag} is now sold out`, { timeout: 30_000 });
    await expect(toggle).not.toBeChecked();

    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'menu', 2);
    await expect(dishCard(guest, `Toggle ${tag}`)).toContainText('Sold out');
    await expect(dishCard(guest, `Toggle ${tag}`).getByTestId('add')).toHaveCount(0);

    await toggle.click();
    await expect(page.getByTestId('snackbar')).toContainText(`Toggle ${tag} is available again`);
    await guest.reload();
    await expect(dishCard(guest, `Toggle ${tag}`).getByTestId('add')).toBeVisible({ timeout: 30_000 });
    // It is in the database, not just on the screen.
    await page.reload();
    await expect(page.getByRole('switch', { name: `Toggle ${tag} available` })).toBeChecked({ timeout: 60_000 });
  });

  test('bulk: select the dishes of a search, mark them sold out, then popular, and the guest follows', async ({ page, browser }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    // Every word is searched for, so the shared word and the tag find the three dishes of this project.
    await searchBox(page).fill(`bulk ${tag}`);
    await expect(count(page)).toContainText(/^3 of \d+ dishes$/, { timeout: 30_000 });
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText('3 selected');
    await page.getByTestId('bulk-soldout').click();
    await expect(page.getByTestId('snackbar')).toContainText('3 dishes marked sold out', { timeout: 30_000 });
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);

    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'menu', 2);
    for (const name of ['Bulk one', 'Bulk two', 'Bulk three']) await expect(dishCard(guest, `${name} ${tag}`)).toContainText('Sold out');

    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await page.getByTestId('bulk-popular').click();
    await expect(page.getByTestId('snackbar')).toContainText('3 dishes marked popular', { timeout: 30_000 });
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await page.getByTestId('bulk-available').click();
    await expect(page.getByTestId('snackbar')).toContainText('3 dishes marked available', { timeout: 30_000 });
    // After a reload the database agrees with the screen.
    await page.reload();
    await expect(count(page)).toContainText(/^3 of \d+ dishes$/, { timeout: 60_000 });
    const rows = must(await db.from('menu_items').select('is_available, is_popular').eq('restaurant_id', restaurantId()).like('name', `Bulk % ${tag}`), 'read dishes') as { is_available: boolean; is_popular: boolean }[];
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.is_available && r.is_popular)).toBe(true);
  });

  test('imports a spreadsheet with good and bad rows, and importing it again updates instead of adding', async ({ page, browser }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    const category = `Imported ${tag}`;
    const csv =
      '﻿' +
      [
        'category,name,description,price,dietary,available,popular',
        `${category},Samosa ${tag},"Crisp, fried",45,veg,yes,yes`,
        `${category.toLowerCase()},Kachori ${tag},,"₹1,200",non-veg,,`,
        `${category},Dhokla ${tag},Steamed,85.50,vegetarian,no,`,
        `${category},,Missing name,50,,,`,
        `${category},Bhel ${tag},,abc,,,`,
        `,Orphan ${tag},,40,,,`,
      ].join('\r\n');
    await page.getByTestId('import-csv').click();
    const dialog = page.getByRole('dialog', { name: 'Import dishes from CSV' });
    await dialog.getByTestId('import-file').setInputFiles({ name: 'menu.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') });
    await expect(dialog.getByTestId('import-rowcount')).toHaveText('Rows found: 6');
    await expect(dialog.getByTestId('import-problems')).toContainText('Rows that will be skipped: 3');
    await dialog.getByTestId('import-start').click();
    const result = dialog.getByTestId('import-result');
    await expect(result).toBeVisible({ timeout: 60_000 });
    await expect(result.getByTestId('import-added')).toHaveText('3');
    await expect(result.getByTestId('import-updated')).toHaveText('0');
    await expect(result.getByTestId('import-categories')).toHaveText('1');
    await expect(result.getByTestId('import-skipped')).toHaveText('3');
    expect(await result.getByTestId('import-error-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-row')))).toEqual(['5', '6', '7']);
    await dialog.getByTestId('import-close').click();

    // What the live database made of it.
    const made = must(await db.from('menu_items').select('name, price, dietary, is_available, is_popular').eq('restaurant_id', restaurantId()).like('name', `% ${tag}`).in('name', [`Samosa ${tag}`, `Kachori ${tag}`, `Dhokla ${tag}`]), 'read import') as {
      name: string;
      price: number;
      dietary: string | null;
      is_available: boolean;
      is_popular: boolean;
    }[];
    const byName = Object.fromEntries(made.map((m) => [m.name, m]));
    expect(Number(byName[`Samosa ${tag}`].price)).toBe(45);
    expect(byName[`Samosa ${tag}`].is_popular).toBe(true);
    expect(Number(byName[`Kachori ${tag}`].price)).toBe(1200);
    expect(byName[`Kachori ${tag}`].dietary).toBe('non_veg');
    expect(Number(byName[`Dhokla ${tag}`].price)).toBe(85.5);
    expect(byName[`Dhokla ${tag}`].dietary).toBe('veg');
    expect(byName[`Dhokla ${tag}`].is_available).toBe(false);

    // The guest menu has the new category.
    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'menu', 2);
    await expect(guest.getByTestId('category-nav')).toContainText(category);
    await expect(dishCard(guest, `Kachori ${tag}`)).toContainText('₹1,200');
    await expect(dishCard(guest, `Dhokla ${tag}`)).toContainText('Sold out');

    // The same file again: the same three dishes are updated, none added.
    await page.getByTestId('import-csv').click();
    const again = page.getByRole('dialog', { name: 'Import dishes from CSV' });
    await again.getByTestId('import-file').setInputFiles({ name: 'menu.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') });
    await again.getByTestId('import-start').click();
    await expect(again.getByTestId('import-result').getByTestId('import-updated')).toHaveText('3', { timeout: 60_000 });
    await expect(again.getByTestId('import-result').getByTestId('import-added')).toHaveText('0');
    await expect(again.getByTestId('import-result').getByTestId('import-categories')).toHaveText('0');
  });

  test('search, filters and sort live in the address: they survive a reload and a shared link', async ({ page }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    await searchBox(page).fill(`sort ${tag}`);
    await openFilters(page);
    await chooseOption(page, 'filter-sort', 'price-desc');
    await page.getByTestId('filter-avail').getByRole('button', { name: 'Available', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`q=sort(\\+|%20)${tag}`), { timeout: 30_000 });
    await expect(page).toHaveURL(/sort=price-desc/);
    await expect(page).toHaveURL(/avail=available/);
    await expect(count(page)).toContainText(/^2 of \d+ dishes$/);
    const names = () => page.locator('[data-testid^="dish-row-"]').evaluateAll((els) => els.map((e) => e.textContent ?? ''));
    await expect.poll(async () => (await names()).map((n) => (n.includes('Sort high') ? 'high' : n.includes('Sort low') ? 'low' : '?'))).toEqual(['high', 'low']);

    await page.reload();
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 60_000 });
    await expect(count(page)).toContainText(/^2 of \d+ dishes$/, { timeout: 60_000 });
    await expect(searchBox(page)).toHaveValue(`sort ${tag}`);
    await openFilters(page);
    await expect(page.locator('#filter-sort')).toHaveAttribute('data-value', 'price-desc');

    // Moving is off while the view is changed, and says why.
    await expect(page.getByTestId('reorder-off')).toBeVisible();
    await page.getByTestId('clear-filters').click();
    await expect(page).not.toHaveURL(/sort=|avail=|q=/, { timeout: 30_000 });
    await expect(page.getByTestId('reorder-off')).toHaveCount(0);
  });

  test('moves a dish up within its category, and the guest menu has the new order', async ({ page, browser }) => {
    const mine = must(await db.from('menu_items').select('id, name').eq('restaurant_id', restaurantId()).in('name', [`Sort high ${tag}`, `Ordered ${tag}`]), 'read dishes') as { id: string; name: string }[];
    const ordered = mine.find((m) => m.name.startsWith('Ordered'))!;
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    // Only this project's two dishes matter; the other rows of the category may be another project's.
    const mineInOrder = async () =>
      (await page.locator('[data-testid^="dish-row-"]').evaluateAll((els) => els.map((e) => e.textContent ?? '')))
        .map((text) => (text.includes(`Sort high ${tag}`) ? 'Sort high' : text.includes(`Ordered ${tag}`) ? 'Ordered' : ''))
        .filter(Boolean);
    await expect.poll(mineInOrder, { timeout: 30_000 }).toEqual(['Sort high', 'Ordered']);
    await page.getByTestId(`up-${ordered.id}`).click();
    await expect.poll(mineInOrder, { timeout: 30_000 }).toEqual(['Ordered', 'Sort high']);
    // It is saved, not just redrawn: the database has the new order, and a reload shows it.
    await expect
      .poll(async () => {
        const rows = must(await db.from('menu_items').select('name, sort_order').eq('restaurant_id', restaurantId()).in('name', [`Ordered ${tag}`, `Sort high ${tag}`]), 'read order') as { name: string; sort_order: number }[];
        return rows.sort((x, y) => x.sort_order - y.sort_order).map((r) => r.name.split(' ')[0]);
      })
      .toEqual(['Ordered', 'Sort']);
    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'menu', 2);
    const names = await guest.locator('article[data-testid^="dish-"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
    expect(names.indexOf(`Ordered ${tag}`)).toBeGreaterThanOrEqual(0);
    expect(names.indexOf(`Ordered ${tag}`)).toBeLessThan(names.indexOf(`Sort high ${tag}`));
  });

  test('deletes a dish that has already been ordered: the old order still works for the guest', async ({ page, browser }) => {
    // 1. A guest orders it.
    const guest = await (await browser.newContext()).newPage();
    const name = `Ordered ${tag}`;
    await openGuestMenu(guest, 'menu', 3);
    await dishCard(guest, name).getByTestId('add').click();
    await guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).first().click();
    await guest.waitForURL('**/cart');
    await guest.getByTestId('place-order').click();
    await guest.waitForURL('**/success?order=*', { timeout: 60_000 });
    const successUrl = guest.url();
    const number = (((await guest.getByTestId('order-number').textContent()) ?? '').match(/\d+/) ?? [''])[0];
    expect(number).not.toBe('');

    // 2. The owner deletes the dish (from its row's menu), after a confirmation that names it.
    await signInLive(page, 'menu', 'owner');
    await openMenu(page, `?q=${encodeURIComponent(name)}`);
    await expect(count(page)).toContainText(/^1 of \d+ dishes$/);
    await page.getByTestId(/^more-/).first().click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    const confirm = page.getByRole('alertdialog', { name: `Delete ${name}?` });
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText('Past orders keep its name and price');
    await confirm.getByTestId('confirm-delete').click();
    await expect(page.getByTestId('snackbar')).toContainText(`${name} deleted`, { timeout: 30_000 });
    await expect(page.getByTestId('menu-no-results')).toBeVisible();

    // 3. The dish is gone from the guest menu; the guest's order is not: same number, same line, same price.
    await guest.goto(successUrl);
    await expect(guest.getByTestId('order-number')).toContainText(number, { timeout: 45_000 });
    await expect(guest.getByText(name).first()).toBeVisible();
    await openGuestMenu(guest, 'menu', 3);
    await expect(guest.locator('[data-testid^="dish-"]').filter({ hasText: name })).toHaveCount(0);

    // 4. The kitchen still sees the ticket, with the dish's name.
    const kitchen = await (await browser.newContext()).newPage();
    await signInLive(kitchen, 'menu', 'kitchen');
    await kitchen.goto('/kitchen');
    await expect(kitchen.getByTestId('kds-ticket').filter({ hasText: `#${number}` })).toContainText(name, { timeout: 60_000 });
  });

  test('a cook and a waiter cannot reach the menu screen, a visitor is sent to sign in, and the database refuses a cook anyway', async ({ browser }) => {
    const cook = await (await browser.newContext()).newPage();
    await signInLive(cook, 'menu', 'kitchen');
    await cook.goto('/admin/menu');
    await cook.waitForURL('**/kitchen', { timeout: 45_000 });
    const waiter = await (await browser.newContext()).newPage();
    await signInLive(waiter, 'menu', 'waiter');
    await waiter.goto('/admin/menu');
    await waiter.waitForURL((url) => !url.pathname.startsWith('/admin/menu'), { timeout: 45_000 });
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto('/admin/menu');
    await visitor.waitForURL('**/admin/login?next=%2Fadmin%2Fmenu');

    // Whatever a screen does, a cook's own session may not change the menu: the database turns the change away.
    const asCook = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const signedIn = await asCook.auth.signInWithPassword({ email: 'kitchen@e2e-menu.test', password: env.E2E_PASSWORD });
    expect(signedIn.error).toBeNull();
    const tried = await asCook.from('menu_items').update({ is_available: false }).eq('restaurant_id', restaurantId()).eq('name', `Toggle ${tag}`).select('id');
    expect(tried.error !== null || (tried.data ?? []).length === 0).toBe(true);
    const still = must(await db.from('menu_items').select('is_available').eq('restaurant_id', restaurantId()).eq('name', `Toggle ${tag}`).single(), 'read dish') as { is_available: boolean };
    expect(still.is_available).toBe(true);
  });

  test('stays quick with 300+ dishes: the page is usable fast, draws a page of dishes, and searches at once', async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    // 8 categories of 40 dishes, put in with the service key.
    const categories = must(
      await db.from('categories').insert(Array.from({ length: 8 }, (_, i) => ({ restaurant_id: restaurantId(), name: `Scale ${i + 1} ${tag}`, sort_order: 200 + i, translations: {} }))).select('id, name'),
      'insert categories',
    ) as { id: string; name: string }[];
    const dishes: ReturnType<typeof dishRow>[] = [];
    categories.forEach((c, ci) => {
      for (let n = 1; n <= 40; n++) {
        dishes.push(dishRow(c.id, n, `Scale dish ${ci + 1}-${String(n).padStart(2, '0')} ${tag}`, 50 + ((ci * 40 + n) % 90), { description: `Scale test dish number ${ci * 40 + n}`, translations: { hi: { name: `स्केल व्यंजन ${ci + 1}-${n}` } } }));
      }
    });
    await addDishes(db, dishes);

    await signInLive(page, 'menu', 'owner');
    await page.addInitScript(() => {
      (window as any).__blocked = 0;
      try {
        new PerformanceObserver((list) => list.getEntries().forEach((e) => ((window as any).__blocked += Math.max(0, e.duration - 50)))).observe({ entryTypes: ['longtask'] });
      } catch {
        /* long-task timing is not available everywhere */
      }
    });
    const started = Date.now();
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 90_000 });
    const chrome = Date.now() - started;
    await expect(count(page)).toContainText(/^3\d\d of 3\d\d dishes$|^\d{3,} of \d{3,} dishes$/, { timeout: 90_000 });
    await expect(page.getByTestId(/^dish-row-/).first()).toBeVisible();
    const listed = Date.now() - started;

    // "Interactive": the first thing the owner does, typing in the search, is answered at once.
    const typed = Date.now();
    await searchBox(page).fill(`scale dish 3-07 ${tag}`);
    await expect(count(page)).toContainText(/^1 of /);
    const searched = Date.now() - typed;
    await searchBox(page).fill('');
    await expect(count(page)).toContainText(/^3\d\d of 3\d\d dishes$|^\d{3,} of \d{3,} dishes$/);

    // The page draws a page of dishes, not the menu: the first category open, the rest folded.
    const drawn = await page.getByTestId(/^dish-row-/).count();
    expect(drawn).toBeLessThanOrEqual(60);
    const folded = categories[0];
    await page.getByTestId(`group-toggle-${folded.id}`).click();
    await expect(page.getByTestId(`group-${folded.id}`).getByTestId(/^dish-row-/)).toHaveCount(40);
    const blocked = Math.round(await page.evaluate(() => (window as any).__blocked as number));
    const summary = `300+ dishes (${dishes.length} added): top bar ${chrome} ms, menu listed ${listed} ms, search answered in ${searched} ms, rows drawn ${drawn}, main thread blocked ${blocked} ms over 50 ms tasks`;
    console.log(`[${testInfo.project.name}] ${summary}`);
    testInfo.annotations.push({ type: 'timing', description: summary });
    expect(listed).toBeLessThan(20_000);
    expect(searched).toBeLessThan(3_000);

    // Select all in view reaches dishes that are folded away or not drawn, and a bulk change then covers all of them.
    await searchBox(page).fill(`scale dish ${tag}`);
    await expect(count(page)).toContainText(/^320 of /);
    await page.getByTestId('select-all-view').getByRole('checkbox').check();
    await expect(page.getByTestId('bulk-count')).toHaveText('320 selected');
    await page.getByTestId('bulk-soldout').click();
    await expect(page.getByTestId('snackbar')).toContainText('320 dishes marked sold out', { timeout: 60_000 });
    const { count: soldCount } = await db.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId()).like('name', `Scale dish % ${tag}`).eq('is_available', false);
    expect(soldCount).toBe(320);
  });
});
