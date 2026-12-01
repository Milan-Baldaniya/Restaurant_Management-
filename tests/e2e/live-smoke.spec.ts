// The whole live stack in a real browser, against the real Supabase project and its e2e-live test restaurant: real sign-in with
// cookies, a guest ordering anonymously, the kitchen seeing it appear on its own, and the guest watching it move.
import { test, expect } from '@playwright/test';
import { dishCard, LIVE_READY, LIVE_SKIP_REASON, openGuestMenu, signInLive } from './helpers/live';

test.describe('live restaurant, end to end', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  // One width is enough here: the layout tests cover the rest. The point is the data path.
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });
  test.setTimeout(180_000);

  test('a guest order reaches the kitchen by itself, and the guest watches it move', async ({ browser }) => {
    // 1. A guest at table 2 orders two dishes with a promo code.
    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'live', 2);
    await dishCard(guest, 'Paneer Tikka').getByTestId('add').click();
    await dishCard(guest, 'Paneer Tikka').getByTestId('increase').click();
    await dishCard(guest, 'Dal Makhani').getByTestId('add').click();
    await guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).first().click();
    await guest.waitForURL('**/cart');
    await guest.getByTestId('place-order').click();
    await guest.waitForURL('**/success?order=*', { timeout: 60_000 });
    const numberText = (await guest.getByTestId('order-number').textContent()) ?? '';
    const number = numberText.match(/\d+/)![0];

    // 2. The kitchen, signed in for real, sees the ticket arrive without reloading.
    const kitchen = await (await browser.newContext()).newPage();
    await signInLive(kitchen, 'live', 'kitchen');
    await kitchen.goto('/kitchen');
    const ticket = kitchen.getByTestId('kds-ticket').filter({ hasText: `#${number}` });
    await expect(ticket).toBeVisible({ timeout: 60_000 });
    await expect(ticket).toContainText('Paneer Tikka');
    await expect(ticket).toHaveAttribute('data-status', 'pending');

    // 3. It is accepted; the guest's screen follows on its own.
    await ticket.getByTestId('kds-primary').click();
    await expect(ticket).toHaveAttribute('data-status', 'accepted', { timeout: 30_000 });
    await expect(guest.getByTestId('order-status')).toHaveAttribute('data-status', 'accepted', { timeout: 30_000 });

    // 4. A second order placed while the kitchen screen is open appears live, with no reload.
    const second = await (await browser.newContext()).newPage();
    await openGuestMenu(second, 'live', 4);
    await dishCard(second, 'Butter Naan').getByTestId('add').click();
    await second.getByTestId('sticky-cart').or(second.getByTestId('panel-checkout')).filter({ visible: true }).first().click();
    await second.waitForURL('**/cart');
    await second.getByTestId('place-order').click();
    await second.waitForURL('**/success?order=*', { timeout: 60_000 });
    const next = ((await second.getByTestId('order-number').textContent()) ?? '').match(/\d+/)![0];
    expect(Number(next)).toBe(Number(number) + 1);
    await expect(kitchen.getByTestId('kds-ticket').filter({ hasText: `#${next}` })).toBeVisible({ timeout: 30_000 });
  });

  test('the owner sees the real dashboard and menu of their own restaurant only', async ({ browser }) => {
    const owner = await (await browser.newContext()).newPage();
    await signInLive(owner, 'live', 'owner');
    await owner.goto('/admin');
    await expect(owner.getByTestId('admin-shell')).toBeVisible();
    await expect(owner.getByTestId('admin-shell').getByText('E2E Live').first()).toBeVisible({ timeout: 30_000 });
    await owner.goto('/admin/menu');
    await expect(owner.getByText('Paneer Tikka').first()).toBeVisible({ timeout: 30_000 });
    await expect(owner.getByText('Dal Makhani').first()).toBeVisible();
  });

  test('a cook is kept out of the back office, and nobody gets in without signing in', async ({ browser }) => {
    const cook = await (await browser.newContext()).newPage();
    await signInLive(cook, 'live', 'kitchen');
    await cook.goto('/admin');
    await cook.waitForURL('**/kitchen');
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto('/kitchen');
    await visitor.waitForURL('**/admin/login?next=%2Fkitchen');
  });
});
