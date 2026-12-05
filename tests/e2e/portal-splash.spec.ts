// The loading screen is the Material 3 Expressive loading indicator (a shape that morphs through seven forms along real paths while it turns,
// on its container disc) with the Restonu icon on it: the disc is the icon's circle, the cloche is drawn on the turning shape and the steam
// rises from the disc. It must be centred to the pixel, take every colour from a theme token, keep moving for people who ask for reduced
// motion, and carry an accessible name.
import { test, expect, type Page } from '@playwright/test';
import { settle } from './helpers/app';

// Streaming leaves hidden copies of a suspended page's fallback in the document: only the loader on screen counts.
const INDICATOR = '[data-m3-loading-indicator]:visible';

/** Keeps the entry page on its splash by stalling the restaurant lookup (the guest_entry call) for a non-demo slug. */
async function holdSplash(page: Page) {
  await page.route('**/rest/v1/rpc/guest_entry**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 8000));
    await route.abort();
  });
  await page.goto('/r/some-restaurant');
  await expect(page.locator(INDICATOR).first()).toBeVisible();
}

/** The outline the morph is drawing right now: it differs from frame to frame while the shape is changing form. */
const outline = (page: Page) => page.locator(INDICATOR).first().locator('path').first().getAttribute('d');

/** The copy of an element that is on screen (a suspended page's fallback also leaves hidden copies in the document). */
const onScreen = (page: Page, testId: string) => page.locator(`[data-testid="${testId}"]:visible`).first();

const boxOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const b = el.getBoundingClientRect();
    return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, width: b.width, height: b.height, top: b.y, bottom: b.y + b.height };
  });

/** A theme token as the browser paints it ("rgb(247, 118, 26)"). */
const token = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span');
    probe.style.color = `var(--md-sys-color-${n})`;
    document.body.appendChild(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, name);

const channels = (rgb: string) => (rgb.match(/\d+/g) ?? []).slice(0, 3).map(Number);
const luminance = (rgb: string) => {
  const [r, g, b] = channels(rgb).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test.describe('Loading splash', () => {
  test('is the Material 3 morphing loader with the icon on it, and the disc is exactly at the centre of the screen', async ({ page }, testInfo) => {
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(INDICATOR).first();
    await expect(bar).toHaveAttribute('role', 'progressbar');
    await expect(bar).toHaveAttribute('aria-label', 'Opening the menu…');
    await expect(bar).toHaveAttribute('data-m3-loading-indicator', 'container');
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');

    // The icon: the cloche on the shape and the steam above the disc, both drawn (a missing file would leave a blank mask) and hidden from
    // assistive technology, since the indicator carries the name.
    for (const id of ['brand-loader-cloche', 'brand-loader-steam']) {
      const layer = onScreen(page, id);
      await expect(layer).toBeVisible();
      await expect(layer).toHaveAttribute('aria-hidden', 'true');
    }
    // The icon layers are inside the page itself (data URIs), so they are there at the first paint and are never fetched.
    const masks = await page.evaluate(() =>
      ['brand-loader-cloche', 'brand-loader-steam'].map((id) => {
        const style = getComputedStyle(document.querySelector(`[data-testid="${id}"]`)!);
        return (style.maskImage || style.webkitMaskImage).startsWith('url("data:image/png;base64,');
      }),
    );
    expect(masks, 'both icon layers are embedded images').toEqual([true, true]);

    // Exactly centred: the disc on the window, the cloche on the disc, the steam on the disc.
    const viewport = page.viewportSize()!;
    const disc = await boxOf(page, '[data-testid="brand-loader-mark"]:visible'); // the fixed-size box (the indicator inside it is turned, which changes its bounding box)
    const cloche = await boxOf(page, '[data-testid="brand-loader-cloche"]:visible');
    const steam = await boxOf(page, '[data-testid="brand-loader-steam"]:visible');
    expect(Math.abs(disc.cx - viewport.width / 2), 'disc is centred across').toBeLessThanOrEqual(1);
    expect(Math.abs(disc.cy - viewport.height / 2), 'disc is centred down').toBeLessThanOrEqual(1);
    expect(Math.abs(cloche.cx - disc.cx), 'cloche is centred on the disc across').toBeLessThanOrEqual(1);
    expect(Math.abs(cloche.cy - disc.cy), 'cloche sits where the artwork has it (a hair above the centre)').toBeLessThanOrEqual(disc.height * 0.08);
    expect(Math.abs(steam.cx - disc.cx), 'steam is centred on the disc across').toBeLessThanOrEqual(1);
    // The cloche is narrower than the narrowest form of the shape (58% of the disc), so it never leaves the shape.
    expect(cloche.width, 'cloche fits every form of the turning shape').toBeLessThan(disc.width * 0.5);
    // The steam rises from the disc: it reaches well above it.
    expect(steam.top, 'steam is above the disc').toBeLessThan(disc.top - disc.height * 0.4);

    // Real path interpolation: the drawn outline differs from frame to frame (a cross-fade or a rotated square would not).
    const outlines = new Set<string | null>();
    for (let i = 0; i < 5; i++) {
      outlines.add(await outline(page));
      if (process.env.PW_SHOTS) await page.screenshot({ path: `test-results/app-shots/splash-${i}-${testInfo.project.name}.png` });
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~2s').toBeGreaterThanOrEqual(4);
  });

  test('every colour is a theme token: the disc and the icon are the primary container, the shape is the dark that reads on it', async ({ page }) => {
    await holdSplash(page);
    await settle(page);

    const disc = await token(page, 'primary-container');
    const shape = await token(page, 'on-primary-container');
    const surface = await token(page, 'surface');
    const painted = await page.evaluate(() => {
      const indicator = document.querySelector('[data-m3-loading-indicator]:not([hidden] *)') as HTMLElement;
      const visible = [...document.querySelectorAll<HTMLElement>('[data-m3-loading-indicator]')].find((el) => el.getBoundingClientRect().width > 0) ?? indicator;
      const layerOf = (id: string) => getComputedStyle([...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)].find((el) => el.getBoundingClientRect().width > 0)!).backgroundColor;
      return {
        disc: getComputedStyle(visible).backgroundColor,
        shape: getComputedStyle(visible.querySelector('path')!).fill,
        cloche: layerOf('brand-loader-cloche'),
        steam: layerOf('brand-loader-steam'),
        page: getComputedStyle(document.body).backgroundColor,
      };
    });
    expect(painted.disc).toBe(disc);
    expect(painted.cloche).toBe(disc);
    expect(painted.steam).toBe(disc);
    expect(painted.shape).toBe(shape);
    expect(painted.page).toBe(surface);
    // With no colour of its own the disc is the logo's own orange.
    expect(channels(disc)).toEqual([247, 118, 26]);
    // The icon is readable on the shape: the disc colour against the shape colour is a pair the colour scheme guarantees at 4.5:1.
    expect(contrast(disc, shape)).toBeGreaterThanOrEqual(4.5);
  });

  test('stays centred and readable at phone width, in a dark theme, with the caption below the disc', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.addInitScript(() => localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await holdSplash(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await settle(page);

    const disc = await boxOf(page, '[data-testid="brand-loader-mark"]:visible'); // the fixed-size box (the indicator inside it is turned, which changes its bounding box)
    expect(Math.abs(disc.cx - 180)).toBeLessThanOrEqual(1);
    expect(Math.abs(disc.cy - 320)).toBeLessThanOrEqual(1);
    // The caption does not take part in the centring, it hangs below the disc.
    const caption = await onScreen(page, 'portal-splash').getByText('Opening the menu…').boundingBox();
    expect(caption!.y).toBeGreaterThanOrEqual(disc.bottom);
    // Dark: the disc is still the logo orange and the page is the dark surface, with the icon readable on the shape.
    const disc2 = await token(page, 'primary-container');
    expect(channels(disc2)).toEqual([247, 118, 26]);
    expect(contrast(disc2, await token(page, 'on-primary-container'))).toBeGreaterThanOrEqual(4.5);
    expect(luminance(await token(page, 'surface'))).toBeLessThan(0.05);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scrolling').toBe(true);
  });

  test('keeps moving under reduced motion: a loading screen must never look hung', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await holdSplash(page);
    await settle(page);

    const bar = page.locator(INDICATOR).first();
    await expect(bar).toHaveAttribute('data-m3-animated', 'true');
    const outlines = new Set<string | null>();
    for (let i = 0; i < 4; i++) {
      outlines.add(await outline(page));
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~1.5s').toBeGreaterThanOrEqual(3);
  });

  test('FoodLoader, used while a menu or an order loads, is the same loader with the icon on it, moving', async ({ page }) => {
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
    await expect(loader.locator('[data-m3-loading-indicator]')).toHaveAttribute('data-m3-animated', 'true');
    await expect(loader.getByTestId('brand-loader-cloche')).toBeVisible();
    await expect(loader.getByTestId('brand-loader-steam')).toBeVisible();
    // The old plate-and-spoon animation is gone.
    await expect(loader.locator('svg').filter({ has: page.locator('radialGradient') })).toHaveCount(0);
    const outlines = new Set<string | null>();
    for (let i = 0; i < 4; i++) {
      outlines.add(await loader.locator('[data-m3-loading-indicator] path').first().getAttribute('d'));
      await page.waitForTimeout(450);
    }
    expect(outlines.size, 'distinct outlines over ~1.5s').toBeGreaterThanOrEqual(3);
  });

  test('is alive at the very first paint: the shape is already turning and the icon is already there before any script has run', async ({ browser }) => {
    // With scripts off, only the server's HTML and the style sheet exist: this is the state a hard refresh paints first, for as long as the
    // page's script takes to load.
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 780 } });
    const page = await context.newPage();
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto('/r/some-restaurant', { waitUntil: 'domcontentloaded' });

    const turner = page.locator('.brand-loader-spin:visible').first();
    await expect(turner).toBeVisible();
    expect(await turner.evaluate((el) => getComputedStyle(el).animationName)).toBe('brand-loader-turn');
    const angleOf = () => turner.evaluate((el) => { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return (Math.atan2(m.b, m.a) * 180) / Math.PI; });
    const first = await angleOf();
    await page.waitForTimeout(400);
    expect(Math.abs((await angleOf()) - first), 'the shape has turned on its own, with no script').toBeGreaterThan(10);
    // The icon is there too: both layers carry their picture in the page, so no image had to be fetched for them.
    for (const id of ['brand-loader-cloche', 'brand-loader-steam']) {
      const mask = await page.locator(`[data-testid="${id}"]:visible`).first().evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage);
      expect(mask.startsWith('url("data:image/png;base64,')).toBe(true);
    }
    expect(requests.filter((url) => /glyph|restonu-icon/.test(url)), 'no image request for the loader').toEqual([]);
    await context.close();
  });

  test('when the script takes over, the turn carries on from where the CSS had got to: nothing is left running twice', async ({ page }) => {
    await holdSplash(page);
    await settle(page);
    // The CSS animation has been handed over (stopped at its angle) and the indicator's own motion is running.
    await expect(page.locator('.brand-loader-spin:visible')).toHaveCount(0);
    await expect(page.locator(INDICATOR).first()).toHaveAttribute('data-m3-animated', 'true');
  });

  test('a CSS spinner is not frozen by the reduced-motion rule either', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/admin/login');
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
