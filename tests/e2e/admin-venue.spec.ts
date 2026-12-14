// The back-office screens for the venue: overview, table codes, team and settings. Everything runs on the demo restaurant's shared
// browser storage, so a guest placed in a second page of the same context is seen by the admin, and a setting saved here is seen
// by the guest menu.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';
import { signInAs, type DemoRole } from './helpers/staff';
import { chooseOption, closeSelect, openSelect } from './helpers/select';

const DB_KEY = 'rm:v1:demo-db';

// Guest pages in a second tab and axe over thirteen QR codes are slower than the default 30 seconds allows on a busy dev server.
test.describe.configure({ timeout: 60_000 });

// A 1x1 PNG: a real image the browser can decode, for the logo upload.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/** axe at WCAG 2.2 AA, critical and serious only. The admin frame's own navigation is not part of what these screens are tested for. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('nav, [role="navigation"]').analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 120), data: n.any[0]?.data })) }));
}

async function shot(page: Page, name: string, testInfo: TestInfo) {
  if (!process.env.PW_SHOTS) return;
  // The admin scrolls inside its own frame, so a full-page capture needs the window as tall as the content.
  const original = page.viewportSize()!;
  const content = await page.evaluate(() => (document.getElementById('admin-main')?.scrollHeight ?? 0) + 160);
  await page.setViewportSize({ width: original.width, height: Math.max(original.height, content) });
  await settle(page);
  await page.screenshot({ path: `test-results/app-shots/admin-venue-${name}-${testInfo.project.name}.png` });
  await page.setViewportSize(original);
}

async function openAdmin(page: Page, path: string, { role = 'owner', query = '' }: { role?: DemoRole; query?: string } = {}) {
  await signInAs(page, role);
  await page.goto(`${path}${query}`);
  await expect(page.getByTestId('admin-shell')).toBeVisible();
  await settle(page);
}

/** What the browser's own copy of the demo database says, so a figure on screen can be checked against its source. */
async function todaysFigures(page: Page) {
  return page.evaluate((key) => {
    const db = JSON.parse(window.localStorage.getItem(key)!) as { orders: { order: { createdAt: string; status: string; totals: { total: number } }; kitchenManaged: boolean }[] };
    const dayOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const today = dayOf(new Date());
    const sold = db.orders.filter((s) => s.order.status !== 'cancelled');
    const todays = sold.filter((s) => dayOf(new Date(s.order.createdAt)) === today);
    const revenue = Math.round(todays.reduce((sum, s) => sum + s.order.totals.total, 0) * 100) / 100;
    const active = db.orders.filter((s) => !s.kitchenManaged || ['pending', 'accepted', 'preparing', 'ready'].includes(s.order.status)).length;
    return { orders: todays.length, revenue, average: todays.length ? Math.round((revenue / todays.length) * 100) / 100 : 0, active };
  }, DB_KEY);
}

/** The app's own money format: whole amounts without decimals, Western digits. */
const inr = (n: number) => new Intl.NumberFormat('en-IN-u-nu-latn', { style: 'currency', currency: 'INR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);

/** A guest at table 5 with the menu on screen (the splash that comes first can take a moment). */
async function openGuestMenu(context: BrowserContext) {
  const guest = await context.newPage();
  await guest.goto('/r/demo?table=5');
  await guest.waitForURL('**/r/demo/menu');
  await expect(guest.getByTestId('dish-paneer-tikka')).toBeVisible({ timeout: 20_000 });
  return guest;
}

/** Adds a paneer tikka and opens the cart, by the bar on a phone or the side panel on a wide window. */
async function addTikkaAndOpenCart(guest: Page) {
  await guest.getByTestId('dish-paneer-tikka').getByTestId('add').click();
  await expect(guest.getByTestId('dish-paneer-tikka').getByTestId('quantity')).toHaveText('1');
  // Both controls can be in the page; only one is shown at a given window size.
  const opener = guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).first();
  await opener.click();
  await guest.waitForURL('**/r/demo/cart');
  await expect(guest.getByTestId('cart-lines')).toBeVisible();
}

async function placeGuestOrder(context: BrowserContext) {
  const guest = await openGuestMenu(context);
  await addTikkaAndOpenCart(guest);
  await guest.getByTestId('place-order').click();
  await guest.waitForURL('**/r/demo/success?order=*');
  await guest.close();
}

const card = (page: Page, n: number) => page.getByTestId(`table-card-${n}`);
const urlOf = (el: Locator) => el.getByTestId('qr-url').innerText();

test.describe('Overview', () => {
  test('shows today against yesterday, one revenue chart and the latest orders', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin');
    const figures = await todaysFigures(page);

    await expect(page.getByTestId('stat-orders-value')).toHaveText(String(figures.orders));
    await expect(page.getByTestId('stat-revenue-value')).toHaveText(inr(Math.round(figures.revenue)));
    await expect(page.getByTestId('stat-average-value')).toHaveText(inr(Math.round(figures.average)));
    await expect(page.getByTestId('stat-active-value')).toHaveText(String(figures.active));
    expect(figures.active).toBeGreaterThanOrEqual(3);
    // A change says what it compares to, and the active count does not pretend to have one.
    await expect(page.getByTestId('stat-orders-note')).toContainText(/vs yesterday|Nothing yesterday/);
    await expect(page.getByTestId('stat-active-note')).toHaveText('Not yet served');

    // Seven bars, only the last in the accent, and the same data as a table for assistive technology.
    const bars = page.getByTestId('revenue-chart').locator('[data-testid^="bar-"]');
    await expect(bars).toHaveCount(7);
    await expect(page.getByTestId('revenue-chart').locator('[data-today="true"]')).toHaveCount(1);
    await expect(bars.last()).toHaveAttribute('data-today', 'true');
    const chartTable = page.getByRole('table', { name: 'Revenue and orders for each of the last 7 days' });
    await expect(chartTable.getByRole('row')).toHaveCount(8);

    // The latest eight, newest first, each with its state as an icon and a word.
    const rows = page.getByTestId('recent-orders').locator('[data-testid^="order-"]');
    await expect(rows).toHaveCount(8);
    await expect(rows.first().getByTestId('status-chip')).toHaveAttribute('data-status', 'pending');
    await expect(rows.first().getByTestId('status-chip')).toContainText('Placed');
    await expect(page.getByTestId('recent-orders').getByRole('link')).toHaveCount(0);
    await shot(page, 'overview', testInfo);
  });

  test('a guest order placed in another page raises orders today and active now', async ({ page, context }) => {
    await openAdmin(page, '/admin');
    const before = await todaysFigures(page);
    await expect(page.getByTestId('stat-orders-value')).toHaveText(String(before.orders));
    const newest = await page.getByTestId('recent-orders').locator('[data-testid^="order-"]').first().getAttribute('data-testid');

    await placeGuestOrder(context);

    await expect(page.getByTestId('stat-orders-value')).toHaveText(String(before.orders + 1));
    await expect(page.getByTestId('stat-active-value')).toHaveText(String(before.active + 1));
    await expect(page.getByTestId('recent-orders').locator('[data-testid^="order-"]').first()).not.toHaveAttribute('data-testid', newest!);
  });
});

test.describe('Tables', () => {
  test('every table and the parcel counter has a QR standee (the 4 x 6 inch card) with its name and its link', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/tables');
    const grid = page.getByTestId('table-grid');
    await expect(grid.locator('[data-testid^="table-card-"]')).toHaveCount(13);

    const five = card(page, 5);
    await expect(five.getByRole('heading', { name: 'Table 5' })).toBeVisible();
    await expect(five.getByTestId('qr').locator('svg')).toBeVisible();
    // The card is 2:3 (4 x 6 inches) and says what is on the plate: "TABLE NO.05", and "PARCEL" for the parcel counter.
    const box = (await five.getByTestId('qr').boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(2 / 3, 1);
    await expect(five.getByTestId('qr').locator('[data-part="url"]')).toHaveText('www.restonu.in');
    await expect(five.getByTestId('qr').locator('[data-part="label"]')).toHaveText('TABLE NO.05');
    await expect(card(page, 0).getByTestId('qr').locator('[data-part="label"]')).toHaveText('PARCEL');
    expect(await urlOf(five)).toMatch(/\/r\/demo\?menu=v2&table=5&t=\w{3,}$/);
    expect(await urlOf(card(page, 0))).toMatch(/\/r\/demo\?menu=v2&table=parcel&t=\w{3,}$/);
    await expect(card(page, 0).getByRole('heading', { name: 'Parcel' })).toBeVisible();
    await shot(page, 'tables', testInfo);
  });

  test('the standee keeps its own colours in the dark theme (it is paper, not screen)', async ({ page }) => {
    await setTheme(page, { appearance: 'dark' });
    await openAdmin(page, '/admin/tables');
    await waitForMode(page, 'dark');
    const qr = card(page, 5).getByTestId('qr');
    await expect(qr.locator('svg')).toBeVisible();
    const colours = await qr.evaluate((el) => ({
      ground: getComputedStyle(el.querySelector('svg > rect')!).fill,
      modules: getComputedStyle(el.querySelector('path[shape-rendering]')!).fill,
      plate: getComputedStyle(el.querySelector('rect[rx]')!).fill,
    }));
    expect(colours.ground).toBe('rgb(254, 248, 236)');
    expect(colours.modules).toBe('rgb(0, 0, 0)');
    expect(colours.plate).toBe('rgb(245, 211, 6)');
  });

  test('rotating a code asks first, explains itself and changes the link', async ({ page }) => {
    await openAdmin(page, '/admin/tables');
    const five = card(page, 5);
    const before = await urlOf(five);
    const madeBefore = await five.getByTestId('qr-rotated').innerText();

    await five.getByRole('button', { name: 'Rotate code for Table 5' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Rotate the code for Table 5?');
    await expect(dialog).toContainText('stop working straight away');
    // Cancelling changes nothing.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    expect(await urlOf(five)).toBe(before);

    await five.getByRole('button', { name: 'Rotate code for Table 5' }).click();
    await page.getByTestId('rotate-confirm').click();
    await expect(page.getByTestId('venue-toast')).toContainText('New code made for Table 5');
    await expect.poll(() => urlOf(five)).not.toBe(before);
    expect(await urlOf(five)).toMatch(/\/r\/demo\?menu=v2&table=5&t=[a-z0-9]{8}$/);
    expect(await five.getByTestId('qr-rotated').innerText()).not.toBe(madeBefore);
    // Other tables keep their codes.
    expect(await urlOf(card(page, 6))).toContain('t=d6x7');
  });

  test('a rotated code no longer opens the table: the old printout is turned away, the new one works', async ({ page, context }) => {
    await openAdmin(page, '/admin/tables');
    const five = card(page, 5);
    const toPath = (url: string) => {
      const u = new URL(url);
      return u.pathname + u.search;
    };
    const oldPath = toPath(await urlOf(five));
    expect(oldPath).toBe('/r/demo?menu=v2&table=5&t=d5x7');

    const guest = await context.newPage();
    await guest.goto(oldPath);
    await guest.waitForURL('**/r/demo/menu');

    await five.getByRole('button', { name: 'Rotate code for Table 5' }).click();
    await page.getByTestId('rotate-confirm').click();
    await expect.poll(() => urlOf(five)).not.toContain('t=d5x7');
    const newPath = toPath(await urlOf(five));

    // A guest with the old printout is turned away; the new code opens the table.
    const stale = await context.newPage();
    await stale.goto(oldPath);
    await expect(stale.getByTestId('not-found-ticket')).toBeVisible();
    await stale.goto(newPath);
    await stale.waitForURL('**/r/demo/menu');
  });

  test('switching a table off marks it Off and the guest link for it is refused', async ({ page, context }) => {
    await openAdmin(page, '/admin/tables');
    const seven = card(page, 7);
    await expect(seven.getByTestId('off-badge')).toHaveCount(0);
    await seven.getByRole('switch', { name: 'Active' }).click();
    await expect(seven.getByTestId('off-badge')).toContainText('Off');
    await expect(seven).toHaveAttribute('data-active', 'false');
    await expect(seven).toContainText('not taking orders');

    const guest = await context.newPage();
    await guest.goto('/r/demo?table=7');
    await expect(guest.getByTestId('not-found-ticket')).toBeVisible();
    // Another table still works.
    await guest.goto('/r/demo?table=8');
    await guest.waitForURL('**/r/demo/menu');

    await seven.getByRole('switch', { name: 'Active' }).click();
    await expect(seven.getByTestId('off-badge')).toHaveCount(0);
    await guest.goto('/r/demo?table=7');
    await guest.waitForURL('**/r/demo/menu');
  });

  test('downloads the standee as SVG (4 x 6 in, logo and fonts inside) and as a 1200 x 1800 PNG (4 x 6 in at 300 dpi)', async ({ page }) => {
    await openAdmin(page, '/admin/tables');
    const three = card(page, 3);
    await expect(three.getByTestId('qr').locator('svg')).toBeVisible();

    const [svg] = await Promise.all([page.waitForEvent('download'), three.getByRole('button', { name: 'Download SVG for Table 3' }).click()]);
    expect(svg.suggestedFilename()).toBe('demo-table-3.svg');
    const markup = readFileSync((await svg.path())!, 'utf8');
    expect(markup).toContain('<svg');
    expect(markup).toContain('width="4in" height="6in"');
    expect(markup).toContain('TABLE NO.03');
    // A file for a print shop carries its own logo and fonts, and real colours.
    expect(markup).toContain('data:image/png;base64');
    expect(markup).toContain('@font-face');
    expect(markup).not.toContain('currentColor');

    const [png] = await Promise.all([page.waitForEvent('download'), three.getByRole('button', { name: 'Download PNG for Table 3' }).click()]);
    expect(png.suggestedFilename()).toBe('demo-table-3.png');
    const bytes = readFileSync((await png.path())!);
    expect(bytes.subarray(1, 4).toString()).toBe('PNG');
    // IHDR: width and height are the next eight bytes after the signature and chunk header.
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 1800]);
  });

  test('adds the next table', async ({ page }) => {
    await openAdmin(page, '/admin/tables');
    await expect(card(page, 13)).toHaveCount(0);
    await page.getByTestId('add-table').click();
    await expect(card(page, 13)).toBeVisible();
    await expect(card(page, 13).getByRole('heading', { name: 'Table 13' })).toBeVisible();
    await expect(page.getByTestId('venue-toast')).toContainText('Table 13 added');
    expect(await urlOf(card(page, 13))).toMatch(/\?menu=v2&table=13&t=[a-z0-9]{8}$/);
    await expect(page.getByTestId('table-grid').locator('[data-testid^="table-card-"]')).toHaveCount(14);
    // The parcel counter stays last.
    await expect(page.getByTestId('table-grid').locator('[data-testid^="table-card-"]').last()).toHaveAttribute('data-testid', 'table-card-0');
  });

  test('deletes a dining table and its QR code, persists across reload, invalidates QR link, and protects parcel', async ({ page, context }) => {
    await openAdmin(page, '/admin/tables');
    await expect(card(page, 0).getByTestId('delete-table')).toHaveCount(0);

    const five = card(page, 5);
    const fiveUrl = new URL(await urlOf(five));
    const fiveQrPath = fiveUrl.pathname + fiveUrl.search;

    await five.getByTestId('delete-table').click();
    const dialog = page.getByTestId('delete-dialog');
    await expect(dialog).toContainText('Delete Table 5?');
    await expect(dialog).toContainText('stop working immediately');

    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(five).toBeVisible();
    await expect(page.getByTestId('table-grid').locator('[data-testid^="table-card-"]')).toHaveCount(13);

    await five.getByTestId('delete-table').click();
    await page.getByTestId('delete-confirm').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Table 5 deleted');
    await expect(five).toHaveCount(0);
    await expect(page.getByTestId('table-grid').locator('[data-testid^="table-card-"]')).toHaveCount(12);

    await page.reload();
    await expect(card(page, 5)).toHaveCount(0);
    await expect(page.getByTestId('table-grid').locator('[data-testid^="table-card-"]')).toHaveCount(12);

    const guest = await context.newPage();
    await guest.goto(fiveQrPath);
    await expect(guest.getByTestId('not-found-ticket')).toBeVisible();
    await guest.goto('/r/demo?table=5');
    await expect(guest.getByTestId('not-found-ticket')).toBeVisible();
  });

  test('the name on a standee can be changed, shows as typed, survives a reload and goes back to the default when emptied', async ({ page }) => {
    await openAdmin(page, '/admin/tables');
    const four = card(page, 4);
    await four.getByTestId('edit-name').click();
    const dialog = page.getByTestId('name-dialog');
    await expect(dialog).toContainText('Name on the standee for Table 4');
    await expect(dialog).toContainText('TABLE NO.04');
    await dialog.getByRole('textbox', { name: 'Name on the standee' }).fill('Garden 2');
    await expect(dialog.getByTestId('name-preview').locator('[data-part="label"]')).toHaveText('GARDEN 2');
    // The number and the link are not touched.
    const before = await urlOf(four);
    await dialog.getByTestId('name-save').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('venue-toast')).toContainText('Name saved for Table 4');
    await expect(four.getByTestId('qr').locator('[data-part="label"]')).toHaveText('GARDEN 2');
    expect(await urlOf(four)).toBe(before);
    await expect(four.getByRole('heading', { name: 'Table 4' })).toBeVisible();

    await page.reload();
    await expect(card(page, 4).getByTestId('qr').locator('[data-part="label"]')).toHaveText('GARDEN 2');

    await card(page, 4).getByTestId('edit-name').click();
    await page.getByRole('textbox', { name: 'Name on the standee' }).fill('');
    await page.getByTestId('name-save').click();
    await expect(card(page, 4).getByTestId('qr').locator('[data-part="label"]')).toHaveText('TABLE NO.04');
  });

  test('prints one standee per 4 x 6 inch page, or all of them, with the app hidden', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { printed: number }).printed = 0;
      window.print = () => {
        (window as unknown as { printed: number }).printed += 1;
      };
    });
    await openAdmin(page, '/admin/tables');
    const printed = () => page.evaluate(() => (window as unknown as { printed: number }).printed);

    await card(page, 3).getByRole('button', { name: 'Print Table 3' }).click();
    await expect.poll(printed).toBe(1);
    const sheet = page.getByTestId('print-sheet');
    await expect(sheet.locator('[data-testid^="print-card-"]')).toHaveCount(1);
    await expect(sheet.getByTestId('print-card-3')).toHaveAttribute('data-label', 'TABLE NO.03');
    // On screen the sheet is never shown; in print the app is gone and only the sheet is left.
    await expect(sheet).toBeHidden();
    await page.emulateMedia({ media: 'print' });
    await expect(sheet).toBeVisible();
    await expect(page.getByTestId('admin-shell')).toBeHidden();
    expect(await sheet.getByTestId('print-card-3').evaluate((el) => getComputedStyle(el).breakInside)).toBe('avoid');
    // Each standee is a 4 x 6 inch page: 384 x 576 CSS pixels.
    const printed4x6 = await sheet.getByTestId('print-card-3').evaluate((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]);
    expect(printed4x6.map(Math.round)).toEqual([384, 576]);
    const onePage = await page.pdf({ format: 'A4' });
    await page.emulateMedia({ media: 'screen' });

    await page.getByTestId('print-all').click();
    await expect.poll(printed).toBe(2);
    await expect(sheet.locator('[data-testid^="print-card-"]')).toHaveCount(13);
    await page.emulateMedia({ media: 'print' });
    const allPages = await page.pdf({ format: 'A4' });
    const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    expect(pages(onePage)).toBe(1);
    expect(pages(allPages)).toBeGreaterThan(1);
  });
});

test.describe('Team', () => {
  test('lists the team and invites someone with required 10-digit mobile and optional email', async ({ page }, testInfo) => {
    await openAdmin(page, '/admin/staff');
    await expect(page.getByTestId('staff-staff-1')).toContainText('Asha Mehta');
    await expect(page.getByTestId('staff-staff-1')).toContainText('You');
    await expect(page.getByTestId('staff-staff-4')).toContainText('dev@demo.test');
    await shot(page, 'staff', testInfo);

    await page.getByTestId('invite').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name').fill('Meera Joshi');
    // Mobile is required and must be 10 digits.
    await dialog.getByTestId('invite-submit').click();
    await expect(dialog).toContainText('Enter a 10-digit mobile number');

    for (const badMobile of ['123456789', '98765432101', '987654321a']) {
      await dialog.getByLabel(/Mobile number/i).fill(badMobile);
      await dialog.getByTestId('invite-submit').click();
      await expect(dialog).toContainText('Enter a valid 10-digit mobile number');
    }

    await dialog.getByLabel(/Mobile number/i).fill('9876543210');
    await dialog.getByLabel(/Email/i).fill('meera.at.demo');
    await dialog.getByTestId('invite-submit').click();
    await expect(dialog).toContainText('Enter an email address like name@example.com');

    await dialog.getByLabel(/Email/i).fill('DEV@demo.test');
    await dialog.getByTestId('invite-submit').click();
    await expect(dialog).toContainText('Someone with this email is already on the team');

    await dialog.getByLabel(/Email/i).fill('meera@demo.test');
    await chooseOption(dialog, 'invite-role', 'kitchen');
    await dialog.getByTestId('invite-submit').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('venue-toast')).toContainText('Meera Joshi added to the team');
    const row = page.getByTestId('staff-staff-5');
    await expect(row).toContainText('Meera Joshi');
    await expect(row).toContainText('9876543210');
    await expect(row).toContainText('meera@demo.test');
    await expect(row.getByTestId('staff-role')).toHaveAttribute('data-value', 'kitchen');

    // Duplicate mobile is rejected, and blank email (mobile-only) is allowed.
    await page.getByTestId('invite').click();
    await page.getByRole('dialog').getByLabel('Name').fill('Sita Verma');
    await page.getByRole('dialog').getByLabel(/Mobile number/i).fill('9876543210');
    await page.getByRole('dialog').getByTestId('invite-submit').click();
    await expect(page.getByRole('dialog')).toContainText('Someone with this mobile number is already on the team');

    await page.getByRole('dialog').getByLabel(/Mobile number/i).fill('9876543211');
    await page.getByRole('dialog').getByTestId('invite-submit').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByTestId('staff-staff-6')).toContainText('Sita Verma');
    await expect(page.getByTestId('staff-staff-6')).toContainText('9876543211');

    // The name is also required.
    await page.getByTestId('invite').click();
    await page.getByRole('dialog').getByTestId('invite-submit').click();
    await expect(page.getByRole('dialog')).toContainText('Enter a name');
  });

  test('the demo adds the person at once: no login to hand over, no reset-password action, no restaurant switcher', async ({ page }) => {
    await openAdmin(page, '/admin/staff');
    await expect(page.getByTestId('staff-reset')).toHaveCount(0);
    await expect(page.getByTestId('restaurant-switcher')).toHaveCount(0);

    await page.getByTestId('invite').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('The demo does not send emails');
    await dialog.getByLabel('Name').fill('Nisha Rao');
    await dialog.getByLabel(/Mobile number/i).fill('9876501122');
    await dialog.getByLabel(/Email/i).fill('nisha@demo.test');
    await dialog.getByTestId('invite-submit').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Nisha Rao added to the team');
    await expect(page.getByTestId('credentials-dialog')).toHaveCount(0);
  });

  test('changes a role and switches a member off and on again', async ({ page }) => {
    await openAdmin(page, '/admin/staff');
    const dev = page.getByTestId('staff-staff-4');
    await chooseOption(dev, 'staff-role', 'manager');
    await expect(page.getByTestId('venue-toast')).toContainText('Dev Patel is now Manager');
    await expect(dev.getByTestId('staff-role')).toHaveAttribute('data-value', 'manager');

    await dev.getByRole('switch', { name: 'Active' }).click();
    await expect(dev.getByRole('switch', { name: 'Active' })).not.toBeChecked();
    await expect(page.getByTestId('venue-toast')).toContainText('Dev Patel deactivated');
    // It is stored: a fresh load shows the same.
    await page.reload();
    await expect(page.getByTestId('staff-staff-4').getByTestId('staff-role')).toHaveAttribute('data-value', 'manager');
    await expect(page.getByTestId('staff-staff-4').getByRole('switch', { name: 'Active' })).not.toBeChecked();
  });

  test('the last active owner cannot be demoted or deactivated, and says why', async ({ page }) => {
    await openAdmin(page, '/admin/staff');
    const asha = page.getByTestId('staff-staff-1');
    await expect(asha.getByTestId('staff-note')).toContainText('last active owner');
    await expect(asha.getByTestId('staff-role')).toBeDisabled();
    await expect(asha.getByRole('switch', { name: 'Active' })).toBeDisabled();

    // With a second owner the rule steps aside for roles, and the self rule is then the one in the way.
    const rahul = page.getByTestId('staff-staff-2');
    await chooseOption(rahul, 'staff-role', 'owner');
    await expect(page.getByTestId('venue-toast')).toContainText('Rahul Shah is now Owner');
    await expect(asha.getByTestId('staff-role')).toBeEnabled();
    await expect(asha.getByTestId('staff-note')).toContainText("can't deactivate yourself");
    await expect(asha.getByRole('switch', { name: 'Active' })).toBeDisabled();
    // The second owner can be demoted again while another owner remains.
    await expect(rahul.getByTestId('staff-role')).toBeEnabled();
  });

  test('the service holds the line when the screen is out of date', async ({ page }) => {
    await openAdmin(page, '/admin/staff');
    await chooseOption(page.getByTestId('staff-staff-2'), 'staff-role', 'owner');
    await expect(page.getByTestId('staff-staff-1').getByTestId('staff-role')).toBeEnabled();
    // Behind the screen's back (no change event for this page), the second owner is demoted elsewhere.
    await page.evaluate((key) => {
      const db = JSON.parse(window.localStorage.getItem(key)!);
      db.staff.find((m: { id: string }) => m.id === 'staff-2').role = 'manager';
      window.localStorage.setItem(key, JSON.stringify(db));
    }, DB_KEY);
    await chooseOption(page.getByTestId('staff-staff-1'), 'staff-role', 'manager');
    await expect(page.getByTestId('staff-error')).toContainText('last active owner');
    await expect(page.getByTestId('staff-staff-1').getByTestId('staff-role')).toHaveAttribute('data-value', 'owner');
  });

  test('a manager cannot touch an owner or make one, and the screen says so', async ({ page }) => {
    await openAdmin(page, '/admin/staff', { role: 'manager' });
    const asha = page.getByTestId('staff-staff-1');
    await expect(asha.getByTestId('staff-note')).toContainText("Only an owner can change an owner's role or status");
    await expect(asha.getByTestId('staff-role')).toBeDisabled();
    await expect(asha.getByRole('switch', { name: 'Active' })).toBeDisabled();
    // The manager's own row explains why they cannot switch themselves off, and their role list has no Owner.
    const rahul = page.getByTestId('staff-staff-2');
    await expect(rahul.getByTestId('staff-note')).toContainText("can't deactivate yourself");
    await expect(rahul.getByRole('switch', { name: 'Active' })).toBeDisabled();
    // The chosen option also carries its check icon's text, so each name is matched from its start.
    await expect((await openSelect(rahul, 'staff-role')).getByRole('option')).toHaveText([/^Manager/, /^Kitchen/, /^Waiter/]);
    await closeSelect(page);
    await page.getByTestId('invite').click();
    await expect((await openSelect(page.getByRole('dialog'), 'invite-role')).getByRole('option')).toHaveText([/^Manager/, /^Kitchen/, /^Waiter/]);
    await closeSelect(page);
    await page.keyboard.press('Escape');

    // Even if the control were open, the service refuses. The role list is now a dropdown the page itself keeps shut while it is
    // disabled, so it cannot be forced open from outside. Instead, take an owner's screen (every control on, a second owner so the
    // first one's role can change) and, behind its back, make the session behind it a manager's.
    await openAdmin(page, '/admin/staff');
    await chooseOption(page.getByTestId('staff-staff-2'), 'staff-role', 'owner');
    await expect(asha.getByTestId('staff-role')).toBeEnabled();
    await page.evaluate(() => {
      const key = 'rm:v1:demo-session';
      const session = JSON.parse(window.localStorage.getItem(key)!);
      session.role = 'manager';
      window.localStorage.setItem(key, JSON.stringify(session));
    });
    await chooseOption(asha, 'staff-role', 'waiter');
    await expect(page.getByTestId('staff-error')).toContainText("Only an owner can change an owner's role or status");
    await expect(asha.getByTestId('staff-role')).toHaveAttribute('data-value', 'owner');
  });
});

type SettingsSection = 'general' | 'appearance' | 'languages' | 'currency' | 'business' | 'security' | 'account' | 'plan';

/** Settings shows one section at a time; the page keeps one draft and one Save bar across them, so switching needs no reload. */
async function openSection(page: Page, id: SettingsSection) {
  await page.getByTestId(`settings-tab-${id}`).click();
  await expect(page.getByTestId(`settings-panel-${id}`)).toBeVisible();
}

test.describe('Settings', () => {
  test('a saved change reaches the guest menu: name, colour, languages and GST', async ({ page, context }, testInfo) => {
    await openAdmin(page, '/admin/settings');
    const save = page.getByTestId('save-settings');
    await expect(save).toBeDisabled();
    await expect(page.getByTestId('save-status')).toContainText('All changes saved');

    await page.getByLabel('Restaurant name').fill('Masala Lane Kitchen');
    await expect(page.getByTestId('save-status')).toContainText('You have unsaved changes');
    await openSection(page, 'appearance');
    await page.getByTestId('preset-saffron').click();
    await expect(page.getByTestId('hex-input')).toHaveValue('#D95D24');
    await openSection(page, 'languages');
    await page.getByTestId('locale-gu').getByRole('checkbox').uncheck();
    // The chosen option also carries its check icon's text, so each name is matched from its start.
    await expect((await openSelect(page, 'default-locale')).getByRole('option')).toHaveText([/^English/, /^हिन्दी/]);
    await closeSelect(page);
    await openSection(page, 'currency');
    await page.getByTestId('gst-input').fill('12.5');
    await save.click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    await expect(page.getByTestId('save-status')).toContainText('All changes saved');
    await shot(page, 'settings', testInfo);

    const guest = await openGuestMenu(context);
    await expect(guest.getByTestId('restaurant-brand').first()).toContainText('Masala Lane Kitchen');
    await expect(guest.locator('html')).toHaveAttribute('data-ds-ready', /#D95D24$/i);
    const primary = await guest.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary').trim());
    expect(primary).not.toBe('');
    // Only the languages the restaurant offers.
    const languages = guest.getByTestId('language-switcher').filter({ visible: true }).first().getByRole('button');
    await expect(languages).toHaveCount(2);
    await expect(languages.nth(0)).toContainText('English');
    await expect(languages.nth(1)).toContainText('हिन्दी');
    // GST in the cart is the new rate.
    await addTikkaAndOpenCart(guest);
    await expect(guest.getByTestId('price-breakdown')).toContainText('GST (12.5%)');
    // 12.5% of 260.
    await expect(guest.getByTestId('tax')).toHaveText('₹32.50');
  });

  test('the contrast check shows ratios and words, and notes when the colour was adjusted', async ({ page }) => {
    await openAdmin(page, '/admin/settings?section=appearance');
    const panel = page.getByTestId('contrast-panel');
    for (const pair of ['onPrimary', 'onPrimaryContainer', 'primaryOnSurface', 'textOnSurface']) {
      for (const mode of ['light', 'dark']) {
        const cell = panel.getByTestId(`ratio-${pair}-${mode}`);
        await expect(cell).toContainText(/^\d+\.\d:1/);
        await expect(cell).toContainText(/Pass|Fail/);
      }
    }
    await page.getByTestId('preset-saffron').click();
    await expect(panel.getByTestId('ratio-onPrimary-light')).toHaveAttribute('data-pass', 'true');
    await expect(page.getByTestId('adjusted-notice')).toContainText('Adjusted for readability');
    // The preview is themed from the same generator, light and dark side by side.
    const light = page.getByTestId('preview-light');
    const dark = page.getByTestId('preview-dark');
    await expect(light).toBeVisible();
    await expect(dark).toBeVisible();
    const ground = (el: Locator) => el.evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(await ground(light)).not.toBe(await ground(dark));
  });

  test('rejects a colour that is not #RRGGBB and keeps Save off until it is fixed', async ({ page }) => {
    await openAdmin(page, '/admin/settings?section=appearance');
    const hex = page.getByTestId('hex-input');
    await hex.fill('#12');
    await expect(page.getByText('Use a # and six digits, like #D95D24')).toBeVisible();
    await expect(page.getByTestId('save-settings')).toBeDisabled();
    await expect(page.getByTestId('save-status')).toContainText('Fix the highlighted fields');
    await hex.fill('zz1122');
    await expect(page.getByText('Use a # and six digits, like #D95D24')).toBeVisible();
    // A pasted code without the # is accepted.
    await hex.fill('0b6e4f');
    await expect(hex).toHaveValue('#0B6E4F');
    await expect(page.getByText('Use a # and six digits, like #D95D24')).toHaveCount(0);
    await expect(page.getByTestId('save-settings')).toBeEnabled();
    // A GST rate outside 0 to 28, or with three decimals, is refused too.
    await openSection(page, 'currency');
    await page.getByTestId('gst-input').fill('29');
    await expect(page.getByText('Enter a rate from 0 to 28, with up to 2 decimals')).toBeVisible();
    await page.getByTestId('gst-input').fill('5.125');
    await expect(page.getByText('Enter a rate from 0 to 28, with up to 2 decimals')).toBeVisible();
    await expect(page.getByTestId('save-settings')).toBeDisabled();
  });

  test('English is always on and the default language is chosen among those offered', async ({ page }) => {
    await openAdmin(page, '/admin/settings?section=languages');
    await expect(page.getByTestId('locale-en').getByRole('checkbox')).toBeDisabled();
    await expect(page.getByTestId('locale-en').getByRole('checkbox')).toBeChecked();
    await expect(page.getByText('Always on')).toBeVisible();
    await chooseOption(page, 'default-locale', 'hi');
    await page.getByTestId('locale-hi').getByRole('checkbox').uncheck();
    // Turning the default off hands the default back to English.
    await expect(page.getByTestId('default-locale')).toHaveAttribute('data-value', 'en');
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    await page.reload();
    await expect(page.getByTestId('locale-hi').getByRole('checkbox')).not.toBeChecked();
    await expect(page.getByTestId('locale-gu').getByRole('checkbox')).toBeChecked();
  });

  test('the currency is a saved choice and reaches the guest portal', async ({ page, context }) => {
    await openAdmin(page, '/admin/settings?section=currency');
    await chooseOption(page, 'currency', 'USD');
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    const guest = await openGuestMenu(context);
    const entry = await guest.evaluate(() => JSON.parse(window.sessionStorage.getItem('rm:v1:entry:demo')!) as { restaurant: { currency: string } });
    expect(entry.restaurant.currency).toBe('USD');
    // The guest sees it in the prices, not just in the stored settings.
    await expect(guest.getByTestId('dish-paneer-tikka')).toContainText('$');
    await expect(guest.getByTestId('dish-paneer-tikka')).not.toContainText('₹');
    await page.reload();
    await expect(page.getByTestId('currency')).toHaveAttribute('data-value', 'USD');
  });

  test('the guest link is shown, copyable and fixed', async ({ page }) => {
    await openAdmin(page, '/admin/settings');
    const link = page.getByTestId('guest-link');
    await expect(link).toHaveValue(/\/r\/demo$/);
    await expect(link).toHaveAttribute('readonly', '');
    await expect(page.getByTestId('copy-link')).toBeVisible();
    await expect(page.getByText('cannot be changed here')).toBeVisible();
  });

  test('the time zone and the table-secret switch are saved, and the switch turns away a link without the secret', async ({ page, context }) => {
    await openAdmin(page, '/admin/settings?section=security');
    const zone = page.getByTestId('timezone');
    const secret = page.getByRole('switch', { name: 'Require the secret in table QR links' });
    await expect(zone).toHaveAttribute('data-value', 'Asia/Kolkata');
    const zones = await openSelect(page, 'timezone');
    await expect(zones.getByRole('option')).toHaveCount(32);
    await expect(zones.locator('[data-value="Asia/Dubai"]')).toHaveCount(1);
    await expect(zones.locator('[data-value="America/New_York"]')).toHaveCount(1);
    await closeSelect(page);
    await expect(secret).not.toBeChecked();
    // Plain words about what happens to codes already printed.
    await expect(page.getByText('Codes printed from the Tables page already carry the secret and keep working', { exact: false })).toBeVisible();

    await chooseOption(page, 'timezone', 'Europe/London');
    await secret.click();
    await expect(page.getByTestId('save-status')).toContainText('You have unsaved changes');
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    await page.reload();
    await expect(page.getByTestId('timezone')).toHaveAttribute('data-value', 'Europe/London');
    await expect(page.getByRole('switch', { name: 'Require the secret in table QR links' })).toBeChecked();

    // A guest typing the table number is refused; the printed code (with its secret) still opens the table.
    const guest = await context.newPage();
    await guest.goto('/r/demo?table=5');
    await expect(guest.getByTestId('not-found-ticket')).toBeVisible();
    await guest.goto('/r/demo?table=5&t=d5x7');
    await guest.waitForURL('**/r/demo/menu');

    // Off again: the plain link works.
    await page.getByRole('switch', { name: 'Require the secret in table QR links' }).click();
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    await guest.goto('/r/demo?table=5');
    await guest.waitForURL('**/r/demo/menu');
  });

  test('a saved time zone outside the list is kept as an option, and one nobody knows is refused in words', async ({ page }) => {
    await openAdmin(page, '/admin/settings?section=security');
    const setZone = async (timezone: string) => {
      await page.evaluate(
        ({ key, timezone }) => {
          const db = JSON.parse(window.localStorage.getItem(key)!);
          db.settings.timezone = timezone;
          window.localStorage.setItem(key, JSON.stringify(db));
        },
        { key: DB_KEY, timezone },
      );
      await page.reload();
      await expect(page.getByTestId('timezone')).toBeVisible();
    };

    await setZone('Pacific/Fiji');
    const zone = page.getByTestId('timezone');
    await expect(zone).toHaveAttribute('data-value', 'Pacific/Fiji');
    await expect((await openSelect(page, 'timezone')).getByRole('option')).toHaveCount(33);
    await closeSelect(page);
    await chooseOption(page, 'timezone', 'Asia/Tokyo');
    // The saved one stays on offer so the person can go back to it.
    await expect((await openSelect(page, 'timezone')).locator('[data-value="Pacific/Fiji"]')).toHaveCount(1);
    await closeSelect(page);

    await setZone('Mars/Phobos');
    await openSection(page, 'general');
    await page.getByLabel('Restaurant name').fill('Anything else');
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('save-status')).toContainText("That time zone isn't recognised");
    // Change something and the old complaint no longer applies.
    await page.getByLabel('Restaurant name').fill('Anything else again');
    await expect(page.getByTestId('save-status')).toContainText('You have unsaved changes');
  });

  test('uploads a logo that the guest menu shows', async ({ page, context }) => {
    await openAdmin(page, '/admin/settings');
    await page.getByTestId('dropzone-input').setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByTestId('dropzone-preview')).toBeVisible();
    // The preview in the colour section shows it as well.
    await openSection(page, 'appearance');
    await expect(page.getByTestId('preview-light').locator('img')).toBeVisible();
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    const guest = await openGuestMenu(context);
    await expect(guest.getByTestId('restaurant-brand').first().locator('img')).toBeVisible();
  });

  test('reset demo data asks first, then brings the sample data back', async ({ page }) => {
    await openAdmin(page, '/admin/settings');
    await page.getByLabel('Restaurant name').fill('Temporary name');
    await page.getByTestId('save-settings').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Settings saved');
    // A snackbar sits over the foot of a phone's page until it times out; wait it out before reaching for what is under it.
    await expect(page.getByTestId('venue-toast')).toBeHidden({ timeout: 10_000 });

    await page.getByTestId('reset-demo').click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Reset all demo data?');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel('Restaurant name')).toHaveValue('Temporary name');

    await page.getByTestId('reset-demo').click();
    await page.getByTestId('reset-confirm').click();
    await expect(page.getByTestId('venue-toast')).toContainText('Demo data reset');
    await expect(page.getByLabel('Restaurant name')).toHaveValue('Spice Route Kitchen');
  });
});

test.describe('One-time links', () => {
  test('an expired or used link lands on the sign-in page with a plain message', async ({ page }) => {
    await page.goto('/admin/login?error=link');
    const note = page.getByTestId('sign-in-link-error');
    await expect(note).toContainText('This link has expired or was already used. Choose "Forgot password?" to get a new one, or ask your administrator.');
    // It goes away once they try to sign in.
    await page.getByLabel(/^email/i).fill('someone@example.com');
    await page.getByLabel('Password', { exact: true }).fill('not-a-real-password');
    await page.getByTestId('sign-in-submit').click();
    await expect(note).toHaveCount(0);
  });

  test('the message is readable in every language and both themes', async ({ page }) => {
    const errors = watchErrors(page);
    for (const lang of LANGUAGES) {
      for (const appearance of ['light', 'dark'] as const) {
        await setTheme(page, { appearance });
        await page.goto('/admin/login?error=link&lang=' + lang);
        await expect(page.getByTestId('sign-in-link-error')).toBeVisible();
        await waitForMode(page, appearance);
        await settle(page);
        await expectNoHorizontalOverflow(page);
        expect(await seriousViolations(page), 'axe (' + lang + ', ' + appearance + ')').toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });

  test('the password page needs a real session: with none, a visitor is sent to sign in with the same message', async ({ page }) => {
    // The demo sign-in lets the page through the route guard, but a demo has no password to set, so there is no session to set it for.
    await signInAs(page, 'owner');
    await page.goto('/admin/set-password');
    await page.waitForURL('**/admin/login?error=link', { timeout: 30_000 });
    await expect(page.getByTestId('sign-in-link-error')).toBeVisible();
  });

  test('a signed-out visitor never sees the password page: the route guard sends them to sign in', async ({ page }) => {
    await page.goto('/admin/set-password');
    await page.waitForURL(/\/admin\/login\?next=%2Fadmin%2Fset-password/, { timeout: 30_000 });
  });
});

// Every screen, in every language and both themes, at every window size.
const SCREENS = [
  { name: 'overview', path: '/admin', ready: (page: Page) => expect(page.getByTestId('recent-orders').locator('[data-testid^="order-"]').first()).toBeVisible() },
  { name: 'tables', path: '/admin/tables', ready: (page: Page) => expect(card(page, 12).getByTestId('qr').locator('svg')).toBeVisible() },
  { name: 'staff', path: '/admin/staff', ready: (page: Page) => expect(page.getByTestId('staff-staff-4')).toBeVisible() },
  { name: 'settings', path: '/admin/settings', ready: (page: Page) => expect(page.getByTestId('settings-nav')).toBeVisible() },
];

test.describe('Every screen holds up', () => {
  for (const screen of SCREENS) {
    for (const lang of LANGUAGES) {
      test(`${screen.name} in ${lang}: no overflow, 44px targets, no errors, accessible in light and dark`, async ({ page }) => {
        const errors = watchErrors(page);
        await signInAs(page, 'owner');
        for (const appearance of ['light', 'dark'] as const) {
          await setTheme(page, { appearance });
          await page.goto(`${screen.path}?lang=${lang}`);
          await expect(page.locator('html')).toHaveAttribute('lang', lang);
          await expect(page.getByTestId('admin-shell')).toBeVisible();
          await screen.ready(page);
          await waitForMode(page, appearance);
          await settle(page);

          await expectNoHorizontalOverflow(page);
          // The logo field's real file input is visually hidden behind its 96px-tall drop area, which is the target a finger hits.
          const small = (await smallTouchTargets(page)).filter((c) => !(screen.name === 'settings' && c.tag === 'input' && c.w === 1 && c.h === 1));
          expect(small, `controls under 44px (${appearance})`).toEqual([]);
          expect(await seriousViolations(page), `axe serious or critical (${appearance})`).toEqual([]);
        }
        expect(errors).toEqual([]);
      });
    }
  }
});
