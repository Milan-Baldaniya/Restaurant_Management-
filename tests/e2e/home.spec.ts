// The public home page "/": it loads clean, says one thing in its h1, stays out of search results until launch,
// never links into the product (D-02), has a working skip link and its privacy page opens. Short on purpose (D-25).
import { test, expect } from '@playwright/test';
import { settle, watchErrors } from './helpers/app';

test.describe('Home /', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'tablet', 'mobile and laptop only (D-25)');
  });

  test('loads clean with one h1, is noindex, links nowhere into the product, and has no sideways scroll', async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await settle(page);
    await expect(page).toHaveTitle(/^Restonu/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText('Restaurant ke liye QR menu, order aur POS system');
    const seasonal = (await page.locator('html').getAttribute('data-site-theme')) === 'christmas';
    await expect(page.getByTestId('site-bar')).toHaveCSS('background-color', seasonal ? 'rgb(11, 17, 19)' : 'rgb(250, 245, 236)');
    await expect(page.locator('[data-brand-logo]').first()).toHaveAttribute('src', seasonal ? /restonu-logo-christmas-dark\.png/ : /restonu-logo\.png/);
    await expect(page.getByTestId('closing-cta-callback')).toBeVisible();

    // No link into the product (D-02), in the page as served and in the footer.
    const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    const forbidden = hrefs.filter((href) => /(^|\/\/[^/]+)\/(r|kitchen|admin|platform)(\/|$|\?)/.test(href) || href.includes('design-system'));
    expect(forbidden, 'no link into the product').toEqual([]);

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
    expect(scrollWidth, 'no sideways scroll').toBeLessThanOrEqual(clientWidth);
    expect(errors).toEqual([]);
  });

  test('the skip link lands on the closing section and a reduce-motion setting gives the static tier', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await page.keyboard.press('Tab');
    const skip = page.getByTestId('skip-link');
    await expect(skip).toBeFocused();
    await expect(skip).toHaveText('Seedha baat par aaiye');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#cta$/);
    await expect(page.locator('#cta')).toBeInViewport();

    // There is no visible motion switch any more (the owner removed it): the static tier now follows the phone's own "reduce motion" setting.
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-motion', 'full');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await settle(page);
    await expect(html).toHaveAttribute('data-motion', 'static');
  });

    test('mobile gets the QR counter hero and a usable menu sheet', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile-only art direction');
    await page.goto('/');
    await settle(page);

    await expect(page.getByTestId('reference-hero-mobile')).toBeVisible();
    await expect(page.getByTestId('reference-hero-desktop')).toBeHidden();
    await expect(page.getByTestId('reference-hero-mobile')).toContainText('Ek scan.');
    await expect(page.getByTestId('reference-hero-mobile')).toContainText('Poora counter.');
    await expect(page.getByTestId('reference-hero-cta-mobile')).toBeVisible();
    await expect(page.getByTestId('nav-menu-button')).toBeVisible();
    await page.getByTestId('nav-menu-button').click();
    await expect(page.getByTestId('nav-sheet')).toBeVisible();
    await expect(page.getByTestId('nav-links')).toContainText('Screens dekhiye');
    await page.getByRole('link', { name: 'Screens dekhiye' }).click();
    await expect(page).toHaveURL(/#screens$/);

    const box = await page.getByTestId('reference-hero-mobile').boundingBox();
    expect(box?.height ?? 0, 'mobile hero keeps a generous vertical composition').toBeGreaterThan(1200);
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForTimeout(120);
  });

  test('the privacy page opens from the footer and links back home', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await page.getByTestId('site-footer').getByRole('link', { name: 'Privacy' }).click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
  });
});
