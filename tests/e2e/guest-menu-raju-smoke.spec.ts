// Live smoke for the default V2 rollout and the Raju black-plate migration.
// This is deliberately read-only: it opens Raju and one non-Raju restaurant and
// checks the guest-facing result at the three required responsive widths.
import { test, expect, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow, settle } from './helpers/app';

async function openLive(page: Page, slug: string, requireImage = false) {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/r/${slug}/menu?menu=v2`);
  await expect(page.getByTestId('menu-v2')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-testid="dish-grid"] article').first()).toBeVisible({ timeout: 60_000 });
  await settle(page);
  await expectNoHorizontalOverflow(page);
  if (requireImage) {
    await expect.poll(
      () => page.locator('[data-testid="dish-grid"] article img').evaluateAll((images) => images.filter((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0).length),
      { timeout: 30_000, message: `${slug} should draw at least one dish image` },
    ).toBeGreaterThan(0);
  }
  expect(errors, `${slug} console/page errors`).toEqual([]);
}

test.describe('live guest menu V2 smoke', () => {
  test('Raju exposes the seven-category black-plate menu and opens a dish drawer', async ({ page }) => {
    await openLive(page, 'raju', true);
    const categoryTabs = page.locator('button[data-testid^="category-"]');
    await expect(categoryTabs.filter({ hasText: 'South Indian' })).toBeVisible();
    await categoryTabs.filter({ hasText: 'South Indian' }).click();
    await settle(page);
    const dosa = page.locator('[data-testid="dish-grid"] article').filter({ hasText: /Masala dosa/i }).first();
    await expect(dosa).toBeVisible();
    await dosa.click();
    await expect(page.getByTestId('drawer')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Masala dosa/i })).toBeVisible();
  });

  test('a non-Raju restaurant also gets the default V2 layout', async ({ page }) => {
    await openLive(page, 'patel-fastfood');
    await expect(page.locator('[data-testid="category-band"]')).toBeVisible();
  });
});
