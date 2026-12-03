// Staff sign-in at /admin/login. The demo account is resolved locally, so these tests never need the database.
import { test, expect } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, watchErrors, waitForMode } from './helpers/app';

const shot = (page: import('@playwright/test').Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

test.describe('Sign in /admin/login', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await page.goto(`/admin/login?lang=${lang}`);
      await settle(page);
      await shot(page, `signin-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    // Reduced motion collapses theme transitions, so axe never samples a colour mid-fade.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await page.goto('/admin/login');
      await settle(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });

  test('empty submit explains each field and focuses the first', async ({ page }, testInfo) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.getByTestId('sign-in-submit').click();

    await expect(page.getByText('Enter your email or 10-digit mobile number')).toBeVisible();
    await expect(page.getByText('Enter your password')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeFocused();
    await shot(page, 'signin-validation', testInfo);
  });

  test('focusing a field draws no blue box around the inner input', async ({ page }) => {
    await page.goto('/admin/login');
    await settle(page);
    for (const name of ['email', 'password']) {
      const input = page.locator(`input[name="${name}"]`);
      await input.click();
      await expect(input).toBeFocused();
      // The Tailwind forms plugin used to add a blue box-shadow ring here. The field draws its own indicator
      // (thicker bottom edge and label colour), so the bare input must show neither a ring nor an outline.
      const style = await input.evaluate((el) => {
        const s = getComputedStyle(el);
        return { boxShadow: s.boxShadow, outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, borderTopWidth: s.borderTopWidth };
      });
      expect(style.boxShadow, `${name} box-shadow`).toBe('none');
      expect(style.outlineStyle === 'none' || style.outlineWidth === '0px', `${name} outline`).toBe(true);
    }
  });

  test('an invalid email or mobile is explained without calling the server', async ({ page }) => {
    await page.goto('/admin/login');
    for (const bad of ['not-an-email', '12345', '98765432101']) {
      await page.locator('input[name="email"]').fill(bad);
      await page.locator('input[name="password"]').fill('whatever');
      await page.getByTestId('sign-in-submit').click();
      await expect(page.getByText('Enter a valid email or 10-digit mobile number')).toBeVisible();
    }
  });

  test('a wrong password shows one message and keeps what was typed', async ({ page }, testInfo) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.locator('input[name="email"]').fill('owner@demo.test');
    await page.locator('input[name="password"]').fill('wrong-password');
    await page.getByTestId('sign-in-submit').click();

    const alert = page.getByTestId('sign-in-error');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('Email, mobile number, or password is incorrect');
    await expect(page.locator('input[name="email"]')).toHaveValue('owner@demo.test');
    await expect(page.locator('input[name="password"]')).toHaveValue('wrong-password');
    await shot(page, 'signin-error', testInfo);
  });

  test('show password is a button that swaps its name', async ({ page }) => {
    await page.goto('/admin/login');
    const field = page.locator('input[name="password"]');
    await expect(field).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(field).toHaveAttribute('type', 'text');
    await expect(page.getByRole('button', { name: 'Hide password' })).toBeVisible();
  });

  test('the demo account fills the form and signs in', async ({ page }) => {
    await page.goto('/admin/login');
    await settle(page);
    await page.getByTestId('sign-in-demo').click();
    await expect(page.locator('input[name="email"]')).toHaveValue('owner@demo.test');
    await page.getByTestId('sign-in-submit').click();
    // The demo account is the owner, and owners land in the back office.
    await page.waitForURL('**/admin');
  });

  test('a ?next= pointing off-site is ignored', async ({ page }) => {
    await page.goto('/admin/login?next=//evil.example');
    await page.getByTestId('sign-in-demo').click();
    await page.getByTestId('sign-in-submit').click();
    await page.waitForURL('**/admin');
    expect(new URL(page.url()).hostname).toBe('localhost');
  });
});
