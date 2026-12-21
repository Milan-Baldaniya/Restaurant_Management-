// The back-office Reviews screen on the demo restaurant: the four numbers, the filter, add / edit / delete, and the rule that a guest's own words are locked.
import { test, expect, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow, settle } from './helpers/app';
import { signInAs } from './helpers/staff';

test.describe.configure({ timeout: 60_000 });

async function openReviews(page: Page) {
  await signInAs(page, 'owner');
  await page.goto('/admin/reviews');
  await expect(page.getByTestId('admin-shell')).toBeVisible();
  await expect(page.getByTestId('reviews-list')).toBeVisible();
  await settle(page);
}

test('the numbers and the list show who rated, where, when, and who went on to Google', async ({ page }) => {
  await openReviews(page);
  for (const id of ['average', 'total', 'opened', 'week']) await expect(page.getByTestId(`stat-${id}`)).toBeVisible();
  await expect(page.getByTestId('stat-total-value')).toHaveText('6');
  await expect(page.getByTestId('stat-opened-value')).toHaveText('2');

  const first = page.getByTestId('review-demo-review-1');
  await expect(first).toContainText('Meera');
  await expect(first).toContainText(/Table 4/);
  await expect(first.getByTestId('review-when')).toBeVisible();
  await expect(first.getByTestId('review-google')).toHaveAttribute('data-state', 'posted');
  await expect(first.getByTestId('review-google')).toContainText('Says posted');
  await expect(page.getByTestId('review-demo-review-3').getByTestId('review-google')).toHaveAttribute('data-state', 'opened');
  await expect(page.getByTestId('review-demo-review-3')).toContainText('not confirmed');
  await expect(page.getByTestId('stat-opened-note')).toContainText('1 say they posted');
  await expect(page.getByTestId('review-demo-review-5')).toContainText('Added by you');
  await expectNoHorizontalOverflow(page);
});

test('the filter narrows the list to low ratings or to those who opened Google', async ({ page }) => {
  await openReviews(page);
  const items = page.getByTestId('reviews-list').locator('> li');
  await expect(items).toHaveCount(6);
  await page.getByRole('button', { name: '1 to 3 stars' }).click();
  await expect(items).toHaveCount(1);
  await page.getByRole('button', { name: 'Went to Google' }).click();
  await expect(items).toHaveCount(2);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(items).toHaveCount(6);
});

test('the owner adds a review of their own, edits it, and deletes it', async ({ page }) => {
  await openReviews(page);
  await page.getByTestId('add-review').click();
  await expect(page.getByTestId('review-dialog')).toBeVisible();

  await page.getByTestId('review-save').click();
  await expect(page.getByTestId('form-alert')).toBeVisible();

  await page.getByTestId('review-rating-4').click();
  await page.getByTestId('review-name').fill('Mrs Desai');
  await page.getByTestId('review-comment').fill('Called to say the thali was great.');
  await page.getByTestId('review-save').click();
  const row = page.getByTestId('reviews-list').locator('li', { hasText: 'Called to say the thali was great.' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Mrs Desai');
  await expect(row).toContainText('Added by you');

  await row.getByRole('button', { name: /^Edit the review/ }).click();
  await page.getByTestId('review-rating-5').click();
  await page.getByTestId('review-save').click();
  await expect(page.getByTestId('reviews-list').locator('li', { hasText: 'Called to say the thali was great.' }).getByRole('img', { name: '5 out of 5 stars' })).toBeVisible();

  await row.getByRole('button', { name: /^Delete the review/ }).click();
  await page.getByTestId('confirm-delete').click();
  await expect(page.getByText('Called to say the thali was great.')).toHaveCount(0);
});

test('a guest\'s review is locked: only the private note changes', async ({ page }) => {
  await openReviews(page);
  await page.getByTestId('edit-review-demo-review-2').click();
  await expect(page.getByTestId('review-locked')).toBeVisible();
  await expect(page.getByTestId('review-rating')).toHaveCount(0);
  await expect(page.getByTestId('review-comment')).toHaveCount(0);
  await page.getByTestId('review-note').fill('Called them back');
  await page.getByTestId('review-save').click();
  const row = page.getByTestId('review-demo-review-2');
  await expect(row).toContainText('Called them back');
  await expect(row).toContainText('Tasty food, a little wait on a busy evening.');
});

test('the owner can delete a guest review', async ({ page }) => {
  await openReviews(page);
  await page.getByTestId('delete-review-demo-review-4').click();
  await page.getByTestId('confirm-delete').click();
  await expect(page.getByTestId('review-demo-review-4')).toHaveCount(0);
  await expect(page.getByTestId('stat-total-value')).toHaveText('5');
});
