// The company portal's QR scans module in a real browser, against the real Supabase project, with scans put in the database by the test itself (so every number is known):
// the period presets and a custom range, the restaurant filter, the charts (keyboard and table for screen readers), the CSV, the live panel picking up a new scan, a real
// guest's scan being counted once, and the layout on a phone and a laptop. Needs: node scripts/tenants.mjs e2e-setup live platform
// Run it with one worker (it shares one restaurant's scans): PW_PORT=3199 npx playwright test tests/e2e/platform-qr-scans.spec.ts --workers=1 --project=laptop --project=mobile --project=tablet
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { expectNoHorizontalOverflow, settle } from './helpers/app';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, openGuestMenu, tenantId } from './helpers/live';
import { chooseOption } from './helpers/select';

const OPS = 'ops@e2e-platform.test';

function env(): Record<string, string> {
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

const keys = env();
const service = LIVE_READY ? createClient(keys.NEXT_PUBLIC_SUPABASE_URL, keys.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }) : null;
const anon = LIVE_READY ? createClient(keys.NEXT_PUBLIC_SUPABASE_URL, keys.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } }) : null;
const LIVE = LIVE_READY ? tenantId('live') : '';

const IST = 5.5 * 3_600_000;
const istDay = (offset: number) => new Date(Date.now() + IST - offset * 86_400_000).toISOString().slice(0, 10);
/** Five past midnight in India on the day `offset` days ago: always in that day, and never in the future for today. */
const at = (offset: number) => new Date(`${istDay(offset)}T00:05:00+05:30`).toISOString();
const hash = (n: number) => String(n).padStart(64, '0');

// Scans by how many days ago (India): today 3 (+1 made by the live test), 1 day ago 2, 3 days ago 5, 6 days ago 1, 8 days ago 6, 20 days ago 3.
const SCANS: Record<number, number> = { 0: 3, 1: 2, 3: 5, 6: 1, 8: 6, 20: 3 };
const seed = () =>
  Object.entries(SCANS).flatMap(([days, count]) => Array.from({ length: count }, (_, i) => ({ restaurant_id: LIVE, table_number: 1 + (i % 2), scanned_at: at(Number(days)), visitor_hash: hash(Number(days) * 100 + i) })));

async function signInPortal(page: Page) {
  await page.goto('/platform/login', { waitUntil: 'networkidle' });
  await page.getByLabel(/^email/i).fill(OPS);
  await page.getByLabel('Password', { exact: true }).fill(livePassword());
  await page.getByTestId('platform-sign-in-submit').click();
  await page.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });
}

async function openScans(page: Page, query = '') {
  await signInPortal(page);
  await page.goto(`/platform/qr-scans${query}`);
  await expect(page.getByTestId('qr-stats')).toBeVisible({ timeout: 45_000 });
  await settle(page);
}

const statValue = (page: Page, id: string) => page.getByTestId(`stat-${id}-value`);

test.describe('QR scans in the company portal', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.setTimeout(150_000);

  test.beforeEach(async () => {
    await service!.from('qr_scans').delete().eq('restaurant_id', LIVE);
    const { error } = await service!.from('qr_scans').insert(seed());
    expect(error).toBeNull();
  });
  test.afterAll(async () => {
    await service?.from('qr_scans').delete().eq('restaurant_id', LIVE);
  });

  test('the last 7 days are what opens, with the numbers, the charts and the day-by-day table', async ({ page }) => {
    await openScans(page);
    // 7 days is today and the 6 before it: 3 + 2 + 5 + 1.
    await expect(statValue(page, 'scans')).toHaveText('11');
    await expect(statValue(page, 'restaurants')).toHaveText('1');
    await expect(page.getByTestId('stat-best-value')).not.toHaveText('–');
    for (const id of ['qr-daily', 'qr-hourly', 'qr-monthly', 'qr-rank', 'qr-live']) await expect(page.getByTestId(id).first()).toBeVisible();
    await expect(page.getByTestId('qr-rank-e2e-live')).toContainText('E2E Live');
    await expectNoHorizontalOverflow(page);
  });

  test('the period can be changed to today, 30 days or this month, and the numbers follow', async ({ page }, info) => {
    await openScans(page);
    const pick = async (label: string, value: string) => {
      if (info.project.name === 'mobile') await chooseOption(page, 'qr-range-select', value);
      else await page.getByRole('button', { name: label, exact: true }).click();
    };
    await pick('Today', 'today');
    await expect(statValue(page, 'scans')).toHaveText('3');
    await expect(page).toHaveURL(/range=today/);
    await pick('30 days', '30d');
    await expect(statValue(page, 'scans')).toHaveText('20');
    await pick('7 days', '7d');
    await expect(statValue(page, 'scans')).toHaveText('11');
  });

  test('a custom range, kept in the address, counts only its own days; the previous period is compared', async ({ page }) => {
    await openScans(page, `?range=custom&from=${istDay(8)}&to=${istDay(8)}`);
    await expect(statValue(page, 'scans')).toHaveText('6');
    await expect(page.getByTestId('qr-from')).toHaveValue(istDay(8));
    await expect(page.getByTestId('qr-to')).toHaveValue(istDay(8));
    await expect(page.getByTestId('stat-scans-note')).not.toHaveText('');
    // A range in the wrong order, or reaching past today, is put right instead of failing.
    await page.goto(`/platform/qr-scans?range=custom&from=${istDay(0)}&to=${istDay(6)}`);
    await expect(statValue(page, 'scans')).toHaveText('11');
  });

  test('one restaurant alone shows its tables; clearing brings all back', async ({ page }) => {
    await openScans(page);
    await page.getByTestId('qr-rank-e2e-live').getByRole('button').click();
    await expect(page).toHaveURL(new RegExp(`restaurant=${LIVE}`));
    await expect(page.getByTestId('qr-rank-1')).toBeVisible();
    await expect(page.getByTestId('qr-rank-2')).toBeVisible();
    await expect(page.getByTestId('qr-clear-restaurant')).toBeVisible();
    await page.getByTestId('qr-clear-restaurant').click();
    await expect(page.getByTestId('qr-rank-e2e-live')).toBeVisible();
  });

  test('a chart is read with the keyboard and by a screen reader\'s table', async ({ page }) => {
    await openScans(page);
    const daily = page.getByTestId('qr-daily');
    const readout = page.getByTestId('qr-daily-readout');
    await expect(readout).toContainText('3 scans');
    await daily.getByRole('group').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(readout).toContainText('2 scans');
    await page.keyboard.press('Home');
    await expect(readout).toContainText('1 scan');
    await expect(readout).not.toContainText('1 scans');
    await expect(daily.locator('table.sr-only tbody tr')).toHaveCount(7);
  });

  test('the day-by-day table downloads as a CSV with a line for every day', async ({ page }) => {
    await openScans(page, '?range=30d');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('qr-download').click()]);
    expect(download.suggestedFilename()).toMatch(/^qr-scans-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
    const text = fs.readFileSync((await download.path())!, 'utf8');
    const lines = text.replace(/^﻿/, '').trim().split(/\r?\n/);
    expect(lines[0]).toBe('Date,Scans,Visitors');
    expect(lines).toHaveLength(31);
    expect(lines.some((l) => l.startsWith(`${istDay(8)},6,`))).toBe(true);
  });

  test('the live panel shows today, and picks up a new scan by itself', async ({ page }) => {
    await openScans(page);
    await expect(page.getByTestId('qr-live-today')).toHaveText('3');
    const token = (await service!.from('tables').select('qr_token').eq('restaurant_id', LIVE).eq('table_number', 2).single()).data!.qr_token;
    const { data } = await anon!.rpc('record_qr_scan', { p_restaurant: LIVE, p_table: 2, p_token: token, p_visitor: `e2e-live-visitor-${Date.now()}-abcdef` });
    expect(data).toMatchObject({ ok: true, counted: true });
    await expect(page.getByTestId('qr-live-today')).toHaveText('4', { timeout: 30_000 });
    // The half-hour chart was empty when the page opened, and draws once the scan has come in.
    await expect(page.getByTestId('qr-pulse').locator('svg rect.fill-primary')).not.toHaveCount(0);
    await expect(page.getByTestId('qr-recent').locator('li').first()).toContainText('E2E Live');
    await expect(page.getByTestId('qr-live-updated')).not.toHaveText('');
  });

  test('a phone and a laptop both fit: no sideways scroll, controls of 44px, nothing serious for axe', async ({ page }) => {
    await openScans(page);
    await expectNoHorizontalOverflow(page);
    for (const id of ['qr-restaurant', 'qr-download']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.height, id).toBeGreaterThanOrEqual(44);
    }
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('nav, [role="navigation"]').analyze();
    const serious = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
    expect(serious).toEqual([]);
  });
});

// A real guest opening a table link, counted once (headless Chromium names itself a robot, so this one browser says it is a phone).
test.describe('a guest scanning a table', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' });
  test.setTimeout(150_000);

  const count = async () => (await service!.from('qr_scans').select('id', { count: 'exact', head: true }).eq('restaurant_id', LIVE).eq('table_number', 2)).count ?? 0;

  test.beforeEach(async () => {
    await service!.from('qr_scans').delete().eq('restaurant_id', LIVE);
  });
  test.afterAll(async () => {
    await service?.from('qr_scans').delete().eq('restaurant_id', LIVE);
  });

  test('opening the link counts one scan; the same device again does not; another device does', async ({ page, browser }) => {
    await openGuestMenu(page, 'live', 2);
    await expect.poll(count, { timeout: 30_000 }).toBe(1);
    // The same visit again (a reload lands on /menu without the table, and a new link open is the same device within 30 minutes).
    await openGuestMenu(page, 'live', 2);
    await page.waitForTimeout(6_000);
    expect(await count()).toBe(1);

    const other = await browser.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36' });
    await openGuestMenu(await other.newPage(), 'live', 2);
    await expect.poll(count, { timeout: 30_000 }).toBe(2);
    await other.close();
  });
});

// A restaurant made today starts with no tables: its Tables page says so and offers the first one. (A throwaway e2e- restaurant, removed afterwards.)
test.describe('a restaurant with no tables', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.setTimeout(150_000);
  const slug = 'e2e-empty';
  const email = 'owner@e2e-empty.test';
  let restaurantId = '';
  let userId = '';

  test.beforeAll(async () => {
    await service!.from('restaurants').delete().eq('slug', slug);
    const created = await service!.from('restaurants').insert({ slug, name: 'E2E Empty' }).select('id').single();
    restaurantId = created.data!.id;
    const user = await service!.auth.admin.createUser({ email, password: livePassword(), email_confirm: true });
    userId = user.data.user!.id;
    await service!.from('restaurant_users').insert({ restaurant_id: restaurantId, user_id: userId, role: 'owner', is_active: true });
  });
  test.afterAll(async () => {
    if (restaurantId) await service!.from('restaurants').delete().eq('id', restaurantId);
    if (userId) await service!.auth.admin.deleteUser(userId);
  });

  test('the Tables page offers the first table; adding it makes table 1 with its own code', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByLabel(/^email/i).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(livePassword());
    await page.getByTestId('sign-in-submit').click();
    await page.waitForURL((url) => !url.pathname.startsWith('/admin/login'), { timeout: 45_000 });
    await page.goto('/admin/tables');
    await expect(page.getByTestId('tables-empty')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByTestId('print-all')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
    await page.getByTestId('empty-add-table').click();
    await expect(page.getByTestId('table-card-1')).toBeVisible();
    await expect(page.getByTestId('tables-empty')).toHaveCount(0);
    const rows = (await service!.from('tables').select('table_number, qr_token').eq('restaurant_id', restaurantId)).data!;
    expect(rows.map((r) => r.table_number)).toEqual([1]);
    expect(rows[0].qr_token).toMatch(/^[0-9a-f]{16}$/);
  });
});
