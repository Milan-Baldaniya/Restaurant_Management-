// The kitchen display (/kitchen) on the demo restaurant. The demo database is seeded with three tickets (new, preparing,
// ready) and 38 closed orders over seven days, and it is shared by every tab of a browser: a guest ordering in a second page
// is what the kitchen sees, with no server in between.
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';
import { COMBO_LINES, HISTORY_LINES, OPTION_LINES, TOP_ALONE, TOP_COMBO, TOP_TYPO, optionsOf, partsOf } from './helpers/order-options';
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

// A guest uses the new guest menu (the default since the V2 rollout): the page shows ONE category at a time, chosen in the band; a dish card
// opens the dish drawer, whose Order pill adds it; "Call waiter" is a row of the top bar's more menu. The demo dishes below live in these categories.
const GUEST_CATEGORY: Record<string, string> = { 'dal-makhani': 'cat-mains', 'sweet-lassi': 'cat-drinks' };

/** A guest at table 5 opens the demo menu, in a second page of the same browser context. */
async function guestOpensMenu(guest: Page) {
  await guest.goto('/r/demo?table=5');
  await guest.waitForURL('**/r/demo/menu');
  await expect(guest.getByTestId('menu-v2')).toBeVisible();
}

/** A guest at table 5 orders one dish, in a second page of the same browser context. */
async function guestOrders(guest: Page, dish = 'dal-makhani') {
  await guestOpensMenu(guest);
  const tab = guest.getByTestId(`category-${GUEST_CATEGORY[dish]}`);
  await tab.scrollIntoViewIfNeeded();
  await tab.click();
  await expect(tab).toHaveAttribute('aria-current', 'true');
  const card = guest.getByTestId(`dish-photo-${dish}`);
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await guest.getByTestId('option-add').click();
  await expect(guest.getByTestId('option-sheet')).toHaveCount(0);
  // A phone and a tablet have the bar over the menu; from 1200 px the order is docked beside it.
  await guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).click();
  await guest.waitForURL('**/r/demo/cart');
  await guest.getByTestId('place-order').click();
  await guest.waitForURL('**/r/demo/success?order=*');
}

async function guestCallsWaiter(guest: Page) {
  await guestOpensMenu(guest);
  await guest.getByTestId('more-menu').click();
  await expect(guest.getByRole('menu')).toBeVisible();
  await guest.getByTestId('call-waiter').click();
  // The menu closes, and the call is told once it has been delivered.
  await expect(guest.locator('.MuiSnackbar-root')).toContainText('Waiter notified');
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

// ── Order lines with options ─────────────────────────────────────────────────────────────────────────────────────────
// A dish with sizes and extras reaches the kitchen as an order line that carries what the guest chose (OrderLine.options). These tests
// put such lines straight into the demo database (the record the guest portal writes) on the seeded "preparing" ticket, so they do not
// depend on the guest screens. Lines: Dal makhani Full + Extra butter x2, Dal makhani Half, a Veg thali with six choices, a plain Butter naan.
const DB_KEY = 'rm:v1:demo-db';

type SeedLine = { price: number; quantity: number; options: readonly object[] };

/** Replaces the lines of one seeded order with OPTION_LINES (or the lines given) and tells the kitchen screen (the database announces changes the same way). */
async function seedOptionLines(page: Page, number = COOKING, lines: readonly SeedLine[] = OPTION_LINES) {
  await page.evaluate(
    ({ key, number, lines }) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      const stored = db.orders.find((s: { order: { number: string } }) => s.order.number === number);
      const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
      stored.order.lines = lines;
      stored.order.totals = { ...stored.order.totals, subtotal, discount: 0, tax: subtotal * 0.05, total: subtotal * 1.05 };
      window.localStorage.setItem(key, JSON.stringify(db));
      window.dispatchEvent(new Event('rm:demo-db-changed'));
    },
    { key: DB_KEY, number, lines },
  );
  await expect(ticket(page, number).getByTestId('line-options')).toHaveCount(lines.filter((l) => l.options.length > 0).length);
}

/** Adds served orders to the demo database, each closed `closedMinutesAgo` minutes ago (so the smallest number is the newest), and tells the kitchen screen. */
async function seedServedOrders(page: Page, orders: { number: string; closedMinutesAgo: number; lines: readonly object[] }[]) {
  await page.evaluate(
    ({ key, orders }) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      const template = db.orders.find((s: { order: { status: string } }) => s.order.status === 'completed');
      const now = Date.now();
      for (const spec of orders) {
        const base = JSON.parse(JSON.stringify(template));
        base.key = `seed-served-${spec.number}`;
        Object.assign(base.order, {
          id: `demo-seed-${spec.number}`,
          number: spec.number,
          status: 'completed',
          createdAt: new Date(now - (spec.closedMinutesAgo + 10) * 60_000).toISOString(),
          acceptedAt: new Date(now - (spec.closedMinutesAgo + 9) * 60_000).toISOString(),
          closedAt: new Date(now - spec.closedMinutesAgo * 60_000).toISOString(),
          lines: spec.lines,
          prepChecked: [],
        });
        db.orders.push(base);
      }
      window.localStorage.setItem(key, JSON.stringify(db));
      window.dispatchEvent(new Event('rm:demo-db-changed'));
    },
    { key: DB_KEY, orders },
  );
}

const fontSize = (loc: Locator) => loc.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

/** Every "inner" lies inside "outer" and shows all of its text: nothing is cut off at the side or at the bottom. */
async function expectContained(outer: Locator, inner: Locator) {
  const frame = (await outer.boundingBox())!;
  for (const element of await inner.all()) {
    const box = (await element.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(frame.x - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
    const clipped = await element.evaluate((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 || getComputedStyle(el).textOverflow === 'ellipsis');
    expect(clipped, 'the options are not cut short').toBe(false);
  }
}

test.describe('Order lines with options', () => {
  test('a ticket shows the options under each dish, and one dish with two sets of choices is two rows', async ({ page }, testInfo) => {
    await openKds(page);
    await seedOptionLines(page);
    const card = ticket(page, COOKING);
    const rows = card.locator('ul li');
    await expect(rows).toHaveCount(OPTION_LINES.length);
    await expect(card.getByTestId('kds-progress')).toContainText('0/4 checked');

    for (const [i, line] of OPTION_LINES.entries()) {
      const row = rows.nth(i);
      await expect(row).toContainText(line.name.en);
      if (line.options.length === 0) {
        await expect(row.getByTestId('line-options')).toHaveCount(0);
        continue;
      }
      const options = row.getByTestId('line-options');
      await expect(options).toHaveText(optionsOf(i));
      // A second line under the dish name, on the same left edge, and as large as the quantity next to it.
      const name = (await row.locator('div > span').first().boundingBox())!;
      const under = (await options.boundingBox())!;
      expect(under.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
      expect(Math.abs(under.x - name.x)).toBeLessThanOrEqual(1);
      expect(await fontSize(options)).toBeGreaterThanOrEqual(await fontSize(row.locator(':scope > span').last()));
    }
    // The two Dal makhani rows are told apart by what was chosen.
    await expect(rows.nth(0)).toContainText('Full, Extra butter');
    await expect(rows.nth(1)).toContainText('Half');
    await expect(rows.nth(1)).not.toContainText('Full');

    // The long list wraps inside the ticket instead of running past it or being cut.
    await expectContained(card, card.getByTestId('line-options'));
    await expectNoHorizontalOverflow(page);
    await shot(page, 'kds-board-options', testInfo);
  });

  test('the checklist has a row for every line: two sets of choices of one dish tick off separately and the ticks survive a reload', async ({ page }) => {
    await openKds(page);
    await seedOptionLines(page);
    await ticket(page, COOKING).getByTestId('kds-details').click();

    const list = sheet(page).getByTestId('prep-checklist');
    const boxes = list.getByRole('checkbox');
    await expect(boxes).toHaveCount(OPTION_LINES.length);
    await expect(list.getByTestId('line-options')).toHaveCount(3);
    await expect(list.getByTestId('line-options').nth(0)).toHaveText('Full, Extra butter');
    await expect(list.getByTestId('line-options').nth(1)).toHaveText('Half');
    // The options are part of each row's name, so two rows of one dish are not read out the same way.
    await expect(boxes.nth(0)).toHaveAccessibleName(/Dal makhani[\s\S]*Full, Extra butter/);
    await expect(boxes.nth(1)).toHaveAccessibleName(/Dal makhani[\s\S]*Half/);
    await expect(boxes.nth(1)).not.toHaveAccessibleName(/Full/);

    await boxes.nth(1).check();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(boxes.nth(0)).not.toBeChecked();
    await expect(sheet(page).getByTestId('kds-sheet-progress')).toHaveText('1/4 checked');
    await page.keyboard.press('Escape');
    await expect(ticket(page, COOKING).getByTestId('kds-progress')).toContainText('1/4 checked');

    await page.reload();
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await ticket(page, COOKING).getByTestId('kds-details').click();
    const again = sheet(page).getByTestId('prep-checklist').getByRole('checkbox');
    await expect(again.nth(1)).toBeChecked();
    await expect(again.nth(0)).not.toBeChecked();
    await expect(again.nth(2)).not.toBeChecked();
  });

  test('the printed ticket has the options as a second line under the dish, as large as the quantity, and never cut short', async ({ page }) => {
    await openKds(page);
    await seedOptionLines(page);
    await ticket(page, COOKING).getByTestId('kds-details').click();
    const paper = page.getByTestId('print-ticket');
    await expect(paper).toBeHidden();

    // On paper the ticket is the only thing on the page.
    await page.emulateMedia({ media: 'print' });
    await expect(paper).toBeVisible();
    const lines = paper.locator('.print-kt-lines li');
    await expect(lines).toHaveCount(OPTION_LINES.length);
    for (const [i, line] of OPTION_LINES.entries()) {
      await expect(lines.nth(i)).toContainText(line.name.en);
      if (line.options.length > 0) await expect(lines.nth(i).getByTestId('line-options')).toHaveText(optionsOf(i));
      else await expect(lines.nth(i).getByTestId('line-options')).toHaveCount(0);
    }

    const measured = await paper.evaluate((root) => {
      const frame = root.getBoundingClientRect();
      return {
        width: frame.width,
        rows: Array.from(root.querySelectorAll('.print-kt-lines li')).map((li) => {
          const qty = li.querySelector('.print-kt-qty')!.getBoundingClientRect();
          const qtyStyle = getComputedStyle(li.querySelector('.print-kt-qty')!);
          const options = li.querySelector('[data-testid="line-options"]');
          if (!options) return null;
          const box = options.getBoundingClientRect();
          const style = getComputedStyle(options);
          return {
            qtySize: parseFloat(qtyStyle.fontSize),
            size: parseFloat(style.fontSize),
            weight: Number(style.fontWeight),
            display: style.display,
            below: box.top - qty.top,
            fromQuantity: box.left - qty.right,
            inside: box.right <= frame.right + 0.5,
            clipped: options.scrollWidth > options.clientWidth + 1 || options.scrollHeight > options.clientHeight + 1 || style.textOverflow === 'ellipsis' || style.overflow !== 'visible',
          };
        }),
      };
    });
    // An 80 mm roll: the slip is never wider.
    expect(measured.width).toBeLessThanOrEqual((80 * 96) / 25.4 + 1);
    const withOptions = measured.rows.filter((r): r is NonNullable<typeof r> => r !== null);
    expect(withOptions).toHaveLength(3);
    for (const row of withOptions) {
      expect(row.size, 'as large as the quantity').toBeGreaterThanOrEqual(row.qtySize);
      expect(row.weight, 'bold, so it reads at a glance').toBeGreaterThanOrEqual(600);
      expect(row.display).toBe('block');
      expect(row.below, 'a second line, below the dish').toBeGreaterThan(15);
      expect(row.fromQuantity, 'in the dish column, not under the quantity').toBeGreaterThanOrEqual(0);
      expect(row.inside).toBe(true);
      expect(row.clipped).toBe(false);
    }
    await page.emulateMedia({ media: 'screen' });
  });

  test('search finds a ticket by an option the guest chose, alone or with the dish', async ({ page }) => {
    await openKds(page);
    await seedOptionLines(page);
    const tickets = page.getByTestId('kds-ticket');

    // "Paneer butter masala" is also a dish on the demo menu (a seeded ticket may hold it), so the thali's choices are searched by names no dish has.
    for (const query of ['extra butter', 'dal makhani half', 'extra papad', 'less spicy']) {
      await searchBox(page).fill(query);
      await expect(tickets, query).toHaveCount(1);
      await expect(tickets).toHaveAttribute('data-number', COOKING);
    }
    // An option belongs to its own dish only, and a made-up one matches nothing.
    await searchBox(page).fill('butter naan half');
    await expect(page.getByTestId('kds-no-match')).toBeVisible();
    await searchBox(page).fill('jumbo size');
    await expect(page.getByTestId('kds-no-match')).toBeVisible();

    // In Hindi the Hindi option names find it too.
    await page.goto('/kitchen?lang=hi');
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await searchBox(page).fill(optionsOf(1, 'hi'));
    await expect(tickets).toHaveCount(1);
    await expect(tickets).toHaveAttribute('data-number', COOKING);
  });

  test('History tells the options with each dish, counts Half and Full as one top dish, and exports them', async ({ page }) => {
    await openKds(page);
    // A served order of 30 Full (with extra butter) and 20 Half of one dish, the newest closed order of the day.
    await page.evaluate(
      ({ key, lines }) => {
        const db = JSON.parse(window.localStorage.getItem(key)!);
        const base = JSON.parse(JSON.stringify(db.orders.find((s: { order: { status: string } }) => s.order.status === 'completed')));
        const now = Date.now();
        base.key = 'seed-options-1100';
        Object.assign(base.order, {
          id: 'demo-seed-1100',
          number: '1100',
          status: 'completed',
          createdAt: new Date(now - 10 * 60_000).toISOString(),
          acceptedAt: new Date(now - 9 * 60_000).toISOString(),
          closedAt: new Date(now - 1000).toISOString(),
          lines,
          prepChecked: [],
        });
        db.orders.push(base);
        window.localStorage.setItem(key, JSON.stringify(db));
        window.dispatchEvent(new Event('rm:demo-db-changed'));
      },
      { key: DB_KEY, lines: HISTORY_LINES },
    );
    await openHistory(page);

    const top = page.getByTestId('top-dish');
    await expect(top.first()).toContainText('Corner special');
    await expect(top.first()).toContainText('50 sold');
    await expect(top.filter({ hasText: 'Corner special' }), 'one dish, not one per size').toHaveCount(1);

    const row = page.getByTestId('history-row').first();
    await expect(row).toContainText('#1100');
    await expect(row).toContainText('Corner special (Full, Extra butter) ×30, Corner special (Half) ×20');

    await searchBox(page).fill('1100');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('history-csv').click()]);
    const csv = readFileSync((await download.path())!).toString('utf8').replace(/^\uFEFF/, '').split('\r\n').filter(Boolean);
    expect(csv).toHaveLength(2);
    expect(csv[1]).toContain('"Corner special (Full, Extra butter) ×30; Corner special (Half) ×20"');
  });

  for (const lang of LANGUAGES) {
    test(`long option lists wrap inside the ticket and the sheet at 360px in ${lang}`, async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 360, height: 780 });
      await openKds(page, `?lang=${lang}`);
      await seedOptionLines(page);
      const card = ticket(page, COOKING);
      await expect(card.getByTestId('line-options').nth(2)).toHaveText(optionsOf(2, lang));
      await settle(page);
      await expectNoHorizontalOverflow(page);
      await expectContained(card, card.getByTestId('line-options'));
      expect(await smallTouchTargets(page), `board ${lang}`).toEqual([]);

      await card.getByTestId('kds-details').click();
      await expect(sheet(page)).toBeVisible();
      await settle(page);
      const checklist = sheet(page).getByTestId('prep-checklist');
      await expect(checklist.getByTestId('line-options').nth(2)).toHaveText(optionsOf(2, lang));
      await expectNoHorizontalOverflow(page);
      await expectContained(checklist, checklist.getByTestId('line-options'));
      expect(await smallTouchTargets(page), `details ${lang}`).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  // Found by the search test above: at 768 px in Hindi and Gujarati the longer filter chips squeezed the search box to 0 px.
  for (const lang of LANGUAGES) {
    test(`the search box keeps a usable width next to the filter chips in ${lang}`, async ({ page }) => {
      await openKds(page, `?lang=${lang}`);
      const box = await searchBox(page).boundingBox();
      expect(box, 'the search input is on screen').not.toBeNull();
      expect(box!.width, 'wide enough to type a dish in').toBeGreaterThanOrEqual(160);
    });
  }

  test('no serious accessibility violations with options on the board and in the sheet (Hindi, dark)', async ({ page }) => {
    test.setTimeout(75_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setTheme(page, { appearance: 'dark' });
    await openKds(page, '?lang=hi');
    await waitForMode(page, 'dark');
    await seedOptionLines(page);
    await settle(page);
    expect(await seriousViolations(page), 'board').toEqual([]);

    await ticket(page, COOKING).getByTestId('kds-details').click();
    await expect(sheet(page)).toBeVisible();
    await settle(page);
    expect(await seriousViolations(page), 'details').toEqual([]);
  });
});

// ── Combos made of the menu's own dishes ─────────────────────────────────────────────────────────────────────────────
// A combo is an ordinary dish whose parts are other dishes of the menu; its order line lists them as options that carry the dish (`itemId`) and a count
// (`qty`, above one only; docs/menu/combo-spec.md, section 4). The lines are COMBO_LINES (tests/e2e/helpers/order-options.ts), put straight into the demo
// database like the option lines above, so they depend on neither the guest screens nor a combo on the demo menu: Burger combo x2 (Chips, Corner burger,
// Coke), a Family thali combo with six parts (Roti x2 and Shrikhand x2 among them) and a plain Butter naan.
test.describe('Combos', () => {
  test('a ticket lists the parts of a combo under it, a count above one after the part, and the checklist and the printed ticket say the same', async ({ page }, testInfo) => {
    await openKds(page);
    await seedOptionLines(page, COOKING, COMBO_LINES);
    const card = ticket(page, COOKING);
    const rows = card.locator('ul li');
    await expect(rows).toHaveCount(COMBO_LINES.length);
    await expect(card.getByTestId('kds-progress')).toContainText('0/3 checked');

    await expect(rows.nth(0)).toContainText('Burger combo');
    await expect(rows.nth(0).getByTestId('line-options')).toHaveText('Chips, Corner burger, Coke');
    await expect(rows.nth(1).getByTestId('line-options')).toHaveText('Roti x2, Paneer butter masala, Dal tadka, Jeera rice, Masala papad, Shrikhand x2');
    await expect(rows.nth(1).getByTestId('line-options')).toHaveText(partsOf(1));
    await expect(rows.nth(2).getByTestId('line-options')).toHaveCount(0);
    // The parts sit under the combo's name, and a long list wraps inside the ticket.
    const name = (await rows.nth(1).locator('div > span').first().boundingBox())!;
    const under = (await rows.nth(1).getByTestId('line-options').boundingBox())!;
    expect(under.y).toBeGreaterThanOrEqual(name.y + name.height - 1);
    await expectContained(card, card.getByTestId('line-options'));
    await expectNoHorizontalOverflow(page);
    await shot(page, 'kds-board-combo', testInfo);

    // The checklist is one row per line, never one per part.
    await card.getByTestId('kds-details').click();
    const boxes = sheet(page).getByTestId('prep-checklist').getByRole('checkbox');
    await expect(boxes).toHaveCount(COMBO_LINES.length);
    await expect(boxes.nth(0)).toHaveAccessibleName(/Burger combo[\s\S]*Chips, Corner burger, Coke/);
    await expect(sheet(page).getByTestId('prep-checklist').getByTestId('line-options').nth(1)).toHaveText(partsOf(1));
    await boxes.nth(0).check();
    await expect(boxes.nth(0)).toBeChecked();
    await expect(boxes.nth(1)).not.toBeChecked();
    await expect(sheet(page).getByTestId('kds-sheet-progress')).toHaveText('1/3 checked');

    // On paper the parts are a second line under the combo, as large as the quantity.
    const paper = page.getByTestId('print-ticket');
    await page.emulateMedia({ media: 'print' });
    await expect(paper).toBeVisible();
    const lines = paper.locator('.print-kt-lines li');
    await expect(lines).toHaveCount(COMBO_LINES.length);
    await expect(lines.nth(0).getByTestId('line-options')).toHaveText(partsOf(0));
    await expect(lines.nth(1).getByTestId('line-options')).toHaveText(partsOf(1));
    const sizes = await lines.nth(1).evaluate((li) => ({
      qty: parseFloat(getComputedStyle(li.querySelector('.print-kt-qty')!).fontSize),
      parts: parseFloat(getComputedStyle(li.querySelector('[data-testid="line-options"]')!).fontSize),
      clipped: (() => {
        const el = li.querySelector('[data-testid="line-options"]')!;
        return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      })(),
    }));
    expect(sizes.parts).toBeGreaterThanOrEqual(sizes.qty);
    expect(sizes.clipped, 'the parts are not cut short').toBe(false);
    await page.emulateMedia({ media: 'screen' });
  });

  test('search finds a ticket by one of the parts of its combo, alone or with the combo, in either language', async ({ page }) => {
    await openKds(page);
    await seedOptionLines(page, COOKING, COMBO_LINES);
    const tickets = page.getByTestId('kds-ticket');
    for (const query of ['chips', 'burger combo chips', 'corner burger', 'shrikhand', 'family thali combo']) {
      await searchBox(page).fill(query);
      await expect(tickets, query).toHaveCount(1);
      await expect(tickets).toHaveAttribute('data-number', COOKING);
    }
    // A part belongs to its own combo only, and a dish that is in no combo matches nothing.
    await searchBox(page).fill('butter naan chips');
    await expect(page.getByTestId('kds-no-match')).toBeVisible();
    await searchBox(page).fill('pepsi');
    await expect(page.getByTestId('kds-no-match')).toBeVisible();

    await page.goto('/kitchen?lang=hi');
    await expect(page.getByTestId('kds-board')).toBeVisible();
    await searchBox(page).fill(COMBO_LINES[1].options[5].choiceName.hi);
    await expect(tickets).toHaveCount(1);
    await expect(tickets).toHaveAttribute('data-number', COOKING);
  });

  test('History counts a dish by its id: alone, inside combos and under a typo are one entry, and the combo lists its parts', async ({ page }) => {
    await openKds(page);
    // Oldest first: 3 Corner burgers typed "Corner barger" (the same dish id), 4 alone, then 12 Burger combos with two Corner burgers each (the newest).
    await seedServedOrders(page, [
      { number: '1102', closedMinutesAgo: 3, lines: [TOP_TYPO] },
      { number: '1103', closedMinutesAgo: 2, lines: [TOP_ALONE] },
      { number: '1104', closedMinutesAgo: 1, lines: [TOP_COMBO] },
    ]);
    await openHistory(page);

    // 4 alone + 12 x 2 inside combos + 3 typed another way = 31 of one dish; the newest name shown; the combo counts as itself.
    const top = page.getByTestId('top-dish');
    await expect(top.first()).toContainText('Corner burger');
    await expect(top.first()).toContainText('31 sold');
    await expect(top.first().getByTestId('top-dish-combos')).toHaveText('24 of them inside combos');
    await expect(top.filter({ hasText: 'Corner burger' }), 'one dish, however it was typed or sold').toHaveCount(1);
    await expect(top.filter({ hasText: 'barger' })).toHaveCount(0);
    const combo = top.filter({ hasText: 'Burger combo' });
    await expect(combo).toHaveCount(1);
    await expect(combo).toContainText('12 sold');
    await expect(combo.getByTestId('top-dish-combos'), 'nothing is said for a dish that was never inside a combo').toHaveCount(0);

    // The closed order lists its parts after the combo, and so does the CSV.
    const row = page.getByTestId('history-row').first();
    await expect(row).toContainText('#1104');
    await expect(row).toContainText('Burger combo (Chips, Corner burger x2, Coke) ×12');
    await searchBox(page).fill('1104');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('history-csv').click()]);
    const csv = readFileSync((await download.path())!).toString('utf8').replace(/^﻿/, '').split('\r\n').filter(Boolean);
    expect(csv).toHaveLength(2);
    expect(csv[1]).toContain('"Burger combo (Chips, Corner burger x2, Coke) ×12"');
  });

  for (const lang of LANGUAGES) {
    test(`a long list of parts wraps inside the ticket and the sheet at 360px in ${lang}`, async ({ page }) => {
      test.setTimeout(60_000);
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 360, height: 780 });
      await openKds(page, `?lang=${lang}`);
      await seedOptionLines(page, COOKING, COMBO_LINES);
      const card = ticket(page, COOKING);
      await expect(card.getByTestId('line-options').nth(1)).toHaveText(partsOf(1, lang));
      await settle(page);
      await expectNoHorizontalOverflow(page);
      await expectContained(card, card.getByTestId('line-options'));
      expect(await smallTouchTargets(page), `board ${lang}`).toEqual([]);

      await card.getByTestId('kds-details').click();
      await expect(sheet(page)).toBeVisible();
      await settle(page);
      const checklist = sheet(page).getByTestId('prep-checklist');
      await expect(checklist.getByTestId('line-options').nth(1)).toHaveText(partsOf(1, lang));
      await expectNoHorizontalOverflow(page);
      await expectContained(checklist, checklist.getByTestId('line-options'));
      expect(await smallTouchTargets(page), `details ${lang}`).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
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
