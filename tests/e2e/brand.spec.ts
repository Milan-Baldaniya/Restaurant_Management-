// The Restonu brand: the favicon, the logo where the company's own screens are, the icon in the narrow places, and the colours the logo gives
// every screen that has no colour of its own (the logo's orange as the primary container, a vivid burnt orange as the primary, warm cream).
// The public parts run anywhere; the back-office parts sign in to the isolated e2e restaurants (node scripts/tenants.mjs e2e-setup i18n platform).
import { test, expect, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow, settle } from './helpers/app';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, signInLive } from './helpers/live';

const ORANGE = '#f7761a'; // the logo's own orange, sampled from the artwork
const BURNT = '#9c4500'; // the primary the content scheme derives from it (white text on it is 6.4:1)

const rootVar = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(), name);

const darkTheme = (page: Page) => page.addInitScript(() => localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));

/** True when an <img> has really been decoded (a missing file leaves it with no width). */
const drawn = (locator: ReturnType<Page['locator']>) => locator.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

test.describe('brand: favicon and name', () => {
  test('the tab shows the Restonu icon, the home-screen icons exist, and the page is called Restonu', async ({ page, request }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Restonu');

    const icons = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"]').evaluateAll((links) =>
      links.map((l) => ({ rel: l.getAttribute('rel'), href: (l as HTMLLinkElement).href, sizes: l.getAttribute('sizes') })),
    );
    expect(icons.some((i) => i.href.endsWith('/favicon.ico')), 'a favicon.ico').toBe(true);
    expect(icons.some((i) => /\/icon\.png/.test(i.href) && i.sizes === '512x512'), 'a 512px png icon').toBe(true);
    expect(icons.some((i) => i.rel === 'apple-touch-icon' && i.sizes === '180x180'), 'an apple touch icon').toBe(true);
    for (const icon of icons) {
      const response = await request.get(icon.href);
      expect(response.status(), icon.href).toBe(200);
      expect(response.headers()['content-type'], icon.href).toMatch(/^image\//);
    }
  });
});

test.describe('brand: colours', () => {
  test('the server sends the brand colour with the page, so the first paint is orange and never purple', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const rule = html.match(/<style id="brand-first-paint">([^<]*)<\/style>/)?.[1] ?? '';
    // It applies only until the script has set data-theme, after which the script's own (identical) values are used.
    expect(rule.startsWith(':root:not([data-theme]){')).toBe(true);
    expect(rule).toContain(`--md-sys-color-primary-container:${ORANGE}`);
    expect(rule).toContain(`--md-sys-color-primary:${BURNT}`);
    expect(rule).toContain('--md-palette-m3-primaryContainer:');
    expect(rule, 'no hint of the old purple').not.toMatch(/6750a4/i);
  });

  test('a screen without a colour of its own wears the logo orange, and the buttons are legible on it', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    expect(await rootVar(page, '--md-sys-color-primary-container')).toBe(ORANGE);
    expect(await rootVar(page, '--md-sys-color-primary')).toBe(BURNT);
    expect(await rootVar(page, '--md-sys-color-on-primary')).toBe('#ffffff');
    // The warm cream surface, not the kit's lilac.
    expect((await rootVar(page, '--md-sys-color-surface')).startsWith('#fff')).toBe(true);
    const button = await page.getByRole('link', { name: 'Open the demo menu' }).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(button).toBe('rgb(156, 69, 0)');
  });

  test('in a dark theme the primary container is still the logo orange, with the primary lightened for text', async ({ page }) => {
    await darkTheme(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await settle(page);
    expect(await rootVar(page, '--md-sys-color-primary-container')).toBe(ORANGE);
    expect(await rootVar(page, '--md-sys-color-primary')).toBe('#ffb68e');
  });

  test('a restaurant that chose its own colour keeps it, and one that chose none wears the brand colour', async ({ page }) => {
    // The Free-plan demo restaurant is the showcase of a restaurant with its own colour (a saffron seed).
    await page.goto('/r/demo-menu?table=5');
    await expect(page.locator('html')).toHaveAttribute('data-ds-ready', /#B4531A$/i, { timeout: 30_000 });
    expect(await rootVar(page, '--md-sys-color-primary-container')).not.toBe(ORANGE);

    // The main demo restaurant has chosen none: it looks like the logo.
    await page.goto('/r/demo/menu?table=5');
    await expect(page.locator('html')).toHaveAttribute('data-ds-ready', /#F7761A$/i, { timeout: 30_000 });
    expect(await rootVar(page, '--md-sys-color-primary-container')).toBe(ORANGE);
  });
});

test.describe('brand: the logo on the public pages', () => {
  test('the full logo is drawn and named on the home page, and it links home', async ({ page }) => {
    await page.goto('/');
    const logo = page.getByTestId('brand-logo').first();
    await expect(logo).toBeVisible();
    expect(await drawn(logo.locator('img.brand-logo-light'))).toBe(true);
    await expect(logo.locator('img.brand-logo-light')).toHaveAttribute('alt', 'Restonu');
    await expect(page.getByRole('link', { name: 'Restonu, home' }).first()).toHaveAttribute('href', '/');
    // The cream twin is there for dark themes and is not painted now.
    await expect(logo.locator('img.brand-logo-dark')).toBeHidden();
  });

  test('in a dark theme the logo changes to the cream wordmark, which is a real image, so the black letters never vanish', async ({ page }) => {
    await darkTheme(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const logo = page.getByTestId('brand-logo').first();
    await expect(logo.locator('img.brand-logo-dark')).toBeVisible();
    await expect(logo.locator('img.brand-logo-light')).toBeHidden();
    expect(await drawn(logo.locator('img.brand-logo-dark'))).toBe(true);
    expect(await logo.locator('img.brand-logo-dark').getAttribute('src')).toContain('restonu-logo-dark.png');
  });

  for (const [name, path] of [
    ['the staff sign-in', '/admin/login'],
    ['the company sign-in', '/platform/login'],
  ] as const) {
    test(`${name} shows the logo and fits a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 740 });
      await page.goto(path);
      // On a phone the desktop-only panel (which holds a larger copy of the logo) is not shown: look at the logo that is.
      const logo = page.locator('[data-testid="brand-logo"]:visible').first();
      await expect(logo).toBeVisible();
      expect(await drawn(logo.locator('img.brand-logo-light'))).toBe(true);
      await settle(page);
      await expectNoHorizontalOverflow(page);
    });
  }
});

test.describe('brand: the logo in the back offices', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });
  test.setTimeout(120_000);

  test("a restaurant's back office shows the company logo, the icon when the sidebar is narrow, and the icon in the top bar on a phone", async ({ page }) => {
    await signInLive(page, 'i18n', 'owner');
    await page.goto('/admin');
    const brand = page.getByTestId('admin-brand');
    await expect(brand).toBeVisible({ timeout: 45_000 });
    await expect(brand.getByTestId('brand-logo')).toBeVisible();
    expect(await drawn(brand.locator('img.brand-logo-light'))).toBe(true);
    // The restaurant's own name is in the top bar, not in the company's logo slot.
    await expect(page.getByTestId('topbar-restaurant')).toContainText('E2E');

    await page.getByTestId('nav-toggle').click();
    await expect(brand.getByTestId('brand-icon')).toBeVisible();
    await expect(brand.getByTestId('brand-logo')).toHaveCount(0);
    expect(await drawn(brand.getByTestId('brand-icon'))).toBe(true);

    // The brand colour reaches the back office of a restaurant that has chosen none.
    expect(await rootVar(page, '--md-sys-color-primary-container')).toBe(ORANGE);

    await page.setViewportSize({ width: 375, height: 740 });
    const bar = page.getByTestId('admin-topbar');
    await expect(bar.getByTestId('brand-icon')).toBeVisible();
    expect(await drawn(bar.getByTestId('brand-icon'))).toBe(true);
    await expectNoHorizontalOverflow(page);
  });

  test('the company portal shows the company logo and wears the brand colour by default', async ({ page }) => {
    await page.goto('/platform/login', { waitUntil: 'networkidle' });
    await page.getByLabel(/^email/i).fill('ops@e2e-platform.test');
    await page.getByLabel('Password', { exact: true }).fill(livePassword());
    await page.getByTestId('platform-sign-in-submit').click();
    await page.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });

    const brand = page.getByTestId('admin-brand');
    await expect(brand.getByTestId('brand-logo')).toBeVisible({ timeout: 45_000 });
    expect(await drawn(brand.locator('img.brand-logo-light'))).toBe(true);
    await expect(page.getByTestId('platform-topbar')).toContainText('Restonu');
    expect(await rootVar(page, '--md-sys-color-primary-container')).toBe(ORANGE);

    await page.setViewportSize({ width: 375, height: 740 });
    await expect(page.getByTestId('platform-topbar').getByTestId('brand-icon')).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
