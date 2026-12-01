// The guest ordering journey on the demo restaurant: menu, cart, success and orders. The demo is served from built-in data, and its
// orders move through their stages on a timer, so none of this needs a database or a kitchen.
import { test, expect, type Page } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';

const shot = (page: Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

const dish = (page: Page, id: string) => page.getByTestId(`dish-${id}`);
const searchBox = (page: Page) => page.locator('[role="search"] input');

async function openMenu(page: Page, query = '?table=5') {
  await page.goto(`/r/demo${query}`);
  await page.waitForURL('**/r/demo/menu');
  await expect(dish(page, 'paneer-tikka')).toBeVisible();
  await settle(page);
}

/** Adds one of a dish (or several) from its card. */
async function addDish(page: Page, id: string, times = 1) {
  await dish(page, id).getByTestId('add').click();
  for (let i = 1; i < times; i++) await dish(page, id).getByTestId('increase').click();
}

async function openCart(page: Page) {
  const bar = page.getByTestId('sticky-cart');
  if (await bar.isVisible()) await bar.click();
  else await page.getByTestId('panel-checkout').click();
  await page.waitForURL('**/r/demo/cart');
  await expect(page.getByTestId('cart-lines')).toBeVisible();
  await settle(page);
}

async function placeOrder(page: Page) {
  await page.getByTestId('place-order').click();
  await page.waitForURL('**/r/demo/success?order=*');
  await expect(page.getByTestId('order-slip')).toBeVisible();
}

test.describe('Menu', () => {
  test('is the restaurant\'s own, at the right table, with real dishes', async ({ page }, testInfo) => {
    await openMenu(page);
    await expect(page.getByTestId('restaurant-brand').first()).toContainText('Spice Route Kitchen');
    await expect(page.getByTestId('table-badge').first()).toContainText('Table 5');
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
    await expect(page.getByTestId('category-nav')).toBeVisible();
    // FSSAI marker plus a word, never colour alone.
    await expect(dish(page, 'paneer-tikka').locator('[data-dietary="veg"]')).toBeVisible();
    await expect(dish(page, 'paneer-tikka')).toContainText('Veg');
    await expect(dish(page, 'chicken-tikka').locator('[data-dietary="non_veg"]')).toBeVisible();
    await expect(dish(page, 'egg-bhurji').locator('[data-dietary="egg"]')).toBeVisible();
    // A sold-out dish cannot be added.
    await expect(dish(page, 'fish-tikka')).toContainText('Sold out');
    await expect(dish(page, 'fish-tikka').getByRole('button')).toHaveCount(0);
    await expect(page.getByTestId('offers')).toContainText('WELCOME10');
    await shot(page, 'menu', testInfo);
  });

  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenu(page, `?table=5&lang=${lang}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await addDish(page, 'dal-makhani');
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('adding a dish shows a stepper and the cart summary', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'paneer-tikka', 2);
    await expect(dish(page, 'paneer-tikka').getByTestId('quantity')).toHaveText('2');
    const bar = page.getByTestId('sticky-cart');
    if (await bar.isVisible()) await expect(bar).toContainText('2 items');
    else await expect(page.getByTestId('order-panel')).toContainText('₹520');
    // Back to zero removes the dish and the bar.
    await dish(page, 'paneer-tikka').getByTestId('decrease').click();
    await dish(page, 'paneer-tikka').getByTestId('decrease').click();
    await expect(dish(page, 'paneer-tikka').getByTestId('add')).toBeVisible();
  });

  test('search and diet filters narrow the menu, and clearing restores it', async ({ page }) => {
    await openMenu(page);
    await searchBox(page).fill('paneer');
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(dish(page, 'paneer-butter-masala')).toBeVisible();
    await expect(dish(page, 'dal-makhani')).toHaveCount(0);

    await searchBox(page).fill('');
    await page.getByTestId('diet-egg').click();
    await expect(dish(page, 'egg-bhurji')).toBeVisible();
    await expect(dish(page, 'paneer-tikka')).toHaveCount(0);

    await page.getByTestId('diet-egg').click();
    await searchBox(page).fill('zzzz');
    await expect(page.getByTestId('no-results')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
  });

  test('the category bar marks the section in view and jumps to a section', async ({ page }) => {
    await openMenu(page);
    await expect(page.getByTestId('category-cat-starters')).toHaveAttribute('aria-current', 'true');
    await page.getByTestId('category-cat-desserts').click();
    await expect(page.getByTestId('category-cat-desserts')).toHaveAttribute('aria-current', 'true');
    await expect(dish(page, 'gulab-jamun')).toBeInViewport();
  });

  test('call waiter starts a 45 second wait that survives a refresh', async ({ page }) => {
    await openMenu(page);
    const call = page.getByTestId('call-waiter').filter({ visible: true });
    await call.click();
    await expect(page.getByTestId('waiter-countdown').filter({ visible: true })).toBeVisible();
    await expect(call).toBeDisabled();
    await expect(page.getByTestId('waiter-countdown').filter({ visible: true })).toHaveText(/0:(4[0-5])/);

    await page.reload();
    await expect(page.getByTestId('waiter-countdown').filter({ visible: true })).toBeVisible();
  });

  test('a takeaway link has no table and no waiter call', async ({ page }) => {
    await openMenu(page, '?table=parcel');
    await expect(page.getByTestId('table-badge').first()).toContainText('Parcel');
    await expect(page.getByTestId('call-waiter')).toHaveCount(0);
  });

  test('opening the menu directly goes through the entry and lands back on it', async ({ page }) => {
    await page.goto('/r/demo/menu');
    await page.waitForURL('**/r/demo/menu');
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
  });
});

test.describe('Cart, order and status', () => {
  test('an empty cart says so and leads back to the menu', async ({ page }) => {
    await openMenu(page);
    await page.goto('/r/demo/cart');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
  });

  test('shows subtotal, discount, 5% GST and total, and applies a promo', async ({ page }, testInfo) => {
    await openMenu(page);
    await addDish(page, 'paneer-tikka'); // 260
    await addDish(page, 'butter-chicken'); // 360
    await openCart(page);

    const subtotal = page.getByTestId('subtotal');
    await expect(subtotal).toHaveText('₹620');
    await expect(page.getByTestId('discount')).toHaveCount(0);
    await expect(page.getByTestId('tax')).toHaveText('₹31');
    await expect(page.getByTestId('total')).toHaveText('₹651');

    await page.getByRole('textbox', { name: 'Promo code' }).fill('nope');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText("That code isn't valid")).toBeVisible();

    await page.getByRole('textbox', { name: 'Promo code' }).fill('welcome10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-applied')).toContainText('WELCOME10 applied');
    await expect(page.getByTestId('discount')).toHaveText('−₹62');
    // GST applies after the discount: (620 - 62) x 5% = 27.90.
    await expect(page.getByTestId('tax')).toHaveText('₹27.90');
    await expect(page.getByTestId('total')).toHaveText('₹585.90');
    await shot(page, 'cart', testInfo);

    await page.getByRole('button', { name: 'Remove code' }).click();
    await expect(page.getByTestId('total')).toHaveText('₹651');
  });

  test('placing an order shows it, moves it through its stages, and prints a receipt', async ({ page }, testInfo) => {
    await openMenu(page);
    await addDish(page, 'dal-makhani', 2); // 480
    await addDish(page, 'butter-naan', 2); // 120
    await openCart(page);
    await page.getByRole('textbox', { name: 'Notes for the kitchen' }).fill('Less spicy please');
    await page.getByRole('button', { name: 'UPI' }).click();
    await placeOrder(page);

    // The slip is the kitchen's own: table, number, lines, the note, totals.
    const slip = page.getByTestId('order-slip');
    await expect(slip).toContainText('Table 5');
    await expect(slip).toContainText('Dal makhani');
    await expect(slip).toContainText('Less spicy please');
    await expect(slip.getByTestId('total')).toHaveText('₹630');
    await expect(page.getByTestId('order-number')).toContainText('#1042');

    // Six states exist; the demo walks through the first four on a timer, with no polling code in the page.
    const status = page.getByTestId('order-status');
    await expect(status).toHaveAttribute('data-status', 'pending');
    await expect(status).toHaveAttribute('data-status', 'accepted', { timeout: 15_000 });
    await expect(status.locator('[aria-current="step"]')).toContainText('Accepted');
    await expect(status).toHaveAttribute('data-status', 'preparing', { timeout: 20_000 });
    await shot(page, 'success', testInfo);

    // View receipt works, and Print prints (stubbed so the test does not open a print dialog).
    await page.evaluate(() => { (window as any).__printed = 0; window.print = () => { (window as any).__printed++; }; });
    await page.getByTestId('view-receipt').click();
    const receipt = page.getByTestId('receipt');
    await expect(receipt).toBeVisible();
    await expect(receipt).toContainText('Spice Route Kitchen');
    await expect(receipt).toContainText('#1042');
    await expect(receipt.getByTestId('total')).toHaveText('₹630');
    await expect(receipt).toContainText('UPI');
    await page.getByTestId('receipt-print').click();
    expect(await page.evaluate(() => (window as any).__printed)).toBe(1);
    await shot(page, 'receipt', testInfo);
    await page.keyboard.press('Escape');
    await expect(receipt).toHaveCount(0);
  });

  test('the order appears under My orders and opens again', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'sweet-lassi');
    await openCart(page);
    await placeOrder(page);

    await page.getByTestId('my-orders').click();
    await page.waitForURL('**/r/demo/orders');
    const list = page.getByTestId('orders-list');
    await expect(list).toContainText('Sweet lassi');
    await expect(list).toContainText('#1042');
    await page.getByTestId('orders-tabs').getByRole('tab', { name: 'Previous' }).click();
    await expect(page.getByTestId('orders-empty')).toBeVisible();
    await page.getByTestId('orders-tabs').getByRole('tab', { name: /Active/ }).click();
    await list.getByRole('link').first().click();
    await page.waitForURL('**/r/demo/success?order=*');
    await expect(page.getByTestId('order-slip')).toContainText('Sweet lassi');
  });

  test('a double tap on Place order creates one order', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'butter-naan');
    await openCart(page);
    await page.getByTestId('place-order').dblclick();
    await page.waitForURL('**/r/demo/success?order=*');
    await page.goto('/r/demo/orders');
    await expect(page.getByTestId('orders-list').getByRole('link')).toHaveCount(1);
  });

  test('an order from another device is explained, not a blank page', async ({ page }) => {
    await openMenu(page);
    await page.goto('/r/demo/success?order=does-not-exist');
    await expect(page.getByTestId('order-missing')).toBeVisible();
  });
});

test.describe('Pages hold up in every language and theme', () => {
  for (const lang of LANGUAGES) {
    test(`cart, success and orders in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenu(page, `?table=5&lang=${lang}`);
      await addDish(page, 'paneer-tikka');
      await openCart(page);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `cart ${lang}`).toEqual([]);

      await placeOrder(page);
      await settle(page);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `success ${lang}`).toEqual([]);

      await page.goto(`/r/demo/orders`);
      await expect(page.getByTestId('orders-list')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `orders ${lang}`).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('no serious accessibility violations on menu, cart, success and orders (light and dark)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await openMenu(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), `menu ${appearance}`).toEqual([]);

      await addDish(page, 'paneer-tikka');
      await openCart(page);
      expect(await seriousViolations(page), `cart ${appearance}`).toEqual([]);

      await placeOrder(page);
      await settle(page);
      expect(await seriousViolations(page), `success ${appearance}`).toEqual([]);

      await page.goto('/r/demo/orders');
      await expect(page.getByTestId('orders-list')).toBeVisible();
      expect(await seriousViolations(page), `orders ${appearance}`).toEqual([]);
    }
  });
});
