// The order history and the activity log against the REAL Supabase project, on the isolated e2e-orders restaurant: real orders placed
// as a guest (the same database function the guest portal calls), moved along by a real signed-in cook, then read back by a real
// signed-in owner through the screens. Nothing here touches any other restaurant.
//
// Every order made by a run carries the guest name "<stamp> Tester", so a search for that stamp isolates exactly this run's orders
// whatever earlier runs left behind, and the figures on screen can be checked against what the database function returned.
//
// `?pageSize=5` (a harmless hook: it only ever makes pages smaller) makes pages of five, so paging and the export's paging are
// exercised with a dozen orders instead of fifty.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { test, expect, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow, settle } from './helpers/app';
import { chooseOption } from './helpers/select';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, signInLive, tenantEmail, tenantId } from './helpers/live';

test.describe.configure({ mode: 'serial', timeout: 180_000 });

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['.env', '.env.local']) {
    try {
      for (const line of readFileSync(path.join(process.cwd(), file), 'utf8').split(/\r?\n/)) {
        const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
        if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    } catch {
      /* no such file */
    }
  }
  return out;
}

const inr = (n: number) => new Intl.NumberFormat('en-IN-u-nu-latn', { style: 'currency', currency: 'INR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

interface MadeOrder {
  id: string;
  number: string;
  status: string;
  table: number | null;
  payment: 'cash' | 'upi';
  promo: string | null;
  instructions: string;
  name: string;
  mobile: string;
  lines: { name: string; quantity: number }[];
  totals: { subtotal: number; discount: number; tax: number; total: number };
  createdAt: string;
}

const stamp = `Zq${Date.now().toString(36)}`;
const made: MadeOrder[] = [];
let ownerDb: SupabaseClient;
let restaurantId: string;

/** The rows this run made, newest first. */
const mine = () => [...made].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || (a.id < b.id ? 1 : -1));
const where = (pick: (o: MadeOrder) => boolean) => {
  const rows = mine().filter(pick);
  return { rows, numbers: rows.map((o) => o.number), revenue: round2(rows.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.totals.total, 0)) };
};

const ROWS = '[data-testid^="order-row-"], [data-testid^="order-card-"]';
const rowsOf = (page: Page) => page.locator(ROWS);
const numbersOnPage = (page: Page) => rowsOf(page).evaluateAll((els) => els.map((el) => (el.getAttribute('data-testid') ?? '').replace(/^order-(row|card)-/, '')));

async function summaryOf(page: Page) {
  const text = (await page.getByTestId('orders-summary').innerText()).replace(/\s+/g, ' ');
  const m = text.match(/^([\d,]+) orders? · (.+?) revenue/);
  // Between searches the line is empty for a moment: that reads as "not yet", so a poll simply asks again.
  return m ? { orders: Number(m[1].replace(/,/g, '')), revenue: m[2] } : { orders: -1, revenue: '' };
}

async function openOrders(page: Page, query: string) {
  await page.goto(`/admin/orders?${query}`);
  await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
  await settle(page);
}

test.describe('live: order history and activity', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  // One width carries the data path; the layout specs cover the rest on the demo. The laptop shows the table and the side sheet.
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });

  test.beforeAll(async () => {
    test.setTimeout(240_000);
    const env = readEnv();
    const url = env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    restaurantId = tenantId('orders');
    const client = () => createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

    // The guest, anonymous, as the portal is.
    const guest = client();
    const { data: menu, error: menuError } = await guest.rpc('guest_menu', { p_restaurant: restaurantId });
    expect(menuError).toBeNull();
    const dishes = new Map<string, string>();
    for (const category of menu as { items: { id: string; name: { en: string }; isAvailable: boolean }[] }[]) for (const item of category.items) if (item.isAvailable) dishes.set(item.name.en, item.id);

    const cook = client();
    const signedIn = await cook.auth.signInWithPassword({ email: tenantEmail('orders', 'kitchen'), password: livePassword() });
    expect(signedIn.error).toBeNull();
    ownerDb = client();
    expect((await ownerDb.auth.signInWithPassword({ email: tenantEmail('orders', 'owner'), password: livePassword() })).error).toBeNull();

    // Fourteen orders: tables 1 to 3 and the takeaway counter, cash and UPI, two with the SAVE10 code, one with a note.
    const baskets: [string, number][][] = [
      [['Paneer Tikka', 2], ['Butter Naan', 1]],
      [['Dal Makhani', 1]],
      [['Chicken 65', 1], ['Butter Naan', 2]],
      [['Paneer Tikka', 1]],
      [['Dal Makhani', 2], ['Paneer Tikka', 1]],
      [['Butter Naan', 3]],
      [['Chicken 65', 2]],
      [['Paneer Tikka', 3], ['Dal Makhani', 1]],
      [['Butter Naan', 1]],
      [['Dal Makhani', 1], ['Chicken 65', 1]],
      [['Paneer Tikka', 1], ['Butter Naan', 2]],
      [['Chicken 65', 1]],
      [['Dal Makhani', 3]],
      [['Paneer Tikka', 2]],
    ];
    // What each order is made to be by the cook afterwards (in this order of creation).
    const fate = ['completed', 'completed', 'completed', 'completed', 'completed', 'cancelled', 'cancelled', 'ready', 'preparing', 'accepted', 'pending', 'pending', 'pending', 'pending'];
    const tables = [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2];

    for (let i = 0; i < baskets.length; i++) {
      const name = `${stamp} Tester${i}`;
      const mobile = `9${String(Date.now() + i).slice(-9)}`;
      const promo = i === 0 || i === 4 ? 'SAVE10' : null;
      const instructions = i === 2 ? 'Less spicy, no onion' : '';
      const payment = i % 2 === 0 ? 'cash' : 'upi';
      const lines = baskets[i].map(([dish, quantity]) => ({ itemId: dishes.get(dish)!, quantity }));
      expect(lines.every((l) => l.itemId), `dishes ${baskets[i].map(([d]) => d)} exist`).toBe(true);
      const { data, error } = await guest.rpc('place_order', {
        p_restaurant: restaurantId,
        p_table: tables[i],
        p_lines: lines,
        p_instructions: instructions,
        p_promo: promo,
        p_payment: payment,
        p_guest_name: name,
        p_guest_mobile: mobile,
        p_idempotency: randomUUID(),
        // A different device each time, so the per-device limit on orders never gets in the way.
        p_guest_key: `${randomUUID()}${randomUUID()}`.slice(0, 40),
      });
      expect(error).toBeNull();
      const placed = data as { ok: boolean; order: { id: string; number: string; createdAt: string; totals: MadeOrder['totals'] } };
      expect(placed.ok).toBe(true);
      made.push({
        id: placed.order.id,
        number: placed.order.number,
        status: 'pending',
        table: tables[i],
        payment,
        promo,
        instructions,
        name,
        mobile,
        lines: baskets[i].map(([dish, quantity]) => ({ name: dish, quantity })),
        totals: placed.order.totals,
        createdAt: placed.order.createdAt,
      });
    }

    // The cook moves them along, a real signed-in user, through the same table the kitchen screen writes to.
    const ladder = ['accepted', 'preparing', 'ready', 'completed'];
    for (let i = 0; i < made.length; i++) {
      const target = fate[i];
      const steps = target === 'cancelled' ? ['accepted', 'cancelled'] : ladder.slice(0, ladder.indexOf(target) + 1);
      for (const status of target === 'pending' ? [] : steps) {
        const { error } = await cook.from('orders').update({ status }).eq('id', made[i].id).eq('restaurant_id', restaurantId);
        expect(error, `order ${made[i].number} -> ${status}`).toBeNull();
      }
      made[i].status = target;
    }
    // A promo order in the database really got its discount.
    expect(made[0].totals.discount).toBeGreaterThan(0);
    expect(made.length).toBe(14);
  });

  test('the owner sees this run\'s orders, newest first, with a summary over all of them', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, `range=today&q=${stamp}`);
    const all = where(() => true);

    const summary = await summaryOf(page);
    expect(summary.orders).toBe(14);
    expect(summary.revenue).toBe(inr(all.revenue));
    await expect(page.getByTestId('orders-summary')).toContainText('cancelled orders excluded');
    expect(await numbersOnPage(page)).toEqual(all.numbers);
    // The table, with each row's state matching what the cook did.
    await expect(page.getByTestId('orders-table-view')).toBeVisible();
    for (const o of made) await expect(page.getByTestId(`order-row-${o.number}`)).toHaveAttribute('data-status', o.status);
    // A row: number, relative and exact time, table, guest, items, payment, status, total.
    const row = page.getByTestId(`order-row-${made[0].number}`);
    await expect(row).toContainText(`#${made[0].number}`);
    await expect(row).toContainText(/minutes? ago|now/);
    await expect(row).toContainText('Table 1');
    await expect(row).toContainText(made[0].name);
    await expect(row).toContainText(made[0].mobile);
    await expect(row).toContainText('2 × Paneer Tikka');
    await expect(row).toContainText('Cash');
    await expect(row).toContainText(inr(made[0].totals.total));
    await expect(page.getByTestId(`order-row-${made[3].number}`)).toContainText('Parcel');
    await expectNoHorizontalOverflow(page);
  });

  test('filters by status, payment, table and date, and keeps them across a reload', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, `range=today&q=${stamp}`);

    // Status chips, one and then two.
    await page.getByTestId('filter-status-completed').click();
    let expected = where((o) => o.status === 'completed');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);
    expect(await numbersOnPage(page)).toEqual(expected.numbers);
    await page.getByTestId('filter-status-cancelled').click();
    expected = where((o) => o.status === 'completed' || o.status === 'cancelled');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);
    // Cancelled orders are listed and add no revenue.
    expect((await summaryOf(page)).revenue).toBe(inr(expected.revenue));
    expect(expected.revenue).toBeLessThan(round2(expected.rows.reduce((s, o) => s + o.totals.total, 0)));

    // On top: UPI, then a table.
    await chooseOption(page, 'orders-payment', 'upi');
    expected = where((o) => (o.status === 'completed' || o.status === 'cancelled') && o.payment === 'upi');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);
    await chooseOption(page, 'orders-table', '2');
    expected = where((o) => (o.status === 'completed' || o.status === 'cancelled') && o.payment === 'upi' && o.table === 2);
    expect(expected.rows.length).toBeGreaterThan(0);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);
    expect(await numbersOnPage(page)).toEqual(expected.numbers);

    // A reload brings back the same picture.
    await page.reload();
    await expect(page.getByTestId('orders-summary')).toContainText(/\d/, { timeout: 60_000 });
    await expect(page.getByTestId('filter-status-completed')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('filter-status-cancelled')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('orders-payment')).toHaveAttribute('data-value', 'upi');
    await expect(page.getByTestId('orders-table')).toHaveAttribute('data-value', '2');
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);
    await expect.poll(() => numbersOnPage(page)).toEqual(expected.numbers);

    // The takeaway counter is table 0.
    await page.getByTestId('orders-clear').click();
    await page.getByTestId('orders-search').fill(stamp);
    await chooseOption(page, 'orders-range', '30d');
    await chooseOption(page, 'orders-table', '0');
    expected = where((o) => o.table === 0);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(expected.rows.length);

    // Dates: yesterday has none of this run's orders; a custom range over today has all of them.
    await chooseOption(page, 'orders-table', '');
    await chooseOption(page, 'orders-range', 'yesterday');
    await expect(page.getByTestId('orders-empty')).toBeVisible();
    await expect(page.getByTestId('orders-summary')).toContainText(/^0 orders/);
    await chooseOption(page, 'orders-range', 'custom');
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    await page.getByTestId('orders-from').fill(today);
    await page.getByTestId('orders-to').fill(today);
    await expect.poll(async () => (await summaryOf(page)).orders).toBe(14);
  });

  test('search finds orders by number, by guest name, by mobile and by dish', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, 'range=30d');
    const search = page.getByTestId('orders-search');
    const target = made[5];

    for (const text of [`#${target.number}`, target.number]) {
      await search.fill(text);
      await expect.poll(() => numbersOnPage(page), { timeout: 20_000 }).toEqual([target.number]);
    }
    await expect(page.getByTestId('orders-summary')).toContainText(/^1 order ·/);

    await search.fill(`${stamp} tester7`.toLowerCase());
    await expect.poll(() => numbersOnPage(page), { timeout: 20_000 }).toEqual([made[7].number]);

    await search.fill(made[9].mobile);
    await expect.poll(() => numbersOnPage(page), { timeout: 20_000 }).toEqual([made[9].number]);
    await expect(rowsOf(page).first()).toContainText(made[9].name);

    // A dish: every order shown has it, and this run's orders with it are among them (earlier runs' may be too).
    await search.fill('chicken 65');
    const withDish = where((o) => o.lines.some((l) => l.name === 'Chicken 65'));
    await expect.poll(async () => (await summaryOf(page)).orders, { timeout: 20_000 }).toBeGreaterThanOrEqual(withDish.rows.length);
    for (const n of withDish.numbers) await expect(page.getByTestId(`order-row-${n}`)).toBeVisible();
    for (const text of await rowsOf(page).allInnerTexts()) expect(text.toLowerCase()).toContain('chicken 65');

    await search.fill(`${stamp} nobody`);
    await expect(page.getByTestId('orders-empty')).toBeVisible();
  });

  test('pages of five continue from the last order, with no repeats, and the summary stays whole', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, `range=today&q=${stamp}&pageSize=5`);
    const all = where(() => true);
    expect((await summaryOf(page)).orders).toBe(14);
    await expect(rowsOf(page)).toHaveCount(5);
    await expect(page.getByTestId('orders-shown')).toHaveText('Showing 5 of 14');

    await page.getByTestId('orders-load-more').click();
    await expect(rowsOf(page)).toHaveCount(10);
    await page.getByTestId('orders-load-more').click();
    await expect(rowsOf(page)).toHaveCount(14);
    await expect(page.getByTestId('orders-shown')).toHaveText('Showing 14 of 14');
    await expect(page.getByTestId('orders-load-more')).toHaveCount(0);
    const numbers = await numbersOnPage(page);
    expect(new Set(numbers).size).toBe(14);
    expect(numbers).toEqual(all.numbers);
    expect((await summaryOf(page)).revenue).toBe(inr(all.revenue));
  });

  test('one order in full: times, durations, lines, the price breakdown with the promo code, and the arrows', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, `range=today&q=${stamp}&pageSize=5`);

    // An order with a promo code that went all the way to served.
    const promo = made[0];
    await page.getByTestId('orders-load-more').click();
    await page.getByTestId('orders-load-more').click();
    await expect(rowsOf(page)).toHaveCount(14);
    await page.getByTestId(`open-order-${promo.number}`).click();
    await expect(page.getByRole('dialog', { name: `Order #${promo.number}` })).toBeVisible();
    // The dialog's name changes as the arrows move on, so it is found by its role alone from here.
    const dialog = page.getByRole('dialog');
    const detail = dialog.getByTestId('order-detail');
    await expect(detail).toBeVisible();
    await expect(detail.getByTestId('status-chip')).toHaveAttribute('data-status', 'completed');
    await expect(detail.getByTestId('timeline-placed')).toBeVisible();
    await expect(detail.getByTestId('timeline-accepted')).toContainText(/after it was placed/);
    await expect(detail.getByTestId('timeline-closed')).toContainText('Served');
    await expect(detail.getByTestId('timeline-total')).toContainText('Total time:');
    await expect(detail.getByTestId('fact-table')).toHaveText('Table 1');
    await expect(detail.getByTestId('fact-guest-name')).toHaveText(promo.name);
    await expect(detail.getByTestId('fact-guest-mobile')).toHaveText(promo.mobile);
    await expect(detail.getByTestId('fact-payment')).toContainText('Cash');
    await expect(detail.getByTestId('fact-promo')).toHaveText('SAVE10');
    const lines = detail.getByTestId('order-line');
    await expect(lines).toHaveCount(2);
    // (The database does not promise an order among lines saved in one go, so each is found by its name.)
    await expect(lines.filter({ hasText: 'Paneer Tikka' })).toContainText(`2 × ${inr(280)}`);
    await expect(lines.filter({ hasText: 'Butter Naan' })).toContainText(`1 × ${inr(60)}`);
    // The server's own numbers, with the discount named by its code and GST at its rate.
    await expect(detail.getByTestId('detail-subtotal')).toHaveText(inr(promo.totals.subtotal));
    await expect(detail.getByTestId('order-totals')).toContainText('Discount (SAVE10)');
    await expect(detail.getByTestId('detail-discount')).toHaveText(`−${inr(promo.totals.discount)}`);
    await expect(detail.getByTestId('order-totals')).toContainText('GST (5%)');
    await expect(detail.getByTestId('detail-tax')).toHaveText(inr(promo.totals.tax));
    await expect(detail.getByTestId('detail-total')).toHaveText(inr(promo.totals.total));
    expect(round2(promo.totals.subtotal - promo.totals.discount + promo.totals.tax)).toBe(promo.totals.total);
    await expect(dialog.getByTestId('order-open-kitchen')).toHaveCount(0);

    // Arrows: newest first, so "next" is the older order. Step past the end of the loaded ones and on.
    const position = dialog.getByTestId('order-position');
    await expect(position).toHaveText(/Order 14 of 14/);
    await expect(dialog.getByTestId('order-next')).toBeDisabled();
    await dialog.getByTestId('order-previous').click();
    await expect(detail).toHaveAttribute('data-order-number', made[1].number);
    await expect(position).toHaveText(/Order 13 of 14/);

    // A note for the kitchen, and a still-open order that links to the kitchen with no status buttons here.
    await dialog.getByTestId('order-close').click();
    await page.getByTestId(`open-order-${made[2].number}`).click();
    await expect(page.getByTestId('order-instructions')).toHaveText('Less spicy, no onion');
    await page.keyboard.press('Escape');
    const open = made[8];
    await page.getByTestId(`open-order-${open.number}`).click();
    await expect(page.getByTestId('order-detail').getByTestId('status-chip')).toHaveAttribute('data-status', 'preparing');
    await expect(page.getByTestId('timeline-open')).toBeVisible();
    await expect(page.getByTestId('order-open-kitchen')).toHaveAttribute('href', '/kitchen');
    await expect(page.getByRole('dialog').getByRole('button', { name: /accept|prepar|ready|served|cancel order/i })).toHaveCount(0);
    // It sits on the loaded page, so a click on "Next" moves to an older order.
    await page.getByTestId('order-next').click();
    await expect(page.getByTestId('order-detail')).toHaveAttribute('data-order-number', made[7].number);
  });

  test('exports the current filter as a CSV with the agreed columns, paging through it', async ({ page }) => {
    await signInLive(page, 'orders', 'owner');
    await openOrders(page, `range=today&q=${stamp}&pageSize=5`);
    const all = where(() => true);

    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByTestId('orders-export').click()]);
    const bytes = readFileSync((await download.path())!);
    expect(Array.from(bytes.subarray(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(download.suggestedFilename()).toMatch(new RegExp(`^orders-e2e-orders-\\d{4}-\\d{2}-\\d{2}-to-\\d{4}-\\d{2}-\\d{2}\\.csv$`));
    const lines = bytes.toString('utf8').replace(/^﻿/, '').trimEnd().split('\r\n');
    expect(lines[0]).toBe('Order number,Placed at,Table,Status,Payment,Guest name,Guest mobile,Items,Subtotal,Discount,GST,Total,Promo code,Instructions');
    expect(lines.length - 1).toBe(14);
    // Newest first, one row per order, each matching what the database holds.
    expect(lines.slice(1).map((l) => l.split(',')[0])).toEqual(all.numbers);
    const first = lines.slice(1).find((l) => l.startsWith(`${made[0].number},`))!;
    expect(first).toContain(new Date(made[0].createdAt).toISOString());
    expect(first).toContain(',1,completed,cash,');
    expect(first).toContain(made[0].name);
    expect(first).toContain(made[0].mobile);
    // Lines saved together come back in no promised order, so both halves of the cell are checked, not their sequence.
    expect(first).toContain('2 x Paneer Tikka');
    expect(first).toContain('1 x Butter Naan');
    expect(first).toMatch(/(2 x Paneer Tikka; 1 x Butter Naan|1 x Butter Naan; 2 x Paneer Tikka)/);
    expect(first).toContain(`${made[0].totals.discount.toFixed(2)}`);
    expect(first).toContain(',SAVE10,');
    const noted = lines.slice(1).find((l) => l.startsWith(`${made[2].number},`))!;
    expect(noted).toContain('"Less spicy, no onion"');
    expect(lines.slice(1).find((l) => l.startsWith(`${made[3].number},`))).toContain(',Parcel,');
    await expect(page.getByTestId('export-message')).toHaveText('Exported 14 orders');
  });

  test('the activity feed lists real changes, with who and when', async ({ page }) => {
    // The owner edits a dish's price, switches a dish and an offer off and on, and rotates a table's code, as a person would.
    const { data: dish } = await ownerDb.from('menu_items').select('id, price').eq('restaurant_id', restaurantId).eq('name', 'Paneer Tikka').single();
    expect(dish).toBeTruthy();
    const original = Number(dish!.price);
    const raised = original + 20;
    expect((await ownerDb.from('menu_items').update({ price: raised }).eq('id', dish!.id)).error).toBeNull();
    const { data: dal } = await ownerDb.from('menu_items').select('id').eq('restaurant_id', restaurantId).eq('name', 'Dal Makhani').single();
    expect((await ownerDb.from('menu_items').update({ is_available: false }).eq('id', dal!.id)).error).toBeNull();
    expect((await ownerDb.from('menu_items').update({ is_available: true }).eq('id', dal!.id)).error).toBeNull();
    expect((await ownerDb.from('offers').update({ is_active: false }).eq('restaurant_id', restaurantId).eq('code', 'SAVE10')).error).toBeNull();
    expect((await ownerDb.from('offers').update({ is_active: true }).eq('restaurant_id', restaurantId).eq('code', 'SAVE10')).error).toBeNull();
    expect((await ownerDb.rpc('tables_rotate', { p_restaurant: restaurantId, p_number: 3 })).error).toBeNull();
    // And puts the price back (a second change, newer than the first).
    expect((await ownerDb.from('menu_items').update({ price: original }).eq('id', dish!.id)).error).toBeNull();

    await signInLive(page, 'orders', 'owner');
    await page.goto('/admin/activity');
    await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
    const texts = await page.getByTestId('activity-text').allInnerTexts();
    const joined = texts.join('\n');
    // The newest change first: the price put back.
    expect(texts[0]).toBe(`Owner changed the price of Paneer Tikka from ${inr(raised)} to ${inr(original)}`);
    expect(joined).toContain(`Owner changed the price of Paneer Tikka from ${inr(original)} to ${inr(raised)}`);
    expect(joined).toContain('Owner marked Dal Makhani as sold out');
    expect(joined).toContain('Owner made Dal Makhani available again');
    expect(joined).toContain('Owner switched off the offer SAVE10');
    expect(joined).toContain('Owner switched on the offer SAVE10');
    expect(joined).toContain('Table 3 code was rotated');
    // A guest using a promo code bumps a counter on the offer: nobody did that, so it is not in the list. The changes this run made
    // are the newest seven, all by the owner; anything older (the restaurant's own set-up) has no one recorded and may say "Someone".
    expect(joined).not.toMatch(/redeemed/);
    expect(texts.slice(0, 7).join(' | ')).not.toMatch(/Someone|_|undefined|\[object|a record/);
    expect(texts.slice(0, 7).every((t) => t.startsWith('Owner') || t.startsWith('Table 3'))).toBe(true);

    // Who and when.
    const first = page.getByTestId('activity-entry').first();
    await expect(first.getByTestId('activity-actor')).toHaveText(`by ${tenantEmail('orders', 'owner')}`);
    await expect(first).toContainText(/now|minutes? ago/);
    await expect(page.getByTestId('activity-day-title').first()).toHaveText('Today');

    // The areas.
    await page.getByTestId('filter-area-offers').click();
    await expect(page.locator('[data-testid="activity-entry"]:not([data-area="offers"])')).toHaveCount(0);
    await expect(page.getByTestId('activity-text').filter({ hasText: 'SAVE10' }).first()).toBeVisible();
    await page.getByTestId('filter-area-offers').click();
    await page.getByTestId('filter-area-tables').click();
    await expect(page.getByTestId('activity-text').first()).toContainText('Table 3 code was rotated');
    await page.getByTestId('filter-area-tables').click();
    await page.getByTestId('filter-area-menu').click();
    await expect(page.locator('[data-testid="activity-entry"]:not([data-area="menu"])')).toHaveCount(0);

    // The raw record for the curious: the column and its before and after.
    const price = page.getByTestId('activity-entry').filter({ hasText: `from ${inr(raised)} to ${inr(original)}` }).first();
    await price.getByText('Details').click();
    await expect(price.getByRole('row', { name: /price/ })).toContainText(String(raised));
    await expect(price.getByRole('row', { name: /price/ })).toContainText(String(original));
    await expectNoHorizontalOverflow(page);
  });

  test('a manager can open both screens', async ({ page }) => {
    await signInLive(page, 'orders', 'manager');
    await openOrders(page, `range=today&q=${stamp}`);
    expect((await summaryOf(page)).orders).toBe(14);
    await page.goto('/admin/activity');
    await expect(page.getByTestId('activity-entry').first()).toBeVisible({ timeout: 60_000 });
  });

  for (const role of ['kitchen', 'waiter'] as const) {
    test(`a ${role} cannot open the order history or the activity log: they are sent to the kitchen`, async ({ page }) => {
      await signInLive(page, 'orders', role);
      await page.goto('/admin/orders');
      await page.waitForURL('**/kitchen', { timeout: 60_000 });
      await page.goto('/admin/activity');
      await page.waitForURL('**/kitchen', { timeout: 60_000 });
    });
  }

  test('the database itself refuses a cook the order history', async () => {
    const cook = createClient(readEnv().NEXT_PUBLIC_SUPABASE_URL, readEnv().NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    expect((await cook.auth.signInWithPassword({ email: tenantEmail('orders', 'waiter'), password: livePassword() })).error).toBeNull();
    const { data, error } = await cook.rpc('admin_orders', { p_restaurant: restaurantId, p_filters: {} });
    expect(data).toBeNull();
    expect(error?.message).toMatch(/forbidden/);
    const audit = await cook.from('audit_log').select('id').eq('restaurant_id', restaurantId).limit(1);
    expect(audit.data ?? []).toEqual([]);
  });
});
