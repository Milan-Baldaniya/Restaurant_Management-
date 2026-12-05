// Guards the shared foundations every redesigned page builds on: colour channels, theme switching and script-aware
// typography. Page-specific behaviour lives in each page's own spec.
import { test, expect } from '@playwright/test';
import { settle, setTheme, watchErrors } from './helpers/app';

// A product page hosts these checks: "/" is the public website, which has its own root layout and none of the product's tokens or providers.
const HOST = '/admin/login';

const rootVar = (page: import('@playwright/test').Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

test.describe('Foundations', () => {
  test('colour channels exist and Tailwind M3 utilities resolve', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(HOST);
    await settle(page);

    expect(await rootVar(page, '--md-sys-color-surface-rgb')).toMatch(/^\d{1,3} \d{1,3} \d{1,3}$/);
    expect(await rootVar(page, '--md-domain-qr-bg-rgb')).toBe('255 255 255');

    // The channels are only useful if Tailwind turns them into a real colour.
    const bg = await page.evaluate(() => {
      const el = document.createElement('div');
      el.className = 'bg-surface';
      document.body.appendChild(el);
      const v = getComputedStyle(el).backgroundColor;
      el.remove();
      return v;
    });
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    expect(bg).toMatch(/^rgb\(/);
    expect(errors).toEqual([]);
  });

  test('stored appearance switches every colour system together', async ({ page }) => {
    await setTheme(page, { appearance: 'dark' });
    await page.goto(HOST);
    await settle(page);

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).toHaveAttribute('data-mui-color-scheme', 'dark');
    // Dark surface is #1C110B: the brand's own warm dark (it was the kit's #141218 before the default colour became the logo orange).
    expect(await rootVar(page, '--md-sys-color-surface-rgb')).toBe('28 17 11');
    // The app does not drive Tailwind's `dark` class (only the design-system shell does); the colour systems above are what switch.
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  });

  test('high contrast is a real scheme', async ({ page }) => {
    await setTheme(page, { appearance: 'light', highContrast: true });
    await page.goto(HOST);
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light-high-contrast');
  });

  for (const [lang, family] of [
    ['hi', /Noto Sans Devanagari/],
    ['gu', /Noto Sans Gujarati/],
  ] as const) {
    test(`?lang=${lang} applies script-aware typography`, async ({ page }) => {
      await page.goto(`${HOST}?lang=${lang}`);
      await settle(page);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      expect(await rootVar(page, '--md-ref-typeface-plain')).toMatch(family);
      // 12px floor for the smallest label, zero tracking, taller line-height than Latin.
      expect(await rootVar(page, '--md-sys-typescale-label-small-size')).toBe('12px');
      expect(await rootVar(page, '--md-sys-typescale-body-medium-tracking')).toBe('0px');
      expect(await rootVar(page, '--md-sys-typescale-body-medium-line-height')).toBe('23px');
    });
  }

  test('English keeps the Latin scale', async ({ page }) => {
    await page.goto(`${HOST}?lang=en`);
    await settle(page);
    expect(await rootVar(page, '--md-sys-typescale-label-small-size')).toBe('11px');
    expect(await rootVar(page, '--md-sys-typescale-body-medium-line-height')).toBe('20px');
  });
});
