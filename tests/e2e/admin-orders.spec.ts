// The back office's order history (/admin/orders) and activity log (/admin/activity) on the demo restaurant, whose orders and
// activity live in the browser (see src/lib/services/mock). Figures on screen are checked against the demo database itself, not
// against numbers written into the test, so they stay right whatever the clock says.
//
// A hook for paging: `?pageSize=5` makes pages of five (never more than the default fifty), so "Load more" and the export's
// paging can be seen with the demo's few dozen orders.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, settle, setTheme, waitForMode, watchErrors, type Lang } from './helpers/app';
import { signInAs, type DemoRole } from './helpers/staff';
import { describeEntry, rawText, type DescribeBase } from '../../src/components/admin/orders/activity-sentences';
import { csvCell } from '../../src/components/admin/orders/csv';
import { chooseOption } from './helpers/select';
import { COMBO_LINES, OPTION_LINES, optionsOf, partsOf } from './helpers/order-options';

const DB_KEY = 'rm:v1:demo-db';

// First visits compile a route in dev, and the pages below do a lot of clicking.
test.describe.configure({ timeout: 90_000 });

interface DbOrder {
  id: string;
  number: string;
  status: string;
  createdAt: string;
  table: { number: number } | null;
  lines: { name: { en?: string }; quantity: number; price: number; options?: { choiceName: { en?: string } }[] }[];
  totals: { subtotal: number; discount: number; tax: number; total: number };
  paymentMethod: 'cash' | 'upi';
  instructions: string;
  promoCode: string | null;
}

const inr = (n: number) => new Intl.NumberFormat('en-IN-u-nu-latn', { style: 'currency', currency: 'INR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** One line as the CSV's Items column writes it: "2 x Dal makhani (Full, Extra butter)". */
const csvLine = (l: DbOrder['lines'][number]) => {
  const options = (l.options ?? []).map((o) => o.choiceName.en).join(', ');
  return `${l.quantity} x ${l.name.en}${options ? ` (${options})` : ''}`;
};

/** A dialog fades in; axe must not read colours while it is still half transparent over the scrim. */
async function dialogSettled(page: Page) {
  await page.waitForFunction(() => {
    const container = document.querySelector('.MuiDialog-container');
    return !!container && getComputedStyle(container).opacity === '1';
  });
  await settle(page);
}

/** axe at WCAG 2.2 AA, critical and serious only. The admin frame's own navigation is not part of what these screens are tested for. */
async function serious(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('nav, [role="navigation"]').analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 140), data: n.any[0]?.data })) }));
}

async function shot(page: Page, name: string, testInfo: TestInfo) {
  if (!process.env.PW_SHOTS) return;
  const original = page.viewportSize()!;
  const content = await page.evaluate(() => (document.getElementById('admin-main')?.scrollHeight ?? 0) + 160);
  await page.setViewportSize({ width: original.width, height: Math.min(Math.max(original.height, content), 3000) });
  await settle(page);
  await page.screenshot({ path: `test-results-orders/shots/${name}-${testInfo.project.name}.png` });
  await page.setViewportSize(original);
}

async function openOrders(page: Page, query = '', role: DemoRole = 'owner') {
  await signInAs(page, role);
  await page.goto(`/admin/orders${query}`);
  await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
  await settle(page);
}

async function openActivity(page: Page, query = '') {
  await signInAs(page, 'owner');
  await page.goto(`/admin/activity${query}`);
  await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
  await settle(page);
}

/** The demo database as the browser holds it. Orders here are all kitchen-managed (seeded), so their statuses do not move. */
const dbOrders = (page: Page) =>
  page.evaluate((key) => (JSON.parse(window.localStorage.getItem(key)!) as { orders: { order: unknown }[] }).orders.map((s) => s.order) as unknown[], DB_KEY).then((rows) => rows as DbOrder[]);

const ROWS = '[data-testid^="order-row-"], [data-testid^="order-card-"]';
const rowsOf = (page: Page) => page.locator(ROWS);

/** The list's own numbers, newest first, read from the page. */
const numbersOnPage = (page: Page) => rowsOf(page).evaluateAll((els) => els.map((el) => (el.getAttribute('data-testid') ?? '').replace(/^order-(row|card)-/, '')));

async function summaryOf(page: Page) {
  const text = (await page.getByTestId('orders-summary').innerText()).replace(/\s+/g, ' ');
  const m = text.match(/^([\d,]+) orders? · (.+?) revenue/);
  // Between searches the line is empty for a moment: that reads as "not yet", so a poll simply asks again.
  return m ? { orders: Number(m[1].replace(/,/g, '')), revenue: m[2], text } : { orders: -1, revenue: '', text };
}

const newestFirst = (orders: DbOrder[]) => [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? 1 : -1));

const expectedFor = (orders: DbOrder[], pick: (o: DbOrder) => boolean) => {
  const matched = newestFirst(orders.filter(pick));
  return { orders: matched.length, revenue: round2(matched.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.totals.total, 0)), numbers: matched.map((o) => o.number) };
};

test.describe('Order history, wide and narrow', () => {
  test('lists the orders newest first with a summary over all of them, as a table from 840px and as cards below', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await openOrders(page, '?range=30d');
    const all = await dbOrders(page);
    const expected = expectedFor(all, () => true);

    const summary = await summaryOf(page);
    expect(summary.orders).toBe(expected.orders);
    expect(summary.revenue).toBe(inr(expected.revenue));
    await expect(page.getByTestId('orders-summary')).toContainText('cancelled orders excluded');

    const wide = (page.viewportSize()?.width ?? 0) >= 840;
    await expect(page.getByTestId('orders-table-view')).toHaveCount(wide ? 1 : 0);
    await expect(page.getByTestId('orders-card-view')).toHaveCount(wide ? 0 : 1);
    expect(await rowsOf(page).count()).toBe(Math.min(50, expected.orders));

    // Newest first: the times in the list never go up as it goes down.
    const times = await page.locator('[data-testid^="order-row-"] time, [data-testid^="order-card-"] time').evaluateAll((els) => els.map((el) => Date.parse(el.getAttribute('datetime')!)));
    expect(times.length).toBeGreaterThan(5);
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeLessThanOrEqual(times[i - 1]);

    // Each row reads relative and exact.
    const firstTime = page.locator('[data-testid^="order-row-"] time, [data-testid^="order-card-"] time').first();
    await expect(firstTime).toContainText(/ago|now|yesterday/);
    await expect(firstTime).toContainText(/\d{1,2}:\d{2}/);
    await expect(firstTime).toHaveAttribute('title', /\d/);

    await expectNoHorizontalOverflow(page);
    await shot(page, 'orders', testInfo);
    expect(errors).toEqual([]);
  });

  test('the default range is the last 7 days, read in the restaurant\'s own time zone', async ({ page }) => {
    await openOrders(page);
    await expect(page.getByTestId('orders-range')).toHaveAttribute('data-value', '7d');
    // The restaurant says Asia/Kolkata; a browser anywhere else must not move the day boundary.
    const all = await dbOrders(page);
    const zone = await page.evaluate((key) => (JSON.parse(window.localStorage.getItem(key)!) as { settings: { timezone: string } }).settings.timezone, DB_KEY);
    const dayKey = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(ms);
    const sixDaysAgo = dayKey(Date.now() - 6 * 86_400_000);
    const expected = expectedFor(all, (o) => dayKey(Date.parse(o.createdAt)) >= sixDaysAgo);
    expect((await summaryOf(page)).orders).toBe(expected.orders);
  });

  test('"Today" follows the restaurant\'s zone, not the browser\'s', async ({ page }) => {
    await openOrders(page);
    // The restaurant moves to the far side of the date line: its "today" now starts at a different moment.
    const zone = 'Pacific/Kiritimati';
    await page.evaluate(
      ({ key, zone }) => {
        const db = JSON.parse(window.localStorage.getItem(key)!);
        db.settings.timezone = zone;
        window.localStorage.setItem(key, JSON.stringify(db));
      },
      { key: DB_KEY, zone },
    );
    await page.goto('/admin/orders?range=today');
    await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
    const all = await dbOrders(page);
    const dayKey = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(ms);
    const today = dayKey(Date.now());
    const expected = expectedFor(all, (o) => dayKey(Date.parse(o.createdAt)) >= today);
    expect((await summaryOf(page)).orders).toBe(expected.orders);
    // Times on the rows are in that zone too: the exact time of the newest order matches the zone's clock.
    const newest = all.map((o) => Date.parse(o.createdAt)).sort((a, b) => b - a)[0];
    const clock = new Intl.DateTimeFormat('en-IN-u-nu-latn', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(newest);
    await expect(page.getByTestId('orders-results')).toContainText(clock);
  });

  test('a custom range takes dates and keeps them in the address', async ({ page }) => {
    await openOrders(page);
    await chooseOption(page, 'orders-range', 'custom');
    await expect(page.getByTestId('orders-custom-range')).toBeVisible();
    const all = await dbOrders(page);
    const zone = 'Asia/Kolkata';
    const dayKey = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(ms);
    const day = dayKey(Date.now() - 3 * 86_400_000);
    await page.getByTestId('orders-from').fill(day);
    await page.getByTestId('orders-to').fill(day);
    await expect(page).toHaveURL(new RegExp(`range=custom.*from=${day}.*to=${day}`));
    const expected = expectedFor(all, (o) => dayKey(Date.parse(o.createdAt)) === day);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.orders);
    // Both ends are whole days: the last day is included.
    await page.reload();
    await expect(page.getByTestId('orders-from')).toHaveValue(day);
    await expect(page.getByTestId('orders-to')).toHaveValue(day);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.orders);
  });
});

test.describe('Filters and the address', () => {
  test('status chips, payment and table narrow the list, and everything survives a reload', async ({ page }) => {
    await openOrders(page, '?range=30d');
    const all = await dbOrders(page);

    // Two statuses at once.
    await page.getByTestId('filter-status-completed').click();
    await page.getByTestId('filter-status-cancelled').click();
    await expect(page.getByTestId('filter-status-completed')).toHaveAttribute('aria-checked', 'true');
    await expect(page).toHaveURL(/status=completed%2Ccancelled|status=completed,cancelled/);
    const closed = expectedFor(all, (o) => o.status === 'completed' || o.status === 'cancelled');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(closed.orders);
    const states = await rowsOf(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-status')));
    expect(states.every((s) => s === 'completed' || s === 'cancelled')).toBe(true);
    // Cancelled orders are listed but add no revenue.
    expect((await summaryOf(page)).revenue).toBe(inr(closed.revenue));

    // Payment and table on top.
    await chooseOption(page, 'orders-payment', 'upi');
    const table = all.find((o) => o.table && o.paymentMethod === 'upi' && (o.status === 'completed' || o.status === 'cancelled'))!.table!.number;
    await chooseOption(page, 'orders-table', String(table));
    const narrowed = expectedFor(all, (o) => (o.status === 'completed' || o.status === 'cancelled') && o.paymentMethod === 'upi' && o.table?.number === table);
    expect(narrowed.orders).toBeGreaterThan(0);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(narrowed.orders);
    await expect.poll(() => numbersOnPage(page)).toEqual(narrowed.numbers);

    // Reload: the same filters, the same list.
    await page.reload();
    await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
    await expect(page.getByTestId('orders-range')).toHaveAttribute('data-value', '30d');
    await expect(page.getByTestId('filter-status-completed')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('filter-status-ready')).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByTestId('orders-payment')).toHaveAttribute('data-value', 'upi');
    await expect(page.getByTestId('orders-table')).toHaveAttribute('data-value', String(table));
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(narrowed.orders);
    // Anything else in the address (the language) is left alone.
    await page.goto('/admin/orders?lang=en&payment=cash&range=30d');
    await expect(page.getByTestId('orders-payment')).toHaveAttribute('data-value', 'cash');
    await chooseOption(page, 'orders-table', '0');
    await expect(page).toHaveURL(/lang=en/);

    // And one button undoes it all.
    await page.getByTestId('orders-clear').click();
    await expect(page.getByTestId('orders-range')).toHaveAttribute('data-value', '7d');
    await expect(page.getByTestId('orders-payment')).toHaveAttribute('data-value', '');
    await expect(page.getByTestId('orders-table')).toHaveAttribute('data-value', '');
    expect(new URL(page.url()).searchParams.get('payment')).toBeNull();
  });

  test('search finds an order by number, by guest, by mobile and by dish, and waits for a pause in typing', async ({ page }) => {
    await openOrders(page, '?range=30d');
    const all = await dbOrders(page);
    const search = page.getByTestId('orders-search');
    const target = all.find((o) => o.number === '1038')!;

    // "#1038" and "1038" are the same search.
    for (const text of ['#1038', '1038']) {
      await search.fill(text);
      await expect.poll(async () => (await summaryOf(page)).orders).toBe(1);
      await expect(rowsOf(page)).toHaveCount(1);
      await expect(rowsOf(page).first()).toHaveAttribute('data-testid', /1038/);
    }
    await expect(page).toHaveURL(/q=1038/);

    // A guest's name and mobile as the list shows them.
    await search.fill('');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(all.length);
    const guestCell = rowsOf(page).first();
    const guestName = ((await guestCell.innerText()).match(/\b([A-Z][a-z]+ [A-Z][a-z]+)\b/) ?? [])[1];
    expect(guestName).toBeTruthy();
    await search.fill(guestName.toLowerCase());
    await expect.poll(async () => (await summaryOf(page)).orders).toBeGreaterThan(0);
    await expect(rowsOf(page).first()).toContainText(guestName);
    const mobile = ((await rowsOf(page).first().innerText()).match(/\b([6-9]\d{9})\b/) ?? [])[1];
    expect(mobile).toBeTruthy();
    await search.fill(mobile.slice(2, 8));
    await expect(rowsOf(page).first()).toContainText(mobile);

    // A dish name, case-insensitively, over every order that has it.
    await search.fill('GULAB');
    const withDish = expectedFor(all, (o) => o.lines.some((l) => (l.name.en ?? '').toLowerCase().includes('gulab')));
    expect(withDish.orders).toBeGreaterThan(0);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(withDish.orders);
    await expect.poll(() => numbersOnPage(page)).toEqual(expect.arrayContaining(withDish.numbers));

    // Nothing matches: say so, and offer the way back.
    await search.fill('zzzz nothing');
    await expect(page.getByTestId('orders-empty')).toBeVisible();
    await expect(page.getByTestId('orders-summary')).toContainText(/^0 orders/);
    await page.getByTestId('orders-empty-clear').click();
    await expect(search).toHaveValue('');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(all.length);
    expect(target.number).toBe('1038');
  });

  test('typing is debounced: the address and the list move only after a 300 ms pause', async ({ page }) => {
    await openOrders(page, '?range=30d');
    const search = page.getByTestId('orders-search');
    await search.click();
    await page.keyboard.type('10', { delay: 20 });
    // Straight after typing nothing has been committed yet.
    expect(new URL(page.url()).searchParams.get('q')).toBeNull();
    await expect(page).toHaveURL(/q=10/, { timeout: 3000 });
    await page.keyboard.type('38', { delay: 20 });
    await expect(page).toHaveURL(/q=1038/);
    // The clear button empties it and the address follows.
    await page.getByTestId('orders-search-clear').click();
    await expect(search).toBeFocused();
    await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBeNull();
  });

  test('the Back button restores the search it came from', async ({ page }) => {
    await openOrders(page, '?range=30d&q=1038');
    await expect(page.getByTestId('orders-search')).toHaveValue('1038');
    await expect(rowsOf(page)).toHaveCount(1);
    await page.goto('/admin/orders?range=30d&payment=cash');
    await expect(page.getByTestId('orders-payment')).toHaveAttribute('data-value', 'cash');
    await page.goBack();
    await expect(page.getByTestId('orders-search')).toHaveValue('1038');
    await expect(rowsOf(page)).toHaveCount(1);
  });
});

test.describe('Paging', () => {
  test('"Load more" continues from the last order shown, with no repeats and no gaps, and the summary covers everything', async ({ page }) => {
    await openOrders(page, '?range=30d&pageSize=5');
    const all = await dbOrders(page);
    const total = all.length;

    const summary = await summaryOf(page);
    expect(summary.orders).toBe(total);
    await expect(rowsOf(page)).toHaveCount(5);
    await expect(page.getByTestId('orders-shown')).toHaveText(`Showing 5 of ${total}`);
    // The summary does not shrink to the page.
    expect(summary.revenue).toBe(inr(expectedFor(all, () => true).revenue));

    let guard = 0;
    while ((await page.getByTestId('orders-load-more').count()) > 0 && guard++ < 20) {
      const before = await rowsOf(page).count();
      await page.getByTestId('orders-load-more').click();
      await expect.poll(() => rowsOf(page).count()).toBeGreaterThan(before);
    }
    const numbers = await numbersOnPage(page);
    expect(numbers.length).toBe(total);
    expect(new Set(numbers).size).toBe(total);
    // Exactly the database's orders, newest first.
    expect(numbers).toEqual(newestFirst(all).map((o) => o.number));
    await expect(page.getByTestId('orders-shown')).toHaveText(`Showing ${total} of ${total}`);
    await expect(page.getByTestId('orders-load-more')).toHaveCount(0);
  });

  test('a page is never asked for with more than 50 orders, whatever the address says', async ({ page }) => {
    await openOrders(page, '?range=30d&pageSize=500');
    await expect(rowsOf(page)).toHaveCount(Math.min(50, (await dbOrders(page)).length));
    await expect(page).toHaveURL(/range=30d/);
  });
});

test.describe('One order in full', () => {
  test('opens as a dialog, a sheet on wide windows, with times, durations, lines, the price breakdown and a way back', async ({ page, context }, testInfo) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openOrders(page, '?range=30d');
    const all = await dbOrders(page);
    // Every ninth order in the demo has a guest who left no details; pick one who did.
    const served = all.find((o) => o.status === 'completed' && o.lines.length >= 2 && Number(o.number) % 9 !== 0)!;
    await page.getByTestId('orders-search').fill(served.number);
    await expect(rowsOf(page)).toHaveCount(1);
    await page.getByTestId(`open-order-${served.number}`).click();

    const dialog = page.getByRole('dialog', { name: `Order #${served.number}` });
    await expect(dialog).toBeVisible();
    const detail = dialog.getByTestId('order-detail');
    await expect(detail.getByTestId('status-chip')).toHaveAttribute('data-status', 'completed');
    // Placed, accepted and served, with how long each step took.
    await expect(detail.getByTestId('timeline-placed')).toBeVisible();
    await expect(detail.getByTestId('timeline-accepted')).toContainText(/after it was placed/);
    await expect(detail.getByTestId('timeline-closed')).toContainText(/Served/);
    await expect(detail.getByTestId('timeline-closed')).toContainText(/after it was accepted/);
    await expect(detail.getByTestId('timeline-total')).toContainText(/Total time: \d+ min/);
    // Table, guest and payment.
    await expect(detail.getByTestId('fact-table')).toContainText(served.table ? `Table ${served.table.number}` : '');
    await expect(detail.getByTestId('fact-guest-mobile')).toContainText(/^[6-9]\d{9}$/);
    await expect(detail.getByTestId('fact-payment')).toContainText(served.paymentMethod === 'upi' ? 'UPI' : 'Cash');
    // Every line with quantity and price.
    const lines = detail.getByTestId('order-line');
    await expect(lines).toHaveCount(served.lines.length);
    for (let i = 0; i < served.lines.length; i++) {
      const line = served.lines[i];
      await expect(lines.nth(i)).toContainText(inr(line.price * line.quantity));
      await expect(lines.nth(i)).toContainText(`${line.quantity} × ${inr(line.price)}`);
    }
    // The whole breakdown.
    await expect(detail.getByTestId('detail-subtotal')).toHaveText(inr(served.totals.subtotal));
    await expect(detail.getByTestId('order-totals')).toContainText('GST (5%)');
    await expect(detail.getByTestId('detail-tax')).toHaveText(inr(served.totals.tax));
    await expect(detail.getByTestId('detail-total')).toHaveText(inr(served.totals.total));
    // A closed order offers nothing to do in the kitchen.
    await expect(dialog.getByTestId('order-open-kitchen')).toHaveCount(0);
    await shot(page, 'order-detail', testInfo);

    // Copy the number.
    await dialog.getByTestId('order-copy').click();
    await expect(page.getByTestId('snackbar')).toContainText(`Copied #${served.number}`);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`#${served.number}`);

    // Escape closes it and focus goes back to the order it came from.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId(`open-order-${served.number}`)).toBeFocused();
  });

  test('an open order links to the kitchen and has no status buttons; a discount shows its code; a note is shown', async ({ page }) => {
    await openOrders(page);
    // An order with a promo code and a kitchen note, as a guest would have made one.
    await page.evaluate((key) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      const target = db.orders.find((s: { order: { status: string } }) => s.order.status === 'preparing');
      target.order.promoCode = 'WELCOME10';
      target.order.totals = { ...target.order.totals, discount: 25, total: target.order.totals.subtotal - 25 + target.order.totals.tax };
      target.order.instructions = 'Less spicy, no onion';
      window.localStorage.setItem(key, JSON.stringify(db));
    }, DB_KEY);
    await page.reload();
    await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
    await page.getByTestId('filter-status-preparing').click();
    await expect(rowsOf(page)).toHaveCount(1);
    await rowsOf(page).first().getByRole('button').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByTestId('status-chip')).toHaveAttribute('data-status', 'preparing');
    await expect(dialog.getByTestId('timeline-open')).toBeVisible();
    await expect(dialog.getByTestId('detail-discount')).toContainText('−');
    await expect(dialog.getByTestId('order-totals')).toContainText('Discount (WELCOME10)');
    await expect(dialog.getByTestId('fact-promo')).toHaveText('WELCOME10');
    await expect(dialog.getByTestId('order-instructions')).toHaveText('Less spicy, no onion');
    const kitchen = dialog.getByTestId('order-open-kitchen');
    await expect(kitchen).toHaveAttribute('href', '/kitchen');
    // The back office does not change an order's state: that is the kitchen's job.
    await expect(dialog.getByRole('button', { name: /accept|prepar|ready|served|cancel order/i })).toHaveCount(0);
  });

  test('the arrows step through the loaded orders, and past the last one into the next page', async ({ page }) => {
    await openOrders(page, '?range=30d&pageSize=5');
    const all = await dbOrders(page);
    const byNewest = newestFirst(all).map((o) => o.number);
    await rowsOf(page).first().getByRole('button').first().click();
    const dialog = page.getByRole('dialog');
    const position = dialog.getByTestId('order-position');
    await expect(position).toHaveText(`Order 1 of 5`);
    await expect(dialog.getByTestId('order-previous')).toBeDisabled();
    await expect(dialog.getByTestId('order-detail')).toHaveAttribute('data-order-number', byNewest[0]);

    for (let i = 1; i < 5; i++) {
      await dialog.getByTestId('order-next').click();
      await expect(dialog.getByTestId('order-detail')).toHaveAttribute('data-order-number', byNewest[i]);
    }
    await dialog.getByTestId('order-previous').click();
    await expect(dialog.getByTestId('order-detail')).toHaveAttribute('data-order-number', byNewest[3]);
    await dialog.getByTestId('order-next').click();

    // On the last loaded order "Next" is still on because more exist: it fetches the page and moves on.
    await expect(dialog.getByTestId('order-next')).toBeEnabled();
    await dialog.getByTestId('order-next').click();
    await expect(dialog.getByTestId('order-detail')).toHaveAttribute('data-order-number', byNewest[5]);
    await expect(position).toHaveText('Order 6 of 10');
  });

  test('print shows only the receipt, in plain black and white', async ({ page }) => {
    await openOrders(page, '?range=30d');
    const all = await dbOrders(page);
    const order = all.find((o) => o.status === 'completed')!;
    await page.getByTestId('orders-search').fill(order.number);
    await expect(rowsOf(page)).toHaveCount(1);
    await page.getByTestId(`open-order-${order.number}`).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByTestId('receipt-print')).toBeHidden();
    // The receipt is for paper only: it appears in print, and the rest of the page does not.
    await page.emulateMedia({ media: 'print' });
    const receipt = page.getByTestId('receipt-print');
    await expect(receipt).toBeVisible();
    await expect(receipt).toContainText('Spice Route Kitchen');
    await expect(receipt).toContainText(`Order #${order.number}`);
    await expect(receipt).toContainText(inr(order.totals.total));
    await expect(page.getByTestId('order-detail').getByTestId('order-lines')).toBeHidden();
    await expect(page.getByTestId('orders-filters')).toBeHidden();
    const colours = await receipt.evaluate((el) => ({ fg: getComputedStyle(el).color, bg: getComputedStyle(el).backgroundColor }));
    expect(colours.fg).toBe('rgb(0, 0, 0)');
    expect(colours.bg).toBe('rgb(255, 255, 255)');
    await page.emulateMedia({ media: 'screen' });
  });
});

/** Reads the file a download delivered. */
async function readDownload(page: Page, trigger: () => Promise<void>) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), trigger()]);
  const bytes = readFileSync((await download.path())!);
  return { name: download.suggestedFilename(), bytes, text: bytes.toString('utf8') };
}

/** A tiny CSV reader for the checks below (quotes, doubled quotes, CRLF). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (row.push(cell), (cell = ''));
    else if (c === '\r') continue;
    else if (c === '\n') (row.push(cell), rows.push(row), (row = []), (cell = ''));
    else cell += c;
  }
  if (cell || row.length) (row.push(cell), rows.push(row));
  return rows;
}

test.describe('Export CSV', () => {
  test('downloads the current filter as UTF-8 with a byte-order mark, one row per order, in the agreed columns', async ({ page }) => {
    await openOrders(page, '?range=30d&status=completed,cancelled&payment=upi');
    const all = await dbOrders(page);
    const wanted = all.filter((o) => (o.status === 'completed' || o.status === 'cancelled') && o.paymentMethod === 'upi');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(wanted.length);

    const file = await readDownload(page, () => page.getByTestId('orders-export').click());
    expect(file.name).toMatch(/^orders-demo-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
    // UTF-8 byte-order mark first, so a spreadsheet reads the text as UTF-8.
    expect(Array.from(file.bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const rows = parseCsv(file.text.replace(/^﻿/, ''));
    expect(rows[0]).toEqual(['Order number', 'Placed at', 'Table', 'Status', 'Payment', 'Guest name', 'Guest mobile', 'Items', 'Subtotal', 'Discount', 'GST', 'Total', 'Promo code', 'Instructions']);
    expect(rows.length - 1).toBe(wanted.length);
    expect(file.text.includes('\r\n')).toBe(true);

    const byNumber = new Map(wanted.map((o) => [o.number, o]));
    for (const row of rows.slice(1)) {
      const o = byNumber.get(row[0])!;
      expect(o, `order ${row[0]} is in the filter`).toBeTruthy();
      expect(row[1]).toBe(new Date(o.createdAt).toISOString());
      expect(row[2]).toBe(String(o.table!.number));
      expect(row[3]).toBe(o.status);
      expect(row[4]).toBe('upi');
      // "2 x Paneer tikka; 1 x Butter naan"
      expect(row[7]).toBe(o.lines.map(csvLine).join('; '));
      expect(Number(row[8])).toBeCloseTo(o.totals.subtotal, 2);
      expect(Number(row[9])).toBeCloseTo(o.totals.discount, 2);
      expect(Number(row[10])).toBeCloseTo(o.totals.tax, 2);
      expect(Number(row[11])).toBeCloseTo(o.totals.total, 2);
      expect(row[12]).toBe(o.promoCode ?? '');
      expect(row[13]).toBe(o.instructions);
      // Guests are made up per order number in the demo: a name and a ten-digit mobile, or neither.
      expect((row[5] === '') === (row[6] === '')).toBe(true);
      if (row[6]) expect(row[6]).toMatch(/^[6-9]\d{9}$/);
    }
    await expect(page.getByTestId('export-message')).toContainText(`Exported ${wanted.length} orders`);
  });

  test('pages through the filter, shows progress, and can be cancelled', async ({ page }) => {
    // Remember whether the progress bar was ever on screen, and how far it got: it lives only while the export runs.
    await page.addInitScript(() => {
      (window as unknown as { __seen: { bar: boolean; max: number } }).__seen = { bar: false, max: 0 };
      new MutationObserver(() => {
        const el = document.querySelector('[data-testid="export-progress"]');
        if (!el) return;
        const seen = (window as unknown as { __seen: { bar: boolean; max: number } }).__seen;
        seen.bar = !!el.querySelector('[role="progressbar"]');
        seen.max = Math.max(seen.max, Number(el.getAttribute('data-loaded')));
      }).observe(document, { childList: true, subtree: true, attributes: true });
    });
    await openOrders(page, '?range=30d&pageSize=5');
    const total = (await dbOrders(page)).length;

    const file = await readDownload(page, () => page.getByTestId('orders-export').click());
    expect(parseCsv(file.text.replace(/^﻿/, '')).length - 1).toBe(total);
    const seen = await page.evaluate(() => (window as unknown as { __seen: { bar: boolean; max: number } }).__seen);
    expect(seen.bar, 'a progress bar was shown').toBe(true);
    expect(seen.max).toBeGreaterThan(0);

    // Cancel: press Export and then Cancel in the same breath, before the first page has come back.
    let downloaded = false;
    page.on('download', () => (downloaded = true));
    await page.evaluate(async () => {
      (document.querySelector('[data-testid="orders-export"]') as HTMLButtonElement).click();
      // React paints the "running" panel in a microtask after the click; the export itself waits a timer between pages, so one
      // timer of our own lands after the panel is there and before the second page is asked for.
      await new Promise((resolve) => setTimeout(resolve, 0));
      (document.querySelector('[data-testid="export-cancel"]') as HTMLButtonElement).click();
    });
    await expect(page.getByTestId('export-panel')).toHaveAttribute('data-phase', 'cancelled');
    await expect(page.getByTestId('export-message')).toHaveText('Export cancelled');
    await page.waitForTimeout(500);
    expect(downloaded).toBe(false);
    await page.getByTestId('export-dismiss').click();
    await expect(page.getByTestId('export-panel')).toHaveCount(0);
  });

  test('says so when there is nothing to export', async ({ page }) => {
    await openOrders(page, '?range=30d&q=zzzz');
    await page.getByTestId('orders-export').click();
    await expect(page.getByTestId('export-panel')).toHaveAttribute('data-phase', 'empty');
    await expect(page.getByTestId('export-message')).toHaveText('There are no orders to export');
  });

  test('free text that starts like a formula is neutralised, and quotes and commas survive', async () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+91 98765 43210')).toBe('+91 98765 43210');
    expect(csvCell('-2 spicy')).toBe(`'-2 spicy`);
    expect(csvCell('@cmd')).toBe(`'@cmd`);
    expect(csvCell('Less spicy, no onion')).toBe('"Less spicy, no onion"');
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"');
    expect(csvCell('पनीर टिक्का')).toBe('पनीर टिक्का');
    expect(csvCell(null)).toBe('');
  });
});

// ── Order lines with options ─────────────────────────────────────────────────────────────────────────────────────────
// A dish with sizes and extras is stored on an order as a line that carries what the guest chose (OrderLine.options). The order below is put
// straight into the demo database (the record the guest portal writes), so these tests do not depend on the guest screens. Its lines are
// OPTION_LINES (tests/e2e/helpers/order-options.ts): Dal makhani Full + Extra butter x2, Dal makhani Half, a Veg thali with six choices, a Butter naan.
const OPTION_ORDER = '1101';

/** Adds a served order with option lines (OPTION_LINES, or the lines given: COMBO_LINES) to the demo database, then opens the order list on just that order. */
async function openOptionOrder(page: Page, lang: Lang = 'en', lines: readonly { price: number; quantity: number; options: readonly object[] }[] = OPTION_LINES, number = OPTION_ORDER) {
  await openOrders(page, '?range=30d');
  await page.evaluate(
    ({ key, number, lines }) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      const base = JSON.parse(JSON.stringify(db.orders.find((s: { order: { status: string } }) => s.order.status === 'completed')));
      const now = Date.now();
      const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
      const tax = Math.round(subtotal * 5) / 100;
      base.key = `seed-${number}`;
      Object.assign(base.order, {
        id: `demo-seed-${number}`,
        number,
        status: 'completed',
        paymentMethod: 'cash',
        createdAt: new Date(now - 30 * 60_000).toISOString(),
        acceptedAt: new Date(now - 28 * 60_000).toISOString(),
        closedAt: new Date(now - 10 * 60_000).toISOString(),
        lines,
        totals: { subtotal, discount: 0, tax, total: subtotal + tax, taxRateBps: 500 },
        instructions: '',
        promoCode: null,
        prepChecked: [],
      });
      db.orders.push(base);
      window.localStorage.setItem(key, JSON.stringify(db));
    },
    { key: DB_KEY, number, lines },
  );
  await page.goto(`/admin/orders?range=30d&q=${number}&lang=${lang}`);
  await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
  await expect(rowsOf(page)).toHaveCount(1);
  await settle(page);
}

test.describe('Order lines with options', () => {
  test('the list, the open order and the receipt show the chosen options under each dish', async ({ page }) => {
    await openOptionOrder(page);
    // The list shortens the order to its first two dishes, each with its options in brackets.
    await expect(rowsOf(page).first()).toContainText('2 × Dal makhani (Full, Extra butter), Dal makhani (Half)');
    await expect(rowsOf(page).first()).toContainText('+2 more');

    await page.getByTestId(`open-order-${OPTION_ORDER}`).click();
    const dialog = page.getByRole('dialog', { name: `Order #${OPTION_ORDER}` });
    await expect(dialog).toBeVisible();
    const lines = dialog.getByTestId('order-lines').getByTestId('order-line');
    await expect(lines).toHaveCount(OPTION_LINES.length);
    for (const [i, line] of OPTION_LINES.entries()) {
      const row = lines.nth(i);
      await expect(row).toContainText(`${line.quantity} × ${inr(line.price)}`);
      await expect(row).toContainText(inr(line.price * line.quantity));
      const options = row.getByTestId('line-options');
      if (line.options.length === 0) {
        await expect(options).toHaveCount(0);
        continue;
      }
      await expect(options).toHaveText(optionsOf(i));
      // Stacked: the dish name, then its options, then "quantity × price".
      const tops = await row.locator('.flex-col > span').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(tops).toHaveLength(3);
      expect(tops[0]).toBeLessThan(tops[1]);
      expect(tops[1]).toBeLessThan(tops[2]);
    }

    // On paper the receipt lists the same options, in plain black.
    await page.emulateMedia({ media: 'print' });
    const receipt = page.getByTestId('receipt-print');
    await expect(receipt).toBeVisible();
    const printed = receipt.getByTestId('line-options');
    await expect(printed).toHaveCount(3);
    await expect(printed.nth(0)).toHaveText('Full, Extra butter');
    await expect(printed.nth(1)).toHaveText('Half');
    for (const element of await printed.all()) expect(await element.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(0, 0, 0)');
    await page.emulateMedia({ media: 'screen' });
  });

  test('the CSV lists the options after each dish in the Items column', async ({ page }) => {
    await openOptionOrder(page);
    const file = await readDownload(page, () => page.getByTestId('orders-export').click());
    const rows = parseCsv(file.text.replace(/^﻿/, ''));
    expect(rows).toHaveLength(2);
    expect(rows[1][0]).toBe(OPTION_ORDER);
    expect(rows[1][7]).toBe(`2 x Dal makhani (${optionsOf(0)}); 1 x Dal makhani (${optionsOf(1)}); 1 x Veg thali (${optionsOf(2)}); 3 x Butter naan`);
  });

  for (const lang of LANGUAGES) {
    test(`long option lists wrap and nothing overflows at 360px in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 360, height: 780 });
      await openOptionOrder(page, lang);
      await expectNoHorizontalOverflow(page);
      await expect(rowsOf(page).first()).toContainText('(' + optionsOf(0, lang) + ')');

      await page.getByTestId(`open-order-${OPTION_ORDER}`).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByTestId('order-detail')).toBeVisible();
      await dialogSettled(page);
      await expectNoHorizontalOverflow(page);

      const list = dialog.getByTestId('order-lines');
      await expect(list.getByTestId('line-options').nth(2)).toHaveText(optionsOf(2, lang));
      const frame = (await list.boundingBox())!;
      for (const element of await list.getByTestId('line-options').all()) {
        const box = (await element.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
        expect(await element.evaluate((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1), 'the options are not cut short').toBe(false);
      }
      expect(await serious(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

// ── Combos made of the menu's own dishes ─────────────────────────────────────────────────────────────────────────────
// A combo's order line lists its parts as options that carry the dish (`itemId`) and a count above one (`qty`; docs/menu/combo-spec.md, section 4). The
// lines are COMBO_LINES (tests/e2e/helpers/order-options.ts), put into the demo database like the option lines above, so these tests depend on neither the
// guest screens nor a combo on the demo menu: Burger combo x2 (Chips, Corner burger, Coke), a Family thali combo with six parts (Roti x2 and Shrikhand x2
// among them) and a plain Butter naan. The combo's price stays on the combo: nothing is split across the parts.
const COMBO_ORDER = '1105';

test.describe('Combos', () => {
  test('the list, the open order and the receipt show the parts of a combo under it, a count above one after the part', async ({ page }) => {
    await openOptionOrder(page, 'en', COMBO_LINES, COMBO_ORDER);
    // The list shortens the order to its first two lines, each with its parts in brackets.
    await expect(rowsOf(page).first()).toContainText(`2 × Burger combo (${partsOf(0)}), Family thali combo (${partsOf(1)})`);
    await expect(rowsOf(page).first()).toContainText('Roti x2');
    await expect(rowsOf(page).first()).toContainText('+1 more');

    await page.getByTestId(`open-order-${COMBO_ORDER}`).click();
    const dialog = page.getByRole('dialog', { name: `Order #${COMBO_ORDER}` });
    await expect(dialog).toBeVisible();
    const lines = dialog.getByTestId('order-lines').getByTestId('order-line');
    await expect(lines).toHaveCount(COMBO_LINES.length);
    for (const [i, line] of COMBO_LINES.entries()) {
      const row = lines.nth(i);
      await expect(row).toContainText(line.name.en);
      // The combo's own price and quantity, as for any dish; the parts have no price of their own.
      await expect(row).toContainText(`${line.quantity} × ${inr(line.price)}`);
      await expect(row).toContainText(inr(line.price * line.quantity));
      const parts = row.getByTestId('line-options');
      if (line.options.length === 0) {
        await expect(parts).toHaveCount(0);
        continue;
      }
      await expect(parts).toHaveText(partsOf(i));
      // Stacked: the combo's name, then its parts, then "quantity × price".
      const tops = await row.locator('.flex-col > span').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(tops).toHaveLength(3);
      expect(tops[0]).toBeLessThan(tops[1]);
      expect(tops[1]).toBeLessThan(tops[2]);
    }
    await expect(lines.nth(1).getByTestId('line-options')).toHaveText('Roti x2, Paneer butter masala, Dal tadka, Jeera rice, Masala papad, Shrikhand x2');

    // On paper the receipt lists the same parts, in plain black.
    await page.emulateMedia({ media: 'print' });
    const receipt = page.getByTestId('receipt-print');
    await expect(receipt).toBeVisible();
    const printed = receipt.getByTestId('line-options');
    await expect(printed).toHaveCount(2);
    await expect(printed.nth(0)).toHaveText(partsOf(0));
    await expect(printed.nth(1)).toHaveText(partsOf(1));
    for (const element of await printed.all()) expect(await element.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(0, 0, 0)');
    await page.emulateMedia({ media: 'screen' });
  });

  test('the CSV lists the parts of a combo in brackets after it in the Items column', async ({ page }) => {
    await openOptionOrder(page, 'en', COMBO_LINES, COMBO_ORDER);
    const file = await readDownload(page, () => page.getByTestId('orders-export').click());
    const rows = parseCsv(file.text.replace(/^﻿/, ''));
    expect(rows).toHaveLength(2);
    expect(rows[1][0]).toBe(COMBO_ORDER);
    expect(rows[1][7]).toBe(`2 x Burger combo (${partsOf(0)}); 1 x Family thali combo (${partsOf(1)}); 3 x Butter naan`);
    expect(rows[1][7]).toContain('Roti x2');
  });

  for (const lang of LANGUAGES) {
    test(`a long list of parts wraps and nothing overflows at 360px in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 360, height: 780 });
      await openOptionOrder(page, lang, COMBO_LINES, COMBO_ORDER);
      await expectNoHorizontalOverflow(page);
      await expect(rowsOf(page).first()).toContainText('(' + partsOf(1, lang) + ')');

      await page.getByTestId(`open-order-${COMBO_ORDER}`).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByTestId('order-detail')).toBeVisible();
      await dialogSettled(page);
      await expectNoHorizontalOverflow(page);

      const list = dialog.getByTestId('order-lines');
      await expect(list.getByTestId('line-options').nth(1)).toHaveText(partsOf(1, lang));
      const frame = (await list.boundingBox())!;
      for (const element of await list.getByTestId('line-options').all()) {
        const box = (await element.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
        expect(await element.evaluate((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1), 'the parts are not cut short').toBe(false);
      }
      expect(await serious(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('States', () => {
  test('shows placeholders while it loads, and offers a retry when the orders cannot be read', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __skeleton: boolean }).__skeleton = false;
      new MutationObserver(() => {
        if (document.querySelector('[data-testid="orders-skeleton"]')) (window as unknown as { __skeleton: boolean }).__skeleton = true;
      }).observe(document, { childList: true, subtree: true });
    });
    await openOrders(page);
    expect(await page.evaluate(() => (window as unknown as { __skeleton: boolean }).__skeleton)).toBe(true);

    // The demo's order list is damaged: the search fails, and the screen says so instead of staying blank.
    const original = await page.evaluate((key) => window.localStorage.getItem(key), DB_KEY);
    await page.evaluate((key) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      db.orders = 'damaged';
      window.localStorage.setItem(key, JSON.stringify(db));
    }, DB_KEY);
    await page.getByTestId('orders-refresh').click();
    await expect(page.getByTestId('orders-error')).toBeVisible();
    await expect(page.getByTestId('orders-error')).toContainText("We couldn't load the orders");
    await page.evaluate(([key, value]) => window.localStorage.setItem(key, value!), [DB_KEY, original] as const);
    await page.getByTestId('orders-retry').click();
    await expect(page.getByTestId('orders-error')).toHaveCount(0);
    await expect(rowsOf(page).first()).toBeVisible();
  });
});

test.describe('Activity: who changed what', () => {
  test('reads as plain sentences grouped by day, newest first, in every area', async ({ page }, testInfo) => {
    const errors = watchErrors(page);
    await openActivity(page);
    // Each entry is a sentence with the person and the time, never a column name.
    const texts = await page.getByTestId('activity-text').allInnerTexts();
    const joined = texts.join('\n');
    expect(joined).toContain('Asha changed the price of Paneer tikka from ₹260 to ₹280');
    expect(joined).toContain('Rahul marked Fish tikka as sold out');
    expect(joined).toContain('Asha added the offer FESTIVE15');
    expect(joined).toContain('Table 4 code was rotated');
    expect(joined).toContain('Asha changed the GST rate from 12% to 5%');
    expect(joined).toContain('Dev Patel was made a waiter');
    expect(joined).toContain('Kavya Nair was added to the team as kitchen staff');
    expect(joined).toContain('Asha switched off the offer LUNCH20');
    expect(joined).toContain('Asha added the dish Masala chaas');
    expect(joined).toContain('Asha added the category Drinks');
    expect(joined).toContain('Rahul renamed the category Bread to Breads');
    expect(joined).toContain('Asha removed the dish Chicken lollipop');
    expect(joined).toContain('Table 7 was switched off');
    expect(joined).toContain('Table 12 was added');
    expect(joined).toContain('Asha changed the price and description of Veg biryani');
    expect(joined).toContain('Asha changed the translations of the category Desserts');
    expect(joined).toContain('Old Cook was removed from the team');
    expect(joined).not.toMatch(/sort_order|is_available|_label|undefined|\[object/);
    // The three drags of dishes are one line, not three.
    expect(texts.filter((t) => t.includes('changed the order of the dishes'))).toHaveLength(1);
    await expect(page.locator('[data-testid="activity-entry"][data-count="3"]')).toHaveCount(1);

    // Who and when: the person's email (or "Someone"), relative and exact.
    const first = page.getByTestId('activity-entry').first();
    await expect(first.getByTestId('activity-actor')).toHaveText('by owner@demo.test');
    await expect(first).toContainText(/minutes? ago/);
    await expect(first).toContainText(/\d{1,2}:\d{2}/);

    // Days: strictly newest first, each with a heading, the nearest two by name.
    const days = await page.getByTestId('activity-day').evaluateAll((els) => els.map((el) => ({ day: el.getAttribute('data-day')!, title: el.querySelector('[data-testid="activity-day-title"]')!.textContent!, entries: el.querySelectorAll('[data-testid="activity-entry"]').length })));
    expect(days.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < days.length; i++) expect(days[i].day < days[i - 1].day).toBe(true);
    expect(['Today', 'Yesterday']).toContain(days[0].title);
    expect(days.every((d) => d.entries > 0)).toBe(true);
    expect(days.some((d) => /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \d{1,2} \w+/.test(d.title))).toBe(true);
    await expectNoHorizontalOverflow(page);
    await shot(page, 'activity', testInfo);
    expect(errors).toEqual([]);
  });

  test('area chips narrow the list and the choice lives in the address', async ({ page }) => {
    await openActivity(page);
    const total = await page.getByTestId('activity-entry').count();
    const area = (a: string) => page.locator(`[data-testid="activity-entry"][data-area="${a}"]`);
    const menuCount = await area('menu').count();
    expect(menuCount).toBeGreaterThan(3);

    await page.getByTestId('filter-area-menu').click();
    await expect(page).toHaveURL(/area=menu/);
    await expect(page.getByTestId('filter-area-menu')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('activity-entry')).toHaveCount(menuCount);
    await expect(area('menu')).toHaveCount(menuCount);

    await page.getByTestId('filter-area-tables').click();
    await expect(page).toHaveURL(/area=menu(%2C|,)tables/);
    await expect(page.getByTestId('activity-entry')).toHaveCount(menuCount + (await area('tables').count()));
    // Days with nothing left in them are not shown.
    for (const d of await page.getByTestId('activity-day').all()) expect(await d.getByTestId('activity-entry').count()).toBeGreaterThan(0);

    await page.reload();
    await expect(page.getByTestId('filter-area-menu')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('filter-area-tables')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('filter-area-team')).toHaveAttribute('aria-checked', 'false');

    // Team and settings, each with its own sentence.
    await page.goto('/admin/activity?area=team');
    await expect(page.getByTestId('activity-text').first()).toContainText(/Dev Patel|Kavya Nair|Old Cook/);
    await expect(page.locator('[data-testid="activity-entry"]:not([data-area="team"])')).toHaveCount(0);
    expect(await page.getByTestId('activity-entry').count()).toBeGreaterThanOrEqual(3);
    await page.getByTestId('filter-area-settings').click();
    await expect(page.locator('[data-testid="activity-entry"]:not([data-area="team"]):not([data-area="settings"])')).toHaveCount(0);
    await expect(page.getByTestId('activity-text').filter({ hasText: 'GST rate' })).toHaveCount(1);
    // Picking nothing again shows everything.
    await page.getByTestId('filter-area-team').click();
    await page.getByTestId('filter-area-settings').click();
    await expect(page.getByTestId('activity-entry')).toHaveCount(total);
    expect(new URL(page.url()).searchParams.get('area')).toBeNull();
  });

  test('every change has a disclosure with the raw before and after', async ({ page }) => {
    await openActivity(page);
    const price = page.getByTestId('activity-entry').filter({ hasText: 'changed the price of Paneer tikka' });
    const details = price.getByTestId('activity-details');
    await expect(details.locator('table')).toBeHidden();
    await details.getByText('Details').click();
    const table = details.locator('table');
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader')).toHaveText(['Field', 'Before', 'After']);
    await expect(table.getByRole('row', { name: /price/ })).toContainText('260');
    await expect(table.getByRole('row', { name: /price/ })).toContainText('280');
    // An added record shows its values instead.
    const added = page.getByTestId('activity-entry').filter({ hasText: 'added the offer FESTIVE15' });
    await added.getByText('Details').click();
    await expect(added.getByRole('columnheader')).toHaveText(['Field', 'Value']);
    await expect(added.getByRole('row', { name: /percent_off/ })).toContainText('15');
    // It opens and closes from the keyboard.
    const summary = details.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(table).toBeHidden();
  });

  test('"Load more" brings the older entries in, without repeating any', async ({ page }) => {
    await openActivity(page, '?pageSize=5');
    const ids = async () => page.getByTestId('activity-entry').evaluateAll((els) => els.map((el) => el.querySelector('[data-testid="activity-text"]')!.textContent));
    const first = await ids();
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThanOrEqual(5);
    let guard = 0;
    while ((await page.getByTestId('activity-load-more').count()) > 0 && guard++ < 20) {
      const before = (await ids()).length;
      await page.getByTestId('activity-load-more').click();
      await expect.poll(async () => (await ids()).length).toBeGreaterThan(before);
    }
    const everything = await ids();
    // 28 recorded changes, of which three drags of dishes read as one line.
    expect(everything.length).toBe(26);
    expect(new Set(everything).size).toBe(26);
    await expect(page.getByTestId('activity-load-more')).toHaveCount(0);
    expect(everything.slice(0, first.length)).toEqual(first);
  });

  test('when an area has nothing on the pages loaded so far, the screen looks further back by itself', async ({ page }) => {
    // Pages of two, and the newest settings change is further down than the first page: it is found without a click.
    await signInAs(page, 'owner');
    await page.goto('/admin/activity?area=settings&pageSize=2');
    await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('[data-testid="activity-entry"]:not([data-area="settings"])')).toHaveCount(0);
    await expect(page.getByTestId('activity-text').first()).toContainText('GST rate');
  });

  test('odd entries never break the page: unknown records, actions and shapes read as a generic sentence', async () => {
    const base: DescribeBase = {
      t: (key, vars) => `${key}${vars ? ` ${JSON.stringify(vars)}` : ''}`,
      currency: (n) => `₹${n}`,
      date: (iso) => iso,
      list: (items) => items.join(' and '),
    };
    const entry = (over: Record<string, unknown>) => ({ id: '1', at: '2026-12-01T10:00:00.000Z', actor: null, action: 'update', entity: 'menu_items', entityId: null, changes: {}, ...over }) as Parameters<typeof describeEntry>[0];
    const weird: Parameters<typeof describeEntry>[0][] = [
      entry({ entity: 'waiter_calls', changes: { x: 1 } }),
      entry({ entity: 'something_new', action: 'insert', changes: { _label: 'Thing' } }),
      entry({ entity: '', action: 'delete' }),
      entry({ action: 'explode' }),
      entry({ changes: null }),
      entry({ changes: [] }),
      entry({ changes: 'text' }),
      entry({ changes: { price: 'abc' } }),
      entry({ changes: { price: { from: { nested: [1, 2] }, to: null }, _label: 42 } }),
      entry({ changes: { is_available: { from: 'maybe', to: 'perhaps' } } }),
      entry({ entity: 'offers', changes: { percent_off: { from: undefined, to: undefined } } }),
      entry({ entity: 'restaurant_users', changes: { role: { from: 'x', to: 'astronaut' }, _label: 'Zed' } }),
      entry({ entity: 'tables', changes: { qr_rotated_at: { from: null, to: null }, _label: 'Table x' } }),
      entry({ entity: 'restaurants', changes: { tax_rate_bps: { from: 'a', to: 'b' } } }),
      entry({ entity: 'categories', changes: { unheard_of_column: { from: 1, to: 2 } } }),
      entry({ entity: undefined as unknown as string }),
      entry({ changes: { _label: 'x'.repeat(5000), name: { from: 'a'.repeat(5000), to: 'b' } } }),
    ];
    for (const e of weird) {
      const result = describeEntry(e, base, 'Asha');
      expect(typeof result.text).toBe('string');
      expect(result.text.length).toBeGreaterThan(0);
      expect(Array.isArray(result.details.rows)).toBe(true);
      for (const row of result.details.rows) for (const v of Object.values(row)) expect(v === null || typeof v === 'string').toBe(true);
    }
    // An entry from before the log named its records still names the record, from the row it holds.
    expect(describeEntry(entry({ entity: 'menu_items', action: 'insert', changes: { id: 'x', name: 'Plain dosa', price: 90 } }), base, 'Asha').text).toContain('Plain dosa');
    expect(describeEntry(entry({ entity: 'tables', action: 'insert', changes: { table_number: 8 } }), base, 'Asha').text).toContain('ticket.table');
    expect(describeEntry(entry({ entity: 'restaurant_users', action: 'insert', changes: { role: 'waiter', email: 'sam@x.test' } }), base, 'Asha').text).toContain('sam@x.test');
    // The generic sentence names the record when it can.
    expect(describeEntry(entry({ entity: 'something_new', action: 'insert', changes: { _label: 'Thing' } }), base, 'Asha').text).toContain('genericAdded');
    expect(describeEntry(entry({ entity: 'something_new', action: 'insert', changes: { _label: 'Thing' } }), base, 'Asha').text).toContain('Thing');
    // A counter ticking over is not something a person did.
    expect(describeEntry(entry({ entity: 'offers', changes: { redeemed_count: { from: 1, to: 2 }, _label: 'X' } }), base, 'Asha').hidden).toBe(true);
    // Long values are cut short in the details.
    expect(rawText('y'.repeat(1000))!.length).toBeLessThan(250);
    expect(rawText({ a: 1 })).toBe('{"a":1}');
    expect(rawText(undefined)).toBeNull();
  });
});

for (const lang of LANGUAGES) {
  test.describe(`Layout and accessibility in ${lang}`, () => {
    for (const appearance of ['light', 'dark'] as const) {
      test(`orders, the open order, and activity: no overflow, no serious axe issues (${appearance})`, async ({ page }, testInfo) => {
        const errors = watchErrors(page);
        await setTheme(page, { appearance });
        await openOrders(page, `?range=30d&lang=${lang}`);
        await waitForMode(page, appearance);
        await expectNoHorizontalOverflow(page);
        expect(await serious(page)).toEqual([]);
        await shot(page, `orders-${lang}-${appearance}`, testInfo);

        // The open order, with its focus trap, is checked too.
        await page.locator('[data-testid^="open-order-"]').first().click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByTestId('order-detail')).toBeVisible();
        await dialogSettled(page);
        await expectNoHorizontalOverflow(page);
        expect(await serious(page)).toEqual([]);
        await shot(page, `order-detail-${lang}-${appearance}`, testInfo);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();

        await page.goto(`/admin/activity?lang=${lang}`);
        await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
        await settle(page);
        await waitForMode(page, appearance);
        await expectNoHorizontalOverflow(page);
        expect(await serious(page)).toEqual([]);
        // With one disclosure open too.
        await page.getByTestId('activity-details').first().getByText(/./).first().click();
        expect(await serious(page)).toEqual([]);
        await shot(page, `activity-${lang}-${appearance}`, testInfo);
        expect(errors).toEqual([]);
      });
    }

    test(`the filter bar and the list read in ${lang} with every control named and at least 44px`, async ({ page }) => {
      await openOrders(page, `?range=30d&lang=${lang as Lang}`);
      await expectNoHorizontalOverflow(page);
      // Every control in the page body (not the shell's own navigation) is named and, but for the chips with their 48px hit area, 44px.
      const problems = await page.evaluate(() => {
        const main = document.getElementById('admin-main')!;
        const out: string[] = [];
        for (const el of Array.from(main.querySelectorAll<HTMLElement>('a[href], button, input:not([type="hidden"]), select, [role="checkbox"]'))) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
          const labelled = el.getAttribute('aria-label') || el.textContent?.trim() || (el as HTMLInputElement).labels?.[0]?.textContent?.trim() || el.getAttribute('title');
          if (!labelled) out.push(`unnamed ${el.tagName} ${el.getAttribute('data-testid') ?? ''}`);
          const chip = el.getAttribute('role') === 'checkbox';
          if (!chip && (r.height < 44 || r.width < 44) && !(el.tagName === 'BUTTON' && el.closest('tr'))) out.push(`${el.tagName} ${el.getAttribute('data-testid') ?? el.textContent?.trim().slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return out;
      });
      expect(problems).toEqual([]);
    });
  });
}

test.describe('Who may open them', () => {
  for (const role of ['kitchen', 'waiter'] as const) {
    test(`a ${role} is sent to the kitchen from both screens`, async ({ page }) => {
      await signInAs(page, role);
      await page.goto('/admin/orders');
      await page.waitForURL('**/kitchen', { timeout: 60_000 });
      await page.goto('/admin/activity');
      await page.waitForURL('**/kitchen', { timeout: 60_000 });
    });
  }

  test('a manager can open both', async ({ page }) => {
    await openOrders(page, '?range=30d', 'manager');
    await expect(rowsOf(page).first()).toBeVisible();
    await page.goto('/admin/activity');
    await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
  });
});
