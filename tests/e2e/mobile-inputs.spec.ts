import { test, expect } from '@playwright/test';
import { settle } from './helpers/app';
import { signInAs } from './helpers/staff';

test.describe('mobile input reliability', () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, 'owner');
  });

  test('opens the native field, accepts typing, and keeps the active field visible in a dish dialog', async ({ page }) => {
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('add-dish').tap();

    const dialog = page.getByRole('dialog');
    const name = dialog.locator('#dish-name');
    await expect(name).toBeVisible();
    await name.tap();
    await expect(name).toBeFocused();
    await page.keyboard.insertText('Mobile dish');
    await expect(name).toHaveValue('Mobile dish');

    const visibility = await name.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const viewport = window.visualViewport;
      return {
        top: rect.top,
        bottom: rect.bottom,
        viewportTop: viewport?.offsetTop ?? 0,
        viewportBottom: (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight),
      };
    });
    expect(visibility.top).toBeGreaterThanOrEqual(visibility.viewportTop - 1);
    expect(visibility.bottom).toBeLessThanOrEqual(visibility.viewportBottom + 1);
  });

  test('opens the edit-dialog price field when the tap lands on its floating label', async ({ page }) => {
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    await page.locator('[data-testid^="edit-"]').first().tap();

    const dialog = page.getByTestId('dish-editor');
    const price = dialog.locator('#dish-price');
    await expect(price).toBeVisible();
    // This is the upper part of the filled field where MUI renders its floating label.
    await price.tap({ position: { x: 12, y: 10 } });
    await expect(price).toBeFocused();
    await page.keyboard.insertText('7');
    await expect(price).toHaveValue(/7/);
  });

  test('focuses the inline price input from a mobile tap', async ({ page }) => {
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 30_000 });
    await settle(page);

    const priceInput = page.locator('[data-testid^="price-input-"]').first();
    await priceInput.tap();
    await expect(priceInput).toBeVisible();
    await expect(priceInput).toBeFocused();

    await page.keyboard.insertText('7');
    await expect(priceInput).toHaveValue('7');
    await page.keyboard.press('Escape');
    await expect(priceInput).toHaveAttribute('readonly', '');
    await expect(priceInput).toHaveValue('₹260');
  });

  test('uses the copy fallback when clipboard permission is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('clipboard unavailable')) },
      });
      document.execCommand = (command: string) => command === 'copy';
    });
    await page.goto('/admin/settings');
    const copy = page.getByTestId('copy-link');
    await expect(copy).toBeVisible({ timeout: 30_000 });
    await copy.tap();
    await expect(page.getByTestId('venue-toast')).toBeVisible();
  });
});
