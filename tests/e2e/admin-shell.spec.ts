// The staff areas' foundation: who may open them, and the adaptive admin frame (bottom bar, rail, drawer).
import { test, expect } from '@playwright/test';
import { seriousViolations, settle } from './helpers/app';
import { signInAs, signInOnce, signOutViaUi } from './helpers/staff';

test.describe('Staff access', () => {
  test('/admin without a session goes to sign in and remembers where to return', async ({ page }) => {
    await page.goto('/admin/menu');
    await page.waitForURL('**/admin/login?next=%2Fadmin%2Fmenu');
  });

  test('/kitchen without a session goes to sign in', async ({ page }) => {
    await page.goto('/kitchen');
    await page.waitForURL('**/admin/login?next=%2Fkitchen');
  });

  test('the owner signs in at the form and lands in the admin', async ({ page }) => {
    await page.goto('/admin/login');
    await page.getByTestId('sign-in-demo').click();
    await page.getByTestId('sign-in-submit').click();
    await page.waitForURL('**/admin');
    await expect(page.getByTestId('admin-shell')).toBeVisible();
  });

  test('a cook who opens /admin is sent to the kitchen display', async ({ page }) => {
    await signInAs(page, 'kitchen');
    await page.goto('/admin');
    await page.waitForURL('**/kitchen');
  });

  test('a manager can open both', async ({ page }) => {
    await signInAs(page, 'manager');
    await page.goto('/admin');
    await expect(page.getByTestId('admin-shell')).toBeVisible();
    await page.goto('/kitchen');
    await page.waitForURL('**/kitchen');
  });

  test('signing out ends the session', async ({ page }) => {
    await signInOnce(page, 'owner');
    await page.goto('/admin');
    await signOutViaUi(page);
    await page.waitForURL('**/admin/login');
    await page.goto('/admin');
    await page.waitForURL('**/admin/login?next=%2Fadmin');
  });
});

test.describe('Admin frame', () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, 'owner');
    await page.goto('/admin');
    await expect(page.getByTestId('admin-shell')).toBeVisible();
    await settle(page);
  });

  test('navigation adapts to the window and every section is reachable', async ({ page }, testInfo) => {
    const width = page.viewportSize()!.width;
    if (width < 600) {
      // Phone: a bottom bar with four sections and More.
      const bar = page.getByRole('navigation', { name: 'Admin sections' });
      await expect(bar.getByRole('link')).toHaveCount(5);
      await bar.getByRole('link', { name: 'More' }).click();
      const sheet = page.getByTestId('more-sheet');
      await expect(sheet.getByRole('link', { name: 'Staff' })).toBeVisible();
      await sheet.getByRole('link', { name: 'Settings' }).click();
      await page.waitForURL('**/admin/settings');
    } else if (width < 1200) {
      // Tablet: the 80px rail with every section the restaurant has: nine screens (Invoices among them) and the kitchen display.
      const rail = page.getByRole('navigation', { name: 'Admin sections' });
      await expect(rail.getByRole('link')).toHaveCount(10);
      const box = await rail.boundingBox();
      expect(box!.width).toBeLessThanOrEqual(96);
      await rail.getByRole('link', { name: 'Tables' }).click();
      await page.waitForURL('**/admin/tables');
    } else {
      // Laptop and up: a 256px drawer with the sections, the kitchen display and sign out.
      const drawer = page.getByRole('navigation', { name: 'Admin sections' });
      await expect(drawer.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
      const box = await drawer.boundingBox();
      expect(Math.round(box!.width)).toBe(256);
      await drawer.getByRole('link', { name: 'Offers' }).click();
      await page.waitForURL('**/admin/offers');
      await expect(page.getByTestId('admin-shell').getByRole('heading', { level: 1 })).toHaveText('Offers');
    }
    if (process.env.PW_SHOTS) await page.screenshot({ path: `test-results/app-shots/admin-shell-${testInfo.project.name}.png` });
  });

  test('the frame, with its navigation, has no serious accessibility violations', async ({ page }) => {
    expect(await seriousViolations(page)).toEqual([]);
  });
});
