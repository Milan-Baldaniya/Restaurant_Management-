// The guest's first two screens: /r/<slug> (the QR entry) and /r/<slug>/customer (who is ordering). The demo restaurant is
// served from built-in data, so none of this needs the database.
import { test, expect, type Page } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';

const shot = (page: Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

// The demo restaurant lets guests order without details, so the entry goes straight to the menu; the details page is still
// reachable (a restaurant on the live backend sends every guest through it), so these tests open it explicitly.
const openDetails = async (page: Page, query = '?table=5') => {
  await page.goto(`/r/demo${query}`);
  await page.waitForURL('**/r/demo/menu');
  const lang = new URLSearchParams(query).get('lang');
  await page.goto(`/r/demo/customer${lang ? `?lang=${lang}` : ''}`);
  await expect(page.getByTestId('guest-ticket')).toBeVisible();
  await settle(page);
};

test.describe('Entry /r/[slug]', () => {
  test('a table QR link lands on the menu, in that restaurant, at that table', async ({ page }) => {
    await page.goto('/r/demo?table=5');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('restaurant-brand').first()).toContainText('Spice Route Kitchen');
    await expect(page.getByTestId('table-badge').first()).toContainText('Table 5');
    await openDetails(page, '?table=5');
    await expect(page.getByTestId('restaurant-brand')).toContainText('Spice Route Kitchen');
    await expect(page.getByTestId('guest-ticket')).toContainText('Table 5');
    // Guests are not staff: no sign-in and no platform branding.
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Restaurant Management, home' })).toHaveCount(0);
  });

  test('a link without a table is a takeaway order', async ({ page }) => {
    await openDetails(page, '');
    await expect(page.getByTestId('guest-ticket')).toContainText('Parcel');
  });

  test('a table that does not exist is refused, in the restaurant\'s own voice', async ({ page }, testInfo) => {
    await page.goto('/r/demo?table=99');
    await expect(page.getByTestId('not-found-ticket')).toBeVisible();
    await expect(page.getByTestId('restaurant-brand')).toContainText('Spice Route Kitchen');
    await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', '/r/demo/menu');
    await shot(page, 'guest-entry-bad-table', testInfo);
  });

  test('a guest who already left details goes straight to the menu', async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('customer_mobile', '9876543210');
      window.sessionStorage.setItem('customer_name', 'Priya');
    });
    await page.goto('/r/demo?table=5');
    await page.waitForURL('**/r/demo/menu');
  });

  test('opening the details page directly goes through the entry first', async ({ page }) => {
    await page.goto('/r/demo/customer');
    await page.waitForURL('**/r/demo/menu');
  });
});

test.describe('Details /r/[slug]/customer', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await openDetails(page, `?table=5&lang=${lang}`);
      // The URL changes before the form is drawn; wait for the page itself before looking at it.
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await shot(page, `guest-details-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('the slip fills in as the guest types', async ({ page }) => {
    await openDetails(page);
    await page.locator('input[name="name"]').fill('Priya Shah');
    await page.locator('input[name="mobile"]').fill('+91 98765-43210');
    await expect(page.getByTestId('guest-ticket-name')).toHaveText('Priya Shah');
    await expect(page.getByTestId('guest-ticket-mobile')).toHaveText('98765 43210');
  });

  test('empty and invalid input is explained, with focus on the first problem', async ({ page }, testInfo) => {
    await openDetails(page);
    await page.getByTestId('customer-submit').click();
    await expect(page.getByText('Enter your name')).toBeVisible();
    await expect(page.getByText('Enter a 10-digit mobile number')).toBeVisible();
    await expect(page.locator('input[name="name"]')).toBeFocused();
    await shot(page, 'guest-details-errors', testInfo);

    await page.locator('input[name="name"]').fill('Priya');
    await page.locator('input[name="mobile"]').fill('12345');
    await page.getByTestId('customer-submit').click();
    await expect(page.getByText('Enter your name')).toHaveCount(0);
    await expect(page.locator('input[name="mobile"]')).toBeFocused();
  });

  test('valid details are remembered and lead to the menu', async ({ page }) => {
    // A render loop (effects re-triggering themselves) shows up as a React "Maximum update depth" console error.
    const errors = watchErrors(page);
    await openDetails(page);
    await page.locator('input[name="name"]').fill('  Priya Shah ');
    await page.locator('input[name="mobile"]').fill('+91 98765 43210');
    await page.getByTestId('customer-submit').click();
    await page.waitForURL('**/r/demo/menu');

    // The (not yet redesigned) menu, cart and orders pages read these two keys.
    const saved = await page.evaluate(() => ({ name: sessionStorage.getItem('customer_name'), mobile: sessionStorage.getItem('customer_mobile') }));
    expect(saved).toEqual({ name: 'Priya Shah', mobile: '9876543210' });
    expect(errors.filter((e) => /Maximum update depth/.test(e))).toEqual([]);
  });

  test('the mobile field asks for a numeric keypad and shows its icon', async ({ page }) => {
    await openDetails(page);
    const mobile = page.locator('input[name="mobile"]');
    await expect(mobile).toHaveAttribute('inputmode', 'numeric');
    await expect(mobile).toHaveAttribute('type', 'tel');
    // The icon survives passing slotProps (the field merges them with its own).
    await expect(page.locator('.MuiInputAdornment-positionStart').filter({ hasText: 'smartphone' })).toHaveCount(1);
  });

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await openDetails(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });
});
