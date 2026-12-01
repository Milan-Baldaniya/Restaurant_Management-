// Not-found page: shown for any unknown URL (and for /not-found, where the legacy restaurant entry redirects on an
// invalid slug or expired QR code). It must answer with a real 404 status, show the requested link, and hold up in
// every language and viewport.
import { test, expect } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, watchErrors, waitForMode } from './helpers/app';

const MISSING = '/this-page-does-not-exist';

const shot = (page: import('@playwright/test').Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

test.describe('Not found', () => {
  test('answers with a 404 status and names the requested link', async ({ page }) => {
    const response = await page.goto(MISSING);
    expect(response?.status()).toBe(404);
    await settle(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId('not-found-path')).toHaveText(MISSING);
    await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', '/');
  });

  test('shows no sign-in and no platform branding for an unknown link', async ({ page }) => {
    await page.goto(MISSING);
    await settle(page);
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Restaurant Management, home' })).toHaveCount(0);
    await expect(page.getByTestId('restaurant-brand')).toHaveCount(0);
    await expect(page.getByTestId('not-found-home')).toContainText('Go to home');
  });

  test('a dead link under a restaurant shows that restaurant, not the platform', async ({ page }, testInfo) => {
    const response = await page.goto('/r/demo/not-a-real-page');
    expect(response?.status()).toBe(404);
    await settle(page);

    const brand = page.getByTestId('restaurant-brand');
    await expect(brand).toContainText('Spice Route Kitchen');
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Restaurant Management, home' })).toHaveCount(0);
    // The way back is that restaurant's menu.
    await expect(page.getByTestId('not-found-home')).toContainText('Open the menu');
    await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', '/r/demo/menu');
    await expectNoHorizontalOverflow(page);
    expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
    await shot(page, 'not-found-restaurant', testInfo);
  });

  test('/not-found renders the same page', async ({ page }) => {
    await page.goto('/not-found');
    await settle(page);
    await expect(page.getByTestId('not-found-ticket')).toBeVisible();
    await expect(page.getByTestId('not-found-path')).toHaveText('/not-found');
  });

  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await page.goto(`${MISSING}?lang=${lang}`);
      await settle(page);
      await shot(page, `not-found-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByTestId('not-found-ticket')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      // The page itself is a 404 by design; anything else failing is a real error.
      expect(errors.filter((e) => !e.startsWith('http 404: ') || !e.includes(MISSING))).toEqual([]);
    });
  }

  test('a very long link wraps inside the ticket instead of overflowing', async ({ page }, testInfo) => {
    await page.goto(`/${'a'.repeat(240)}`);
    await settle(page);
    await shot(page, 'not-found-long', testInfo);
    await expectNoHorizontalOverflow(page);
  });

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await page.goto(MISSING);
      await settle(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });
});
