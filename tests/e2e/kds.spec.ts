// The kitchen display (/kitchen) on the demo restaurant. The demo database is seeded with three tickets (new, preparing,
// ready) and 38 closed orders over seven days, and it is shared by every tab of a browser: a guest ordering in a second page
// is what the kitchen sees, with no server in between.
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';
import { signInAs, signInOnce } from './helpers/staff';
import { buildCsv, csvCell } from '../../src/components/kds/kds-history';

// Sheets and dialogs fade in, so a screenshot waits for them to finish.
const shot = async (page: Page, name: string, testInfo: TestInfo) => {
  if (!process.env.PW_SHOTS) return;
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true });
};

const ticket = (page: Page, number: string) => page.getByTestId('kds-ticket').filter({ hasText: `#${number}` });
const primary = (card: Locator) => card.getByTestId('kds-primary');
const sheet = (page: Page) => page.getByTestId('kds-detail-sheet').getByRole('dialog');
const searchBox = (page: Page) => page.locator('[role="search"] input');

// Seeded tickets: 1038 is new (table 3, placed 2 minutes ago), 1039 is preparing (table 7, "Less spicy, no onion", 9 minutes
// old), 1040 is ready (table 2, 21 minutes old, so already late).
const NEW = '1038';
const COOKING = '1039';
const READY = '1040';

async function openKds(page: Page, query = '', role: 'kitchen' | 'owner' = 'kitchen') {
  await signInAs(page, role);
  await page.goto(`/kitchen${query}`);
  await expect(page.getByTestId('kds-board')).toBeVisible();
  await settle(page);
}

async function openHistory(page: Page) {
  await page.getByRole('tab', { name: /History|हिस्ट्री|ઇતિહાસ/ }).click();
  await expect(page.getByTestId('kds-history')).toBeVisible();
  await settle(page);
}

/** A guest at table 5 orders one dish, in a second page of the same browser context. */
async function guestOrders(guest: Page, dish = 'dal-makhani') {
  await guest.goto('/r/demo?table=5');
  await guest.waitForURL('**/r/demo/menu');
  await guest.getByTestId(`dish-${dish}`).getByTestId('add').click();
  const bar = guest.getByTestId('sticky-cart');
  if (await bar.isVisible()) await bar.click();
  else await guest.getByTestId('panel-checkout').click();
  await guest.waitForURL('**/r/demo/cart');
  await guest.getByTestId('place-order').click();
  await guest.waitForURL('**/r/demo/success?order=*');
}

async function guestCallsWaiter(guest: Page) {
  await guest.goto('/r/demo?table=5');
  await guest.waitForURL('**/r/demo/menu');
  await guest.getByTestId('call-waiter').filter({ visible: true }).click();
  await expect(guest.getByTestId('waiter-countdown').filter({ visible: true })).toBeVisible();
}

test.describe('Board', () => {
  test('lays the seeded tickets out in one, two or three columns by window size', async ({ page }, testInfo) => {
    await openKds(page);
    const tickets = page.getByTestId('kds-ticket');
    await expect(tickets).toHaveCount(3);
    const project = testInfo.project.name;

    // Oldest first in every layout; a ticket's place never depends on its status.
    if (project === 'laptop' || project === 'desktop') {
      await expect(page.getByTestId('kds-board')).toHaveAttribute('data-layout', 'kanban');
      await expect(page.getByTestId('kds-column-new').getByTestId('kds-ticket')).toHaveCount(1);
      await expect(page.getByTestId('kds-column-new')).toContainText(`#${NEW}`);
      await expect(page.getByTestId('kds-column-progress')).toContainText(`#${COOKING}`);
      await expect(page.getByTestId('kds-column-ready')).toContainText(`#${READY}`);
      await expect(page.getByTestId('kds-column-new')).toContainText('New');
      await expect(page.getByTestId('kds-column-progress')).toContainText('In progress');
      await expect(page.getByTestId('kds-column-ready')).toContainText('Ready');
    } else {
      await expect(page.getByTestId('kds-board')).toHaveAttribute('data-layout', 'list');
      const numbers = await tickets.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.number));
      expect(numbers).toEqual([READY, COOKING, NEW]);
      const boxes = await Promise.all([0, 1, 2].map((i) => tickets.nth(i).boundingBox()));
      const lefts = new Set(boxes.map((b) => Math.round(b!.x)));
      if (project === 'mobile') {
        expect(lefts.size, 'one column at 375px').toBe(1);
        expect(boxes[0]!.width).toBeGreaterThan(300);
      } else {
        expect(lefts.size, 'two columns at 768px').toBe(2);
        expect(Math.round(boxes[0]!.y)).toBe(Math.round(boxes[1]!.y));
        expect(boxes[2]!.y).toBeGreaterThan(boxes[0]!.y);
      }
    }
    await expectNoHorizontalOverflow(page);
    await shot(page, 'kds-board', testInfo);
  });

  test('each ticket shows its age with an icon and a word, a running timer, and the notes loud', async ({ page }) => {
    await openKds(page);
    // 21 minutes old: late. The tone is never colour alone.
    const late = ticket(page, READY);
    await expect(late).toHaveAttribute('data-age', 'late');
    await expect(late.getByTestId('kds-age')).toContainText('Late');
    await expect(late.getByTestId('kds-age').locator('[aria-hidden="true"]')).toHaveCount(1);
    await expect(late).toContainText('Table 2');
    const fresh = ticket(page, NEW);
    await expect(fresh).toHaveAttribute('data-age', 'fresh');
    await expect(fresh.getByTestId('kds-age')).toContainText('On time');
    await expect(fresh).toContainText('Table 3');

    // The clock runs every second, in tabular digits.
    const timer = fresh.getByTestId('kds-timer');
    const first = await timer.innerText();
    expect(first).toMatch(/^\d{2}:\d{2}$/);
    await expect.poll(() => timer.innerText(), { timeout: 4000 }).not.toBe(first);
    expect(await timer.evaluate((el) => getComputedStyle(el).fontVariantNumeric)).toContain('tabular-nums');

    // The note is a warning block, set larger than the dish names.
    const cooking = ticket(page, COOKING);
    const note = cooking.getByTestId('kds-instructions');
    await expect(note).toContainText('Less spicy, no onion');
    const size = (loc: Locator) => loc.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(await size(note.locator('p').nth(1))).toBeGreaterThan(await size(cooking.locator('ul li span').nth(1)));
    // "0/N checked" on every ticket.
    await expect(cooking.getByTestId('kds-progress')).toContainText(/0\/\d+ checked/);
  });

  test('one primary action per status moves a ticket from new to served, and it lands in History', async ({ page }, testInfo) => {
    await openKds(page);
    const card = ticket(page, NEW);
    const inColumn = (key: string) => page.getByTestId(`kds-column-${key}`).getByTestId('kds-ticket').filter({ hasText: `#${NEW}` });
    const kanban = testInfo.project.name === 'laptop';

    await expect(primary(card)).toContainText('Accept');
    expect((await primary(card).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await primary(card).click();
    await expect(card).toHaveAttribute('data-status', 'accepted');
    await expect(card.getByTestId('kds-status')).toContainText('Accepted');
    await expect(primary(card)).toContainText('Start preparing');
    if (kanban) await expect(inColumn('progress')).toHaveCount(1);

    await primary(card).click();
    await expect(card).toHaveAttribute('data-status', 'preparing');
    await expect(primary(card)).toContainText('Ready');

    await primary(card).click();
    await expect(card).toHaveAttribute('data-status', 'ready');
    await expect(primary(card)).toContainText('Complete');
    if (kanban) await expect(inColumn('ready')).toHaveCount(1);
    await expect(page.getByRole('status').filter({ hasText: `Order #${NEW} is ready` })).toBeVisible();

    await primary(card).click();
    await expect(card).toHaveCount(0);
    await expect(page.getByTestId('kds-ticket')).toHaveCount(2);

    await openHistory(page);
    const row = page.getByTestId('history-row').first();
    await expect(row).toContainText(`#${NEW}`);
    await expect(row).toContainText('Served');
    await expect(page.getByTestId('history-showing')).toHaveText(/of 39$/);
    await expect(page.getByTestId('kpi-served')).not.toHaveText('0');
    await shot(page, 'kds-history', testInfo);
  });

  test('finishing every ticket shows "All caught up"', async ({ page }) => {
    await openKds(page);
    const ready = ticket(page, READY);
    await primary(ready).click();
    await expect(ready).toHaveCount(0);

    const cooking = ticket(page, COOKING);
    await primary(cooking).click();
    await expect(cooking).toHaveAttribute('data-status', 'ready');
    await primary(cooking).click();
    await expect(cooking).toHaveCount(0);

    const fresh = ticket(page, NEW);
    for (const status of ['accepted', 'preparing', 'ready']) {
      await primary(fresh).click();
      await expect(fresh).toHaveAttribute('data-status', status);
    }
    await primary(fresh).click();
    await expect(fresh).toHaveCount(0);

    await expect(page.getByTestId('kds-empty')).toContainText('All caught up');
    await expect(page.getByTestId('kds-ticket')).toHaveCount(0);
  });

  test('a ticket keeps its place when another ticket changes', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'laptop' || testInfo.project.name === 'desktop', 'the list layout only');
    await openKds(page);
    const order = () => page.getByTestId('kds-ticket').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.number));
    expect(await order()).toEqual([READY, COOKING, NEW]);
    await primary(ticket(page, NEW)).click();
    await expect(ticket(page, NEW)).toHaveAttribute('data-status', 'accepted');
    await primary(ticket(page, COOKING)).click();
    await expect(ticket(page, COOKING)).toHaveAttribute('data-status', 'ready');
    expect(await order()).toEqual([READY, COOKING, NEW]);
  });

  test('the status filters narrow the board and show their counts', async ({ page }, testInfo) => {
    await openKds(page);
    await expect(page.getByTestId('kds-filter-all')).toContainText('All (3)');
    await expect(page.getByTestId('kds-filter-new')).toContainText('New (1)');
    await expect(page.getByTestId('kds-filter-progress')).toContainText('In progress (1)');
    await expect(page.getByTestId('kds-filter-ready')).toContainText('Ready (1)');

    await page.getByTestId('kds-filter-progress').click();
    await expect(page.getByTestId('kds-ticket')).toHaveCount(1);
    await expect(page.getByTestId('kds-ticket')).toHaveAttribute('data-number', COOKING);
    if (testInfo.project.name === 'laptop') await expect(page.getByTestId('kds-column-new')).toHaveCount(0);

    await page.getByTestId('kds-filter-all').click();
    await expect(page.getByTestId('kds-ticket')).toHaveCount(3);
  });

  test('search finds orders by number, table, dish and note', async ({ page }) => {
    await openKds(page);
    const tickets = page.getByTestId('kds-ticket');

    await searchBox(page).fill(COOKING);
    await expect(tickets).toHaveCount(1);
    await expect(tickets).toHaveAttribute('data-number', COOKING);

    await searchBox(page).fill('table 2');
    await expect(tickets).toHaveCount(1);
    await expect(tickets).toHaveAttribute('data-number', READY);

    await searchBox(page).fill('no onion');
    await expect(tickets).toHaveCount(1);
    await expect(tickets).toHaveAttribute('data-number', COOKING);

    // A dish name: read one from the new ticket and search for it.
    await searchBox(page).fill('');
    await expect(tickets).toHaveCount(3);
    const dish = (await ticket(page, NEW).locator('ul li span').nth(1).innerText()).trim();
    await searchBox(page).fill(dish.toLowerCase());
    await expect(tickets.filter({ hasText: `#${NEW}` })).toHaveCount(1);

    await searchBox(page).fill('zzzz');
    await expect(page.getByTestId('kds-no-match')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(tickets).toHaveCount(3);
    await expect(searchBox(page)).toHaveValue('');
  });
});

test.describe('Order details', () => {
  test('opens a real dialog that traps focus, closes on Escape and returns focus', async ({ page }, testInfo) => {
    await openKds(page);
    const details = ticket(page, COOKING).getByTestId('kds-details');
    await details.click();

    const dialog = sheet(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(dialog).toHaveAccessibleName(`Table 7 · #${COOKING}`);
    await expect(dialog.getByTestId('kds-instructions')).toContainText('Less spicy, no onion');
    await expect(dialog.getByTestId('kds-timeline')).toContainText('Placed');
    await expect(dialog.getByTestId('kds-timeline')).toContainText('Accepted');
    await expect(dialog.getByTestId('kds-timeline')).toContainText('Closed');
    await expect(dialog.getByTestId('price-breakdown')).toBeVisible();
    await shot(page, 'kds-detail', testInfo);

    // Tab never leaves the dialog.
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(details).toBeFocused();
  });

  test('the prep checklist is a set of real checkboxes that persist across a reload', async ({ page }) => {
    await openKds(page);
    const card = ticket(page, COOKING);
    const total = await card.locator('ul li').count();
    await card.getByTestId('kds-details').click();

    const boxes = sheet(page).getByTestId('prep-checklist').getByRole('checkbox');
    await expect(boxes).toHaveCount(total);
    await expect(boxes.first()).not.toBeChecked();
    await boxes.first().check();
    await expect(boxes.first()).toBeChecked();
    await expect(sheet(page).getByTestId('kds-sheet-progress')).toHaveText(`1/${total} checked`);
    await page.keyboard.press('Escape');
    await expect(card.getByTestId('kds-progress')).toContainText(`1/${total} checked`);

    await page.reload();
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await ticket(page, COOKING).getByTestId('kds-details').click();
    await expect(sheet(page).getByTestId('prep-checklist').getByRole('checkbox').first()).toBeChecked();
    await sheet(page).getByTestId('prep-checklist').getByRole('checkbox').first().uncheck();
    await expect(sheet(page).getByTestId('kds-sheet-progress')).toHaveText(`0/${total} checked`);
  });

  test('Hold pauses a ticket and Resume brings it back', async ({ page }) => {
    await openKds(page);
    const card = ticket(page, NEW);
    await expect(card.getByTestId('kds-hold')).toHaveCount(0);
    await card.getByTestId('kds-details').click();
    await sheet(page).getByTestId('kds-detail-hold').click();
    await expect(sheet(page).getByTestId('kds-hold')).toContainText('On hold');
    await expect(sheet(page).getByTestId('kds-detail-hold')).toContainText('Resume');
    await page.keyboard.press('Escape');
    await expect(card.getByTestId('kds-hold')).toContainText('On hold');

    await card.getByTestId('kds-details').click();
    await sheet(page).getByTestId('kds-detail-hold').click();
    await expect(sheet(page).getByTestId('kds-hold')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(card.getByTestId('kds-hold')).toHaveCount(0);
  });

  test('the sheet moves a ticket along too, and completing closes it', async ({ page }) => {
    await openKds(page);
    const card = ticket(page, READY);
    await card.getByTestId('kds-details').click();
    await expect(sheet(page).getByTestId('kds-detail-primary')).toContainText('Complete');
    await sheet(page).getByTestId('kds-detail-primary').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(card).toHaveCount(0);
  });

  test('cancelling asks first, and only a confirmed cancel closes the order', async ({ page }) => {
    await openKds(page);
    const card = ticket(page, NEW);
    await card.getByTestId('kds-details').click();
    await sheet(page).getByTestId('kds-detail-cancel').click();

    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText(`Cancel order #${NEW}?`);
    // The destructive choice is never the one that has focus.
    await expect(confirm.getByTestId('kds-cancel-confirm')).not.toBeFocused();
    await confirm.getByTestId('kds-cancel-keep').click();
    await expect(confirm).toHaveCount(0);
    await expect(card).toHaveAttribute('data-status', 'pending');

    await sheet(page).getByTestId('kds-detail-cancel').click();
    await page.getByRole('alertdialog').getByTestId('kds-cancel-confirm').click();
    await expect(card).toHaveCount(0);
    await expect(sheet(page)).toHaveCount(0);

    await openHistory(page);
    const row = page.getByTestId('history-row').first();
    await expect(row).toContainText(`#${NEW}`);
    await expect(row).toContainText('Cancelled');
  });

  test('Print ticket prints a copy of just this ticket', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__printed = 0;
      window.print = () => {
        (window as any).__printed++;
      };
    });
    await openKds(page);
    await ticket(page, COOKING).getByTestId('kds-details').click();
    await sheet(page).getByTestId('kds-detail-print').click();
    expect(await page.evaluate(() => (window as any).__printed)).toBe(1);

    // The paper copy exists only while the sheet is open, is not drawn on screen, and carries the table, number and note.
    const paper = page.getByTestId('print-ticket');
    await expect(paper).toBeHidden();
    await expect(paper).toContainText('Table 7');
    await expect(paper).toContainText(`#${COOKING}`);
    await expect(paper).toContainText('Less spicy, no onion');
    await expect(paper).toContainText('Spice Route Kitchen');
    await page.keyboard.press('Escape');
    await expect(paper).toHaveCount(0);
  });
});

test.describe('Live updates', () => {
  test('a guest order in another tab appears without a reload, and rings once', async ({ page, context }, testInfo) => {
    test.setTimeout(75_000);
    await page.addInitScript(() => {
      (window as any).__rings = 0;
      HTMLMediaElement.prototype.play = function () {
        (window as any).__rings++;
        return Promise.resolve();
      };
    });
    await openKds(page);
    // What was on the board when the screen opened does not ring.
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as any).__rings)).toBe(0);

    const guest = await context.newPage();
    await guestOrders(guest);
    const placed = ticket(page, '1042');
    await expect(placed).toBeVisible({ timeout: 10_000 });
    await expect(placed).toContainText('Dal makhani');
    await expect(placed).toContainText('Table 5');
    await expect.poll(() => page.evaluate(() => (window as any).__rings)).toBe(1);
    await shot(page, 'kds-live', testInfo);

    // An order nobody has touched walks along on a timer; once the kitchen acts on it, the kitchen's word is final.
    const before = await placed.getAttribute('data-status');
    await primary(placed).click();
    await expect(placed).not.toHaveAttribute('data-status', before!);
    await guest.close();
  });

  test('the bell can be turned off, the choice is kept, and a muted kitchen hears nothing', async ({ page, context }) => {
    test.setTimeout(75_000);
    await page.addInitScript(() => {
      (window as any).__rings = 0;
      HTMLMediaElement.prototype.play = function () {
        (window as any).__rings++;
        return Promise.resolve();
      };
    });
    await openKds(page);
    const bell = page.getByTestId('kds-chime');
    await expect(bell).toHaveAttribute('aria-pressed', 'true');
    await bell.click();
    await expect(bell).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.localStorage.getItem('rm:v1:kds-chime'))).toBe('0');

    await page.reload();
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await expect(page.getByTestId('kds-chime')).toHaveAttribute('aria-pressed', 'false');

    const guest = await context.newPage();
    await guestOrders(guest, 'sweet-lassi');
    await expect(ticket(page, '1042')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as any).__rings)).toBe(0);
    await guest.close();
  });

  test('a waiter call shows in the alert banner and Acknowledge clears it', async ({ page, context }, testInfo) => {
    test.setTimeout(60_000);
    await openKds(page);
    const banner = page.locator('[role="alert"][data-testid="waiter-alerts"]');
    await expect(banner.getByTestId('waiter-call')).toHaveCount(0);

    const guest = await context.newPage();
    await guestCallsWaiter(guest);
    const call = banner.getByTestId('waiter-call');
    await expect(call).toHaveCount(1, { timeout: 10_000 });
    await expect(call).toContainText('Table 5');
    await expect(call).toContainText('Just now');
    await expect(call.getByTestId('waiter-ack')).toContainText('Acknowledge');
    expect((await call.getByTestId('waiter-ack').boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await shot(page, 'kds-waiter', testInfo);

    await call.getByTestId('waiter-ack').click();
    await expect(call).toHaveCount(0);
    await guest.close();
  });
});

test.describe('History', () => {
  test('shows today, the top dishes and a paged list whose label matches what is drawn', async ({ page }) => {
    await openKds(page);
    await openHistory(page);
    await expect(page.getByTestId('kpi-served')).toBeVisible();
    await expect(page.getByTestId('kpi-revenue')).toBeVisible();
    await expect(page.getByTestId('kpi-prep')).toBeVisible();
    await expect(page.getByTestId('kpi-peak')).toBeVisible();

    const rows = page.getByTestId('history-row');
    const showing = page.getByTestId('history-showing');
    await expect(showing).toHaveText(/^Showing 1–10 of 38$/);
    await expect(rows).toHaveCount(10);
    await expect(page.getByTestId('history-prev')).toBeDisabled();

    await page.getByTestId('history-next').click();
    await expect(showing).toHaveText('Showing 11–20 of 38');
    await expect(rows).toHaveCount(10);
    await page.getByTestId('history-next').click();
    await page.getByTestId('history-next').click();
    await expect(showing).toHaveText('Showing 31–38 of 38');
    await expect(rows).toHaveCount(8);
    await expect(page.getByTestId('history-next')).toBeDisabled();
    expect((await page.getByTestId('history-prev').boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // Search narrows the list and its label; clearing it brings every order back.
    await searchBox(page).fill('1003');
    await expect(showing).toHaveText('Showing 1–1 of 1');
    await expect(rows).toHaveCount(1);
    await searchBox(page).fill('zzzz');
    await expect(showing).toHaveText('No closed orders match');
    await expect(rows).toHaveCount(0);
    await searchBox(page).fill('');
    await expect(showing).toHaveText('Showing 1–10 of 38');
  });

  test('a closed order opens read only, and a served one adds to the day', async ({ page }) => {
    await openKds(page);
    await primary(ticket(page, READY)).click();
    await expect(ticket(page, READY)).toHaveCount(0);
    await openHistory(page);
    // Served now: counted today, with a prep time worked out from accepted to closed (never a dash once one is timed).
    await expect(page.getByTestId('kpi-served')).not.toHaveText('0');
    await expect(page.getByTestId('kpi-prep')).not.toHaveText('—');
    await expect(page.getByTestId('top-dish').first()).toBeVisible();

    await page.getByTestId('history-open').first().click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page).getByTestId('kds-detail-primary')).toHaveCount(0);
    await expect(sheet(page).getByTestId('kds-detail-cancel')).toHaveCount(0);
    await expect(sheet(page).getByTestId('kds-detail-print')).toBeVisible();
    await expect(sheet(page).getByRole('checkbox').first()).toBeDisabled();
  });

  test('exports every closed order as a UTF-8 CSV with a header row', async ({ page }) => {
    await openKds(page);
    await openHistory(page);
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('history-csv').click()]);
    expect(download.suggestedFilename()).toMatch(/^kitchen-orders-\d{4}-\d{2}-\d{2}\.csv$/);

    const bytes = readFileSync((await download.path())!);
    expect(Array.from(bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    const lines = bytes.toString('utf8').replace(/^﻿/, '').split('\r\n').filter(Boolean);
    expect(lines[0]).toBe('Order number,Table,Placed at,Closed at,Status,Items,Total');
    expect(lines).toHaveLength(1 + 38);
    expect(lines[1]).toMatch(/^1\d{3},(Table \d+|Parcel),\d{4}-\d{2}-\d{2} \d{2}:\d{2},\d{4}-\d{2}-\d{2} \d{2}:\d{2},(Served|Cancelled),.+ ×\d+,\d+\.\d{2}$/);

    // A search narrows the file as well as the list.
    await searchBox(page).fill('1003');
    const [narrow] = await Promise.all([page.waitForEvent('download'), page.getByTestId('history-csv').click()]);
    const narrowLines = readFileSync((await narrow.path())!).toString('utf8').replace(/^﻿/, '').split('\r\n').filter(Boolean);
    expect(narrowLines).toHaveLength(2);
    expect(narrowLines[1].startsWith('1003,')).toBe(true);
  });

  test('CSV cells with commas, quotes and line breaks are quoted, and formulas are defused', () => {
    expect(csvCell('plain')).toBe('plain');
    expect(csvCell('Dal, makhani')).toBe('"Dal, makhani"');
    expect(csvCell('Say "hi"')).toBe('"Say ""hi"""');
    expect(csvCell('two\nlines')).toBe('"two\nlines"');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell(12.5)).toBe('12.5');
    expect(buildCsv(['a', 'b'], [['x,y', 2]])).toBe('﻿a,b\r\n"x,y",2\r\n');
  });
});

test.describe('Header', () => {
  test('owners and managers can reach Admin; a cook sees no link', async ({ page }) => {
    await openKds(page);
    await expect(page.getByTestId('kds-admin-link')).toHaveCount(0);
    await expect(page.getByTestId('restaurant-brand')).toContainText('Spice Route Kitchen');
    await expect(page.getByTestId('kds-connection')).toHaveAttribute('data-state', 'live');
    await expect(page.getByTestId('kds-connection')).toContainText('Live');
  });

  test('the owner has the Admin link', async ({ page }) => {
    await openKds(page, '', 'owner');
    const link = page.getByTestId('kds-admin-link');
    await expect(link).toHaveAttribute('href', '/admin');
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

  test('sign out ends the session', async ({ page }) => {
    test.setTimeout(75_000);
    await signInOnce(page, 'kitchen');
    await page.goto('/kitchen');
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await page.getByTestId('sign-out').click();
    await page.waitForURL('**/admin/login', { timeout: 45_000 });
  });

  test('going offline is said in words', async ({ page, context }) => {
    await openKds(page);
    await context.setOffline(true);
    await expect(page.getByTestId('kds-connection')).toHaveAttribute('data-state', 'offline');
    await expect(page.getByTestId('kds-connection')).toContainText('Offline');
    await context.setOffline(false);
    await expect(page.getByTestId('kds-connection')).toHaveAttribute('data-state', 'live');
  });
});

test.describe('Every size, language and theme', () => {
  for (const lang of LANGUAGES) {
    test(`board in ${lang}: no overflow, 44px controls, no console errors`, async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      await openKds(page, `?lang=${lang}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByTestId('kds-ticket')).toHaveCount(3);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `board ${lang}`).toEqual([]);
      await shot(page, `kds-board-${lang}`, testInfo);

      await page.getByTestId('kds-details').first().click();
      await expect(sheet(page)).toBeVisible();
      await settle(page);
      expect(await smallTouchTargets(page), `details ${lang}`).toEqual([]);
      await shot(page, `kds-detail-${lang}`, testInfo);
      await page.keyboard.press('Escape');

      await openHistory(page);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `history ${lang}`).toEqual([]);
      await shot(page, `kds-history-${lang}`, testInfo);
      expect(errors).toEqual([]);
    });
  }

  test('with a waiter call, the banner and every control still meet 44px and the page does not scroll sideways', async ({ page, context }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    await openKds(page);
    const guest = await context.newPage();
    await guestCallsWaiter(guest);
    await expect(page.getByTestId('waiter-call')).toHaveCount(1, { timeout: 10_000 });
    await settle(page);
    await expectNoHorizontalOverflow(page);
    expect(await smallTouchTargets(page)).toEqual([]);
    expect(errors).toEqual([]);
    await guest.close();
  });

  for (const lang of LANGUAGES) {
    for (const appearance of ['light', 'dark'] as const) {
      test(`no serious accessibility violations in ${lang}, ${appearance}: board, details and history`, async ({ page }) => {
        test.setTimeout(75_000);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await setTheme(page, { appearance });
        await openKds(page, `?lang=${lang}`);
        await waitForMode(page, appearance);
        expect(await seriousViolations(page), 'board').toEqual([]);

        await page.getByTestId('kds-details').first().click();
        await expect(sheet(page)).toBeVisible();
        await settle(page);
        expect(await seriousViolations(page), 'details').toEqual([]);
        await page.keyboard.press('Escape');
        await expect(sheet(page)).toHaveCount(0);

        await openHistory(page);
        expect(await seriousViolations(page), 'history').toEqual([]);
      });
    }
  }

  test('no serious accessibility violations with a waiter call and a confirmation open', async ({ page, context }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setTheme(page, { appearance: 'dark' });
    await openKds(page);
    await waitForMode(page, 'dark');
    const guest = await context.newPage();
    await guestCallsWaiter(guest);
    await expect(page.getByTestId('waiter-call')).toHaveCount(1, { timeout: 10_000 });
    await settle(page);
    expect(await seriousViolations(page), 'banner').toEqual([]);

    await ticket(page, NEW).getByTestId('kds-details').click();
    await sheet(page).getByTestId('kds-detail-cancel').click();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await settle(page);
    expect(await seriousViolations(page), 'confirmation').toEqual([]);
    await guest.close();
  });
});
