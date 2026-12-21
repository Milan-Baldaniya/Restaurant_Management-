// A guest rating the restaurant on the menu, and the owner seeing it. Runs on the demo restaurants (shared browser storage), so the guest page and the back office
// are two pages of one context.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow, settle, setTheme, waitForMode } from './helpers/app';
import { signInAs } from './helpers/staff';

test.describe.configure({ timeout: 60_000 });

async function openMenu(page: Page, path = '/r/demo?menu=v2&table=5') {
  await page.goto(path);
  await expect(page.getByTestId('menu-top-bar')).toBeVisible();
  await settle(page);
}

test('the review card is the last thing on the menu, and it is not hidden behind the cart bar', async ({ page }) => {
  await openMenu(page);
  const card = page.getByTestId('review-card');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  // Put a dish in the cart: the bar appears on a phone, and the card still scrolls clear of it.
  await page.getByTestId('dish-paneer-tikka').click();
  await page.getByTestId('option-add').click();
  // At the very bottom of the page, where the reserve under the last card is what keeps it clear of the bar.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await settle(page);
  const cardBox = (await card.boundingBox())!;
  const bar = page.getByTestId('sticky-cart');
  if (await bar.isVisible().catch(() => false)) {
    const barBox = (await bar.boundingBox())!;
    expect(cardBox.y + cardBox.height, 'the card ends above the cart bar').toBeLessThanOrEqual(barBox.y + 1);
  }
});

test('five stars: each is a target of 44px or more, and the group has one tab stop', async ({ page }) => {
  await openMenu(page);
  const stars = page.getByTestId('review-card-stars');
  await stars.scrollIntoViewIfNeeded();
  const buttons = stars.getByRole('radio');
  await expect(buttons).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const box = (await buttons.nth(i).boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expect(await buttons.evaluateAll((els) => els.filter((e) => e.getAttribute('tabindex') === '0').length)).toBe(1);
});

test('rate, send, thank you, then the Google button opens Google and the owner sees both', async ({ page, context }) => {
  await openMenu(page);
  await page.getByTestId('review-card-stars-4').scrollIntoViewIfNeeded();
  await page.getByTestId('review-card-stars-4').click();

  const sheet = page.getByTestId('review-sheet');
  await expect(sheet).toBeVisible();
  await expect(page.getByTestId('review-sheet-stars')).toHaveAttribute('data-value', '4');
  await page.getByTestId('review-comment').fill('Crisp dosa, quick service.');
  await page.getByTestId('review-name').fill('Tester');
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('review-send').click();

  await expect(page.getByTestId('review-thanks')).toBeVisible();
  const google = page.getByTestId('review-google');
  await expect(google).toBeVisible();

  // Google's own page opens in a new tab (the request is stopped: only the address matters here).
  await context.route(/search\.google\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>Google</title>' }));
  const [popup] = await Promise.all([context.waitForEvent('page'), google.click()]);
  expect(popup.url()).toMatch(/^https:\/\/search\.google\.com\/local\/writereview\?placeid=/);
  await popup.close();
  await page.getByTestId('review-done').click();

  // The card now says so, instead of asking again.
  await expect(page.getByTestId('review-card')).toContainText('4');
  await expect(page.getByTestId('review-card-change')).toBeVisible();

  // The owner sees it, with the table, and that Google was opened.
  const admin = await context.newPage();
  await signInAs(admin, 'owner');
  await admin.goto('/admin/reviews');
  await expect(admin.getByTestId('admin-shell')).toBeVisible();
  const row = admin.getByTestId('reviews-list').locator('li', { hasText: 'Crisp dosa, quick service.' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Tester');
  await expect(row).toContainText(/5/);
  await expect(row.getByTestId('review-google')).toBeVisible();
});

test('a second try right after is the same review, not a second one; it can be changed', async ({ page }) => {
  await openMenu(page);
  await page.getByTestId('review-card-stars-5').scrollIntoViewIfNeeded();
  await page.getByTestId('review-card-stars-5').click();
  await page.getByTestId('review-send').click();
  await expect(page.getByTestId('review-thanks')).toBeVisible();
  await page.getByTestId('review-done').click();
  await page.getByTestId('review-card-change').click();
  await page.getByTestId('review-sheet-stars-2').click();
  await page.getByTestId('review-send').click();
  await expect(page.getByTestId('review-thanks')).toBeVisible();
  await page.getByTestId('review-done').click();
  await expect(page.getByTestId('review-card')).toContainText('2');
});

test('sending without a star says so', async ({ page }) => {
  await openMenu(page);
  await page.getByTestId('more-menu').click();
  await page.getByTestId('rate-us').click();
  await expect(page.getByTestId('review-sheet')).toBeVisible();
  await page.getByTestId('review-send').click();
  await expect(page.getByTestId('review-error')).toBeVisible();
});

test('the Rate us row is in the three-dot menu, also on the Free menu', async ({ page }) => {
  await openMenu(page, '/r/demo-menu?menu=v2&table=5');
  await page.getByTestId('more-menu').click();
  await expect(page.getByTestId('rate-us')).toBeVisible();
});

test('no table in the link: no rating is offered', async ({ page }) => {
  await openMenu(page, '/r/demo?menu=v2');
  await expect(page.getByTestId('review-card')).toHaveCount(0);
  await page.getByTestId('more-menu').click();
  await expect(page.getByTestId('rate-us')).toHaveCount(0);
});

for (const appearance of ['light', 'dark'] as const) {
  test(`the review card and its sheet have no serious accessibility problem in the ${appearance} theme`, async ({ page }) => {
    await setTheme(page, { appearance });
    await openMenu(page);
    await waitForMode(page, appearance);
    const serious = async () =>
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations
        .filter((v) => v.impact === 'critical' || v.impact === 'serious')
        .map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));

    await page.getByTestId('review-card').scrollIntoViewIfNeeded();
    expect(await serious(), 'the card').toEqual([]);
    await page.getByTestId('review-card-stars-3').click();
    await expect(page.getByTestId('review-sheet')).toBeVisible();
    await settle(page);
    expect(await serious(), 'the sheet').toEqual([]);
  });
}
