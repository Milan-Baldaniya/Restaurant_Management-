// The loading screen is the Restonu icon exactly in the middle of a turning ring (the Material 3 circular progress). It must be centred to the
// pixel, keep turning for people who ask for reduced motion, and carry an accessible name.
import { test, expect, type Page } from '@playwright/test';
import { settle } from './helpers/app';

// Streaming leaves hidden copies of a suspended page's fallback in the document (the ring is drawn on the server too): only the one on screen counts.
const RING = '[data-m3-circular-progress]:visible';

/** Keeps the entry page on its splash by stalling the restaurant lookup (the guest_entry call) for a non-demo slug. */
async function holdSplash(page: Page) {
  await page.route('**/rest/v1/rpc/guest_entry**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    await route.abort();
  });
  await page.goto('/r/some-restaurant');
  await expect(page.locator(RING).first()).toBeVisible();
}

/** Where the ring is in its turn: the angle its head has reached changes every frame while it is moving. */
const head = (page: Page) => page.locator(RING).first().locator('[data-m3-artwork]').first().getAttribute('data-m3-head');

/** The copy of an element that is on screen (a suspended page's fallback also leaves hidden copies in the document). */
const onScreen = (page: Page, testId: string) => page.locator(`[data-testid="${testId}"]:visible`).first();

const centreOf = (page: Page, testId: string) =>
  onScreen(page, testId).evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });

test.describe('Loading splash', () => {
  test('is the icon inside a turning ring, and the icon is exactly at the centre of the screen', async ({ page }, testInfo) => {
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(RING).first();
    await expect(bar).toHaveAttribute('role', 'progressbar');
    await expect(bar).toHaveAttribute('aria-label', 'Opening the menu…');
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');

    // The icon is drawn (a broken image would have no width) and is not announced: the ring carries the name.
    const icon = page.locator('[data-testid="brand-icon"]:visible').first();
    await expect(icon).toBeVisible();
    expect(await icon.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), 'the icon image loaded').toBe(true);
    await expect(icon).toHaveAttribute('alt', '');

    // Exactly centred: the icon on the ring, and the ring on the window.
    const viewport = page.viewportSize()!;
    const mark = await centreOf(page, 'brand-loader-mark');
    const iconCentre = await centreOf(page, 'brand-icon');
    expect(Math.abs(mark.x - viewport.width / 2), 'ring is centred across').toBeLessThanOrEqual(1);
    expect(Math.abs(mark.y - viewport.height / 2), 'ring is centred down').toBeLessThanOrEqual(1);
    expect(Math.abs(iconCentre.x - mark.x), 'icon is centred on the ring across').toBeLessThanOrEqual(1);
    expect(Math.abs(iconCentre.y - mark.y), 'icon is centred on the ring down').toBeLessThanOrEqual(1);

    // The icon fits inside the ring's inner circle (the ring is drawn on the outside, so the icon never touches it).
    const box = await onScreen(page, 'brand-icon').boundingBox();
    const ring = await onScreen(page, 'brand-loader-mark').boundingBox();
    expect(Math.hypot(box!.width, box!.height) / 2).toBeLessThan(ring!.width / 2);

    // It is really turning: the ring's head is in a different place from frame to frame.
    const heads = new Set<string | null>();
    for (let i = 0; i < 5; i++) {
      heads.add(await head(page));
      if (process.env.PW_SHOTS) await page.screenshot({ path: `test-results/app-shots/splash-${i}-${testInfo.project.name}.png` });
      await page.waitForTimeout(250);
    }
    expect(heads.size, 'distinct ring positions over ~1s').toBeGreaterThanOrEqual(3);
  });

  test('stays centred and readable at phone width, in a dark theme, with the caption below the mark', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.addInitScript(() => localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await holdSplash(page);
    await settle(page);

    const mark = await centreOf(page, 'brand-loader-mark');
    expect(Math.abs(mark.x - 180)).toBeLessThanOrEqual(1);
    expect(Math.abs(mark.y - 320)).toBeLessThanOrEqual(1);
    // The caption does not take part in the centring, it hangs below the ring.
    const caption = await onScreen(page, 'portal-splash').getByText('Opening the menu…').boundingBox();
    const ring = await onScreen(page, 'brand-loader-mark').boundingBox();
    expect(caption!.y).toBeGreaterThanOrEqual(ring!.y + ring!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scrolling').toBe(true);
  });

  test('keeps moving under reduced motion: a loading screen must never look hung', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(RING).first();
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');
    const heads = new Set<string | null>();
    for (let i = 0; i < 5; i++) {
      heads.add(await head(page));
      await page.waitForTimeout(250);
    }
    expect(heads.size, 'distinct ring positions over ~1s').toBeGreaterThanOrEqual(3);
  });

  test('FoodLoader, used while a menu or an order loads, is the same icon in a turning ring', async ({ page }) => {
    // A restaurant on the live backend: the entry lookup answers (a stub, so no real restaurant is needed), then the menu request is held so
    // the loader stays on screen. The browser asks the other origin first (a CORS preflight), so the stub answers that too.
    const restaurant = { id: 'r1', slug: 'live-test', name: 'Live Test', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en'], brandSeed: null, plan: 'pro', features: { ordering: true } };
    const cors = (request: import('@playwright/test').Request) => ({
      'access-control-allow-origin': '*',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': '*',
    });
    await page.route('**/rest/v1/rpc/guest_entry**', (route) =>
      route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers: cors(route.request()) })
        : route.fulfill({ status: 200, contentType: 'application/json', headers: cors(route.request()), body: JSON.stringify({ status: 'ok', restaurant, table: null }) }),
    );
    for (const call of ['guest_menu', 'guest_offers']) {
      await page.route(`**/rest/v1/rpc/${call}**`, async (route) => {
        if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors(route.request()) });
        await new Promise((resolve) => setTimeout(resolve, 8000));
        return route.abort();
      });
    }
    await page.goto('/r/live-test/menu');

    const loader = page.getByTestId('food-loader');
    await expect(loader).toBeVisible();
    await expect(loader.locator(RING)).toHaveAttribute('data-m3-animated', 'true');
    await expect(loader.getByTestId('brand-icon')).toBeVisible();
    // The old plate-and-spoon animation is gone.
    await expect(loader.locator('svg').filter({ has: page.locator('radialGradient') })).toHaveCount(0);
    const heads = new Set<string | null>();
    for (let i = 0; i < 5; i++) {
      heads.add(await loader.locator(`${RING} [data-m3-artwork]`).first().getAttribute('data-m3-head'));
      await page.waitForTimeout(250);
    }
    expect(heads.size, 'distinct ring positions over ~1s').toBeGreaterThanOrEqual(3);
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
