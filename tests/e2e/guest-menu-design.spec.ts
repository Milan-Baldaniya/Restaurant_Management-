// The guest menu: each category is its own rounded card (name on the left, how many dishes on the right), the dishes are flat rows inside it,
// a dish with a photo shows it as a square at the right and opens it large when tapped, and a dish without a photo simply has no photo slot.
// The menu is stubbed (the entry lookup and the three menu calls), so no restaurant's data is needed; the photos are the app's own logo files.
import { test, expect, type Page, type Request } from '@playwright/test';
import { expectNoHorizontalOverflow, seriousViolations, settle } from './helpers/app';

const PHOTO = '/brand/restonu-logo.png';
const text = (en: string) => ({ en });

function dish(id: string, categoryId: string, name: string, over: Record<string, unknown> = {}) {
  return { id, categoryId, name: text(name), description: text(`${name}, made fresh`), price: 120, imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, spiceLevel: 1, prepMinutes: 10, ...over };
}
const MENU = [
  { id: 'c1', name: text('Starters'), sortOrder: 1, items: [dish('d1', 'c1', 'Paneer tikka', { imageUrl: PHOTO, isPopular: true }), dish('d2', 'c1', 'Corn chaat'), dish('d3', 'c1', 'Samosa', { imageUrl: PHOTO, isAvailable: false })] },
  { id: 'c2', name: text('Drinks'), sortOrder: 2, items: [dish('d4', 'c2', 'Masala chai', { imageUrl: PHOTO })] },
];

/** A restaurant whose entry and menu are answered by the test. `ordering` false is a Free-plan page (the menu and nothing else). */
async function stubMenu(page: Page, ordering: boolean) {
  const restaurant = { id: 'r1', slug: 'design-test', name: 'Design Test', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en'], brandSeed: null, plan: ordering ? 'pro' : 'free', features: { ordering } };
  const cors = (request: Request) => ({
    'access-control-allow-origin': '*',
    'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
    'access-control-allow-methods': '*',
  });
  const answer = (name: string, body: unknown) =>
    page.route(`**/rest/v1/rpc/${name}**`, (route) =>
      route.request().method() === 'OPTIONS'
        ? route.fulfill({ status: 204, headers: cors(route.request()) })
        : route.fulfill({ status: 200, contentType: 'application/json', headers: cors(route.request()), body: JSON.stringify(body) }),
    );
  await answer('guest_entry', { status: 'ok', restaurant, table: ordering ? { id: 't1', number: 4, isParcel: false } : null });
  await answer('guest_menu', MENU);
  await answer('guest_offers', []);
}

const open = async (page: Page, ordering: boolean) => {
  await stubMenu(page, ordering);
  await page.goto(ordering ? '/r/design-test/menu?table=4' : '/r/design-test/menu');
  await expect(page.getByTestId('category-section-c1')).toBeVisible({ timeout: 60_000 });
  await settle(page);
};

test.describe('guest menu: categories and dishes', () => {
  test('each category is its own card with its name and its dish count, and the dishes are rows inside it', async ({ page }) => {
    await open(page, false);
    const card = page.getByTestId('category-section-c1');
    await expect(card.getByRole('heading', { level: 2, name: 'Starters' })).toBeVisible();
    await expect(page.getByTestId('category-count-c1')).toHaveText('3 dishes');
    await expect(page.getByTestId('category-count-c2')).toHaveText('1 dish');
    await expect(card.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('category-section-c2').getByTestId('dish-d4')).toBeVisible();
    await expect(card.getByTestId('dish-d4')).toHaveCount(0);

    // A card is set apart from the page: a different fill, a hairline, rounded corners.
    const look = await card.evaluate((el) => {
      const style = getComputedStyle(el);
      return { fill: style.backgroundColor, page: getComputedStyle(document.body).backgroundColor, border: style.borderTopWidth, radius: parseFloat(style.borderTopLeftRadius) };
    });
    expect(look.fill).not.toBe(look.page);
    expect(look.border).toBe('1px');
    expect(look.radius).toBeGreaterThanOrEqual(24);
    // The category bar still finds each card: it scrolls to `cat-<id>`.
    await expect(page.locator('#cat-c1')).toBeVisible();
    await page.getByTestId('category-c2').click();
    await expect(page.getByTestId('category-section-c2')).toBeInViewport();
  });

  test('a dish with a photo shows it as a square at the right; a dish without one has no photo slot and keeps the full width', async ({ page }) => {
    await open(page, false);
    const withPhoto = page.getByTestId('dish-photo-d1');
    await expect(withPhoto).toBeVisible();
    const box = await withPhoto.boundingBox();
    expect(Math.abs(box!.width - box!.height), 'the photo is a square').toBeLessThanOrEqual(1);
    expect(box!.width).toBeGreaterThanOrEqual(104);
    const row = await page.getByTestId('dish-d1').boundingBox();
    expect(box!.x + box!.width, 'the photo is at the right end of the row').toBeGreaterThan(row!.x + row!.width - 40);
    expect(await withPhoto.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), 'the photo is drawn').toBe(true);

    // No photo: nothing stands in for it, and the words use the whole row.
    await expect(page.getByTestId('dish-photo-d2')).toHaveCount(0);
    const plain = await page.getByTestId('dish-d2').evaluate((row) => {
      const title = row.querySelector('h3')!.parentElement!.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      return { textWidth: title.width, rowWidth: r.width };
    });
    expect(plain.textWidth, 'the text fills the row (a photo slot would take about 120px of it)').toBeGreaterThan(plain.rowWidth - 60);
    await expect(page.getByTestId('dish-d2').locator('img')).toHaveCount(0);
  });

  test('tapping a photo opens the dish large, with its price and description; Close and Escape bring the menu back where it was', async ({ page }) => {
    await open(page, false);
    const photo = page.getByTestId('dish-photo-d1');
    await expect(photo).toHaveAccessibleName('View photo of Paneer tikka');
    await photo.click();
    const dialog = page.getByRole('dialog', { name: 'Paneer tikka' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('img', { name: 'Paneer tikka' })).toBeVisible();
    await expect(dialog).toContainText('₹120');
    await expect(dialog).toContainText('Paneer tikka, made fresh');
    await page.getByTestId('photo-close').click();
    await expect(dialog).toHaveCount(0);
    await expect(photo).toBeFocused();
    await photo.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(photo).toBeFocused();
  });

  test('a sold-out dish keeps its photo, in grey, and says so in words', async ({ page }) => {
    await open(page, false);
    const row = page.getByTestId('dish-d3');
    await expect(row).toContainText('Sold out');
    await expect(row.locator('img')).toHaveClass(/grayscale/);
    await expect(page.getByTestId('dish-d1').locator('img')).not.toHaveClass(/grayscale/);
  });

  test('on a phone, in the light and the dark theme, nothing overflows and nothing is serious for accessibility', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, false);
    await expectNoHorizontalOverflow(page);
    expect(await seriousViolations(page), 'light').toEqual([]);
    await page.addInitScript(() => localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await expect(page.getByTestId('category-section-c1')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await settle(page);
    await expectNoHorizontalOverflow(page);
    expect(await seriousViolations(page), 'dark').toEqual([]);
  });

  test('where a guest can order, the same rows carry the Add button and the quantity stepper, and the photo still opens', async ({ page }) => {
    await open(page, true);
    const row = page.getByTestId('dish-d2');
    await expect(row.getByTestId('add')).toBeVisible();
    await row.getByTestId('add').click();
    await expect(row.getByRole('button', { name: /increase|more|add one|\+/i }).first()).toBeVisible();
    await expect(row.getByTestId('add')).toHaveCount(0);
    // Sold out: nothing to add.
    await expect(page.getByTestId('dish-d3').getByTestId('add')).toHaveCount(0);
    // The photo of a dish you can order opens just the same.
    await page.getByTestId('dish-photo-d4').click();
    await expect(page.getByRole('dialog', { name: 'Masala chai' })).toBeVisible();
  });
});
