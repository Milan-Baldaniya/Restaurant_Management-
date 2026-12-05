// The public home page "/" (docs/website/design/storyboard-counter-saaf.md): it loads clean, says one thing in its h1, stays out of search results
// until launch, never links into the product (D-02), has a working skip link and Halka switch, and its privacy page opens. The scroll story is
// checked by home-story.spec.ts. Short on purpose (D-25): mobile and laptop only.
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
    await expect(h1).toHaveText('Restaurant ke liye QR menu aur order system');
    await expect(page.getByTestId('cta-callback').first()).toBeVisible();

    // No link into the product (D-02), in the page as served and in the footer.
    const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    const forbidden = hrefs.filter((href) => /(^|\/\/[^/]+)\/(r|kitchen|admin|platform)(\/|$|\?)/.test(href) || href.includes('design-system'));
    expect(forbidden, 'no link into the product').toEqual([]);

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
    expect(scrollWidth, 'no sideways scroll').toBeLessThanOrEqual(clientWidth);
    expect(errors).toEqual([]);
  });

  test('the skip link lands on the closing section and the Halka switch flips the motion tier', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await page.keyboard.press('Tab');
    const skip = page.getByTestId('skip-link');
    await expect(skip).toBeFocused();
    await expect(skip).toHaveText('Story chhodo, seedha baat karo');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#cta$/);
    await expect(page.locator('#cta')).toBeInViewport();

    await page.goto('/');
    await settle(page);
    const html = page.locator('html');
    const halka = page.getByTestId('halka-switch').first();
    await expect(halka).toHaveAttribute('role', 'switch');
    const before = await html.getAttribute('data-motion');
    await halka.click();
    await expect(html).toHaveAttribute('data-motion', before === 'static' ? 'full' : 'static');
    await halka.click();
    await expect(html).toHaveAttribute('data-motion', before ?? 'full');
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
