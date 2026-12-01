// The "/" hub: layout at every project viewport, all three languages, theme and language controls, and axe.
// Set PW_SHOTS=1 to also save screenshots to test-results/app-shots for review.
import { test, expect } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, watchErrors, waitForMode } from './helpers/app';

const shot = (page: import('@playwright/test').Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

test.describe('Hub /', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await page.goto(`/?lang=${lang}`);
      await settle(page);
      await shot(page, `hub-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByTestId('kitchen-ticket').first()).toBeVisible();

      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    // Reduced motion collapses theme transitions, so axe never samples a colour mid-fade.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await page.goto('/');
      await settle(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });

  test('language choice switches the page and is remembered', async ({ page }) => {
    await page.goto('/?lang=en');
    await settle(page);
    const switcher = page.getByTestId('language-switcher').filter({ visible: true });
    await switcher.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('किचन');

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  });

  test('theme toggle cycles through the schemes', async ({ page }) => {
    await setTheme(page, { appearance: 'light' });
    await page.goto('/');
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('entry points lead where they say', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('hub-primary')).toHaveAttribute('href', '/r/demo/menu?table=5');
    await expect(page.getByTestId('hub-secondary')).toHaveAttribute('href', '/kitchen');
    await expect(page.getByTestId('site-sign-in')).toHaveAttribute('href', '/admin/login');
    await expect(page.getByTestId('entry-back-office')).toHaveAttribute('href', '/admin/login');
  });
});
