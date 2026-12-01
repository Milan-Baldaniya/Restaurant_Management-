// The loading splash must use the real Material 3 Expressive loading indicator (shapes morphing along real paths and
// turning), hold still for people who ask for reduced motion, and carry an accessible name.
import { test, expect, type Page } from '@playwright/test';
import { settle } from './helpers/app';

const INDICATOR = '[data-m3-loading-indicator]';

/** Keeps the entry page on its splash by stalling the restaurant lookup for a non-demo slug. */
async function holdSplash(page: Page) {
  await page.route('**/rest/v1/restaurants**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    await route.abort();
  });
  await page.goto('/r/some-restaurant');
  await expect(page.locator(INDICATOR)).toBeVisible();
}

const outline = (page: Page) => page.locator(`${INDICATOR} path`).first().getAttribute('d');

test.describe('Loading splash', () => {
  test('is the Material 3 Expressive indicator and its outline keeps morphing', async ({ page }, testInfo) => {
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(INDICATOR);
    await expect(bar).toHaveAttribute('role', 'progressbar');
    await expect(bar).toHaveAttribute('aria-label', 'Opening the menu…');
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');

    // Real path interpolation: the drawn outline differs from frame to frame (a cross-fade or a rotated square would not).
    const outlines = new Set<string | null>();
    for (let i = 0; i < 5; i++) {
      outlines.add(await outline(page));
      if (process.env.PW_SHOTS) await bar.screenshot({ path: `test-results/app-shots/splash-${i}-${testInfo.project.name}.png` });
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~2s').toBeGreaterThanOrEqual(4);
  });

  test('keeps moving under reduced motion: a loading screen must never look hung', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(INDICATOR);
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');
    const outlines = new Set<string | null>();
    for (let i = 0; i < 4; i++) {
      outlines.add(await outline(page));
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~1.5s').toBeGreaterThanOrEqual(3);
  });

  test('FoodLoader, used while a menu or an order loads, is the same Material 3 indicator, moving', async ({ page }) => {
    // A restaurant on the live backend: remember an entry for it, then hold the menu request so the loader stays on screen.
    await page.addInitScript(() => {
      const restaurant = { id: 'r1', slug: 'live-test', name: 'Live Test', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en'], brandSeed: null };
      sessionStorage.setItem('rm:v1:entry:live-test', JSON.stringify({ restaurant, table: null }));
      sessionStorage.setItem('customer_mobile', '9876543210');
      sessionStorage.setItem('customer_name', 'Priya');
    });
    await page.route('**/rest/v1/categories**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 8000));
      await route.abort();
    });
    await page.goto('/r/live-test/menu');

    const loader = page.getByTestId('food-loader');
    await expect(loader).toBeVisible();
    await expect(loader.locator(INDICATOR)).toHaveAttribute('data-m3-animated', 'true');
    // The old plate-and-spoon animation is gone.
    await expect(loader.locator('svg').filter({ has: page.locator('radialGradient') })).toHaveCount(0);
    const outlines = new Set<string | null>();
    for (let i = 0; i < 4; i++) {
      outlines.add(await outline(page));
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~1.5s').toBeGreaterThanOrEqual(3);
  });

  test('a CSS spinner is not frozen by the reduced-motion rule either', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await settle(page);
    // Everything else is clamped to 1ms; a progressbar and its descendants are exempt.
    const durations = await page.evaluate(() => {
      const host = document.createElement('div');
      host.innerHTML = '<div id="plain" style="animation:spin 1s infinite"></div><div role="progressbar" id="bar"><span id="inner" style="animation:spin 1s infinite;display:block"></span></div>';
      document.body.appendChild(host);
      const read = (id: string) => getComputedStyle(document.getElementById(id)!).animationDuration;
      const out = { plain: read('plain'), inner: read('inner') };
      host.remove();
      return out;
    });
    expect(durations.plain).toBe('0.001s');
    expect(durations.inner).toBe('1s');
  });
});
