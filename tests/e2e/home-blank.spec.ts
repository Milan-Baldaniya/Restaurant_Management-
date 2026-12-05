// The home page "/" is blank until the next design is made (docs/09-website.md). It must still load cleanly, say nothing to search engines,
// and not point at the removed design-system pages.
import { test, expect } from '@playwright/test';
import { settle, watchErrors } from './helpers/app';

test.describe('Home / (blank)', () => {
  test('loads with no errors, shows nothing, and is kept out of search results', async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await settle(page);
    await expect(page).toHaveTitle(/^Restonu/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    expect((await page.locator('body').innerText()).trim(), 'no visible text').toBe('');
    await expect(page.locator('a[href*="design-system"]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
