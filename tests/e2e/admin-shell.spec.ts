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

  test('the language is chosen under the profile button on a phone, and in the top bar from a tablet up', async ({ page }) => {
    const phone = page.viewportSize()!.width < 600;
    const topbar = page.getByTestId('admin-topbar');
    const menu = page.getByTestId('account-menu-list');
    const radios = menu.getByRole('menuitemradio');
    if (phone) {
      // No room in the bar: the switch is not drawn there, it is in the profile menu, below who is signed in and above Sign out.
      await expect(topbar.getByTestId('language-switcher')).toBeHidden();
      // The bottom sheet of More does not carry a second copy of the switch.
      await page.getByRole('navigation', { name: 'Admin sections' }).getByRole('link', { name: 'More' }).click();
      await expect(page.getByTestId('more-sheet')).toBeVisible();
      await expect(page.getByTestId('more-sheet').getByTestId('language-switcher')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('more-sheet')).toBeHidden();
      await page.getByTestId('account-menu').click();
      await expect(menu).toContainText('Language');
      await expect(radios).toHaveCount(3);
      // (`toContainText`: the radio's icon is an aria-hidden glyph name in the text.)
      await expect(radios.nth(0)).toContainText('English');
      await expect(radios.nth(1)).toContainText('हिन्दी');
      await expect(radios.nth(2)).toContainText('ગુજરાતી');
      await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'true');
      await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'false');
      await settle(page); // the menu grows into place: measured while it opens, a row is a few pixels short
      for (const row of await radios.all()) expect((await row.boundingBox())!.height, 'a 44 px target').toBeGreaterThanOrEqual(44);
      const [first, signOut] = [await radios.nth(0).boundingBox(), await menu.getByRole('menuitem', { name: 'Sign out' }).boundingBox()];
      expect(signOut!.y, 'Sign out stays last').toBeGreaterThan(first!.y);

      // Choosing a language changes the screen and the menu remembers it; the menu closes after the choice.
      await radios.nth(1).click();
      await expect(menu).toBeHidden();
      await page.getByTestId('account-menu').click();
      await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
      await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'false');
      await expect(menu.getByRole('menuitem', { name: 'साइन आउट' })).toBeVisible();
      await expect(menu).toContainText('भाषा');
      await expect(seriousViolations(page)).resolves.toEqual([]);
      await page.keyboard.press('Escape');
    } else {
      // The switch is in the bar; the profile menu does not repeat it.
      await expect(topbar.getByTestId('language-switcher')).toBeVisible();
      await page.getByTestId('account-menu').click();
      await expect(radios).toHaveCount(0);
      await expect(menu.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
    }
  });

  test('the frame, with its navigation, has no serious accessibility violations', async ({ page }) => {
    expect(await seriousViolations(page)).toEqual([]);
  });
});
