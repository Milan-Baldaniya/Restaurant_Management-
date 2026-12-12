// The former hero and Table 7 story were removed from the public home page. This short spec
// keeps the boundary explicit: the clips block is now the first content section.
import { test, expect } from '@playwright/test';
import { settle } from './helpers/app';

test.describe('Home content boundary', () => {
  test('starts with the clips block and does not render the removed hero or story', async ({ page }) => {
    await page.goto('/');
    await settle(page);

    const mainSections = page.locator('main > section');
    await expect(mainSections.first()).toHaveAttribute('data-testid', 'faces');
    await expect(page.getByTestId('hero')).toHaveCount(0);
    await expect(page.getByTestId('counter-track')).toHaveCount(0);
    await expect(page.getByText('Roz ki wahi dikkatein', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Table 7 teesri baar waiter ko bula raha hai.', { exact: true })).toHaveCount(0);
  });
});
