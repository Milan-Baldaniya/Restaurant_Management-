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

  test('each live offer is a chip that says what it does, from its fields; an offer that applies by itself shows no code', async ({ page }) => {
    await openMenu(page);
    // The code the guest types: 10% off, from 300, at most 100.
    const typed = page.getByTestId('offer-chip-WELCOME10');
    await expect(typed.getByTestId('offer-headline')).toHaveText('10% off on ₹300 or more');
    await expect(typed.getByTestId('offer-details')).toHaveText('Up to ₹100 off');
    await expect(typed.getByTestId('offer-typed-code')).toHaveText('Code WELCOME10');
    // The demo's own automatic offer: buy 1 get 1 free on one dish. Nothing to type, so nothing to show.
    const automatic = page.getByTestId('offer-chip-KEBAB1GET1');
    await expect(automatic.getByTestId('offer-headline')).toHaveText('Buy 1 Get 1 free');
    await expect(automatic.getByTestId('offer-details')).toHaveText('On Hara bhara kebab');
    await expect(automatic.getByTestId('offer-typed-code')).toHaveCount(0);
    await expect(page.getByTestId('offers')).not.toContainText('KEBAB1GET1');
    // The owner's title is kept for screen readers.
    await expect(automatic.locator('.sr-only')).toHaveText('Offer: Buy 1 get 1 free on Hara bhara kebab');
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
    // The guest typed it, so the discount line names the code (an offer that applies by itself names its title instead: see "Offers that apply by themselves").
    await expect(page.getByTestId('offer-code')).toContainText('Code WELCOME10');
    await expect(page.getByTestId('offer-applied')).toHaveCount(0);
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

// A dish with options (sizes, extras, "choose one" groups) never goes straight into the order: Add opens a sheet where the guest chooses. The demo menu
// has three such dishes (src/lib/services/mock/demo-data.ts): `veg-biryani` (required Size: Half 250 / Full 430), `garlic-naan` (optional Extras:
// butter +10, cheese +30, up to 2) and `paneer-butter-masala` (a plate with two required "choose one" groups, bread and rice; steamed rice is the default and
// Veg pulao is sold out).
const sheet = (page: Page) => page.getByTestId('option-sheet');
const choice = (page: Page, id: string) => page.getByTestId(`option-choice-${id}`);
const picked = (page: Page, id: string) => choice(page, id).locator('input');
const sheetAdd = (page: Page) => page.getByTestId('option-add');

/** Adds a dish with options: opens its sheet with `trigger`, taps the choices, taps Add, and waits for the sheet to go. */
async function addWithOptions(page: Page, id: string, choiceIds: string[], trigger: 'add' | 'increase' = 'add') {
  await dish(page, id).getByTestId(trigger).click();
  await expect(sheet(page)).toBeVisible();
  for (const choiceId of choiceIds) await choice(page, choiceId).click();
  await sheetAdd(page).click();
  await expect(sheet(page)).toBeHidden();
}

test.describe('Dishes with options', () => {
  test('tags and "from" prices show on the menu, and a dish that takes choices says so', async ({ page }) => {
    await openMenu(page);
    // "Popular" first, then the dish's own tags (two at most).
    await expect(dish(page, 'dal-makhani').getByTestId('badge-popular')).toBeVisible();
    await expect(dish(page, 'dal-makhani').getByTestId('badge-best_seller')).toHaveText('Best seller');
    await expect(dish(page, 'garlic-naan').getByTestId('badge-new')).toHaveText('New');
    await expect(dish(page, 'paneer-butter-masala').getByTestId('badge-thali')).toHaveText('Thali');
    await expect(dish(page, 'butter-naan').locator('[data-testid^="badge-"]')).toHaveCount(0);
    // A required size decides the price, so the menu says "from"; extras alone do not.
    await expect(dish(page, 'veg-biryani').getByTestId('dish-price')).toHaveText('from ₹250');
    await expect(dish(page, 'garlic-naan').getByTestId('dish-price')).toHaveText('₹70');
    await expect(dish(page, 'veg-biryani').getByTestId('customisable')).toContainText('Customisable');
    await expect(dish(page, 'garlic-naan').getByTestId('customisable')).toBeVisible();
    await expect(dish(page, 'butter-naan').getByTestId('customisable')).toHaveCount(0);
  });

  test('Add opens the sheet instead of adding; a required group blocks Add until it is chosen; the total follows the choices', async ({ page }) => {
    await openMenu(page);
    const biryani = dish(page, 'veg-biryani');
    await biryani.getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page)).toContainText('Customise Veg biryani');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Required');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Choose 1');
    await expect(page.getByTestId('option-price-fullbiry')).toHaveText('+₹180');

    // Nothing is chosen, so Add is off and says what is missing. Nothing has gone into the order either.
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-missing')).toContainText('Size');
    await expect(picked(page, 'halfbiry')).not.toBeChecked();

    await choice(page, 'fullbiry').click();
    await expect(picked(page, 'fullbiry')).toBeChecked();
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toContainText('₹430');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await choice(page, 'halfbiry').click();
    await expect(picked(page, 'halfbiry')).toBeChecked();
    await expect(picked(page, 'fullbiry')).not.toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹250');

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(biryani.getByTestId('quantity')).toHaveText('1');
  });

  test('a plate with two required groups: the defaults are chosen, a sold-out choice is disabled and marked, and Add waits for the bread', async ({ page }) => {
    await openMenu(page);
    await dish(page, 'paneer-butter-masala').getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    // Steamed rice is the default; the bread is not.
    await expect(picked(page, 'steampbm')).toBeChecked();
    await expect(page.getByTestId('option-group-breadpbm').locator('input:checked')).toHaveCount(0);
    await expect(choice(page, 'pulaopbm')).toContainText('Sold out');
    await expect(picked(page, 'pulaopbm')).toBeDisabled();
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-missing')).toContainText('Choose your bread');

    await choice(page, 'naanbpbm').click(); // +20
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toContainText('₹310');
    await choice(page, 'jeerapbm').click(); // rice: Jeera replaces Steamed, +20
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹330');
  });

  test('extras are optional: Add works at once, each extra adds its price, and tapping a chosen extra takes it off', async ({ page }) => {
    await openMenu(page);
    await dish(page, 'garlic-naan').getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Optional');
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Choose up to 2');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toContainText('₹70');
    await choice(page, 'butrnaan').click();
    await choice(page, 'chesnaan').click();
    await expect(picked(page, 'butrnaan')).toBeChecked();
    await expect(picked(page, 'chesnaan')).toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹110');
    await choice(page, 'butrnaan').click();
    await expect(picked(page, 'butrnaan')).not.toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹100');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'garlic-naan').getByTestId('quantity')).toHaveText('1');
  });

  test('closing the sheet by mistake keeps the choices; Escape and the close button both close it', async ({ page }) => {
    await openMenu(page);
    const plate = dish(page, 'paneer-butter-masala');
    await plate.getByTestId('add').click();
    await choice(page, 'naangpbm').click();
    await choice(page, 'jeerapbm').click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(plate.getByTestId('add')).toBeFocused();
    await expect(plate.getByTestId('quantity')).toHaveCount(0);

    await plate.getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    await expect(picked(page, 'naangpbm')).toBeChecked();
    await expect(picked(page, 'jeerapbm')).toBeChecked();
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹340'); // 290 + 30 + 20

    await page.getByTestId('option-close').click();
    await expect(sheet(page)).toBeHidden();
  });

  test('two different choice sets of one dish are two lines; the plus opens the sheet, the minus takes one off the last line', async ({ page }) => {
    await openMenu(page);
    const biryani = dish(page, 'veg-biryani');
    await addWithOptions(page, 'veg-biryani', ['halfbiry']);
    await expect(biryani.getByTestId('quantity')).toHaveText('1');
    // The plus is another helping with its own choices: it opens the sheet again, with nothing chosen.
    await biryani.getByTestId('increase').click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheetAdd(page)).toBeDisabled();
    await choice(page, 'fullbiry').click();
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(biryani.getByTestId('quantity')).toHaveText('2');

    await openCart(page);
    const half = page.getByTestId('line-veg-biryani:halfbiry');
    const full = page.getByTestId('line-veg-biryani:fullbiry');
    await expect(half.getByTestId('line-options')).toHaveText('Half');
    await expect(full.getByTestId('line-options')).toHaveText('Full');
    await expect(half).toContainText('₹250');
    await expect(full).toContainText('₹430');
    await expect(page.getByTestId('subtotal')).toHaveText('₹680');
    // Each line has its own stepper.
    await half.getByTestId('increase').click();
    await expect(half.getByTestId('quantity')).toHaveText('2');
    await expect(full.getByTestId('quantity')).toHaveText('1');
    await expect(page.getByTestId('subtotal')).toHaveText('₹930');
    await full.getByTestId('decrease').click();
    await expect(full).toHaveCount(0);
    await expect(page.getByTestId('subtotal')).toHaveText('₹500');

    // Back on the menu the dish shows the total over its lines, and its minus takes one off the last line.
    await page.getByTestId('back-to-menu').click();
    await page.waitForURL('**/r/demo/menu');
    await expect(biryani.getByTestId('quantity')).toHaveText('2');
    await addWithOptions(page, 'veg-biryani', ['fullbiry'], 'increase');
    await expect(biryani.getByTestId('quantity')).toHaveText('3');
    await biryani.getByTestId('decrease').click();
    await expect(biryani.getByTestId('quantity')).toHaveText('2');
    await openCart(page);
    await expect(page.getByTestId('line-veg-biryani:halfbiry').getByTestId('quantity')).toHaveText('2');
    await expect(page.getByTestId('line-veg-biryani:fullbiry')).toHaveCount(0);
  });

  test('the same choices added twice are one line', async ({ page }) => {
    await openMenu(page);
    await addWithOptions(page, 'garlic-naan', ['chesnaan', 'butrnaan']);
    await addWithOptions(page, 'garlic-naan', ['butrnaan', 'chesnaan'], 'increase');
    await expect(dish(page, 'garlic-naan').getByTestId('quantity')).toHaveText('2');
    await openCart(page);
    const line = page.getByTestId('line-garlic-naan:butrnaan.chesnaan');
    await expect(line.getByTestId('quantity')).toHaveText('2');
    await expect(line.getByTestId('line-options')).toHaveText('Extra butter, Extra cheese');
    await expect(page.getByTestId('cart-lines').locator('li')).toHaveCount(1);
    await expect(page.getByTestId('subtotal')).toHaveText('₹220'); // 2 x (70 + 10 + 30)
  });

  test('an order with options: the slip, the receipt and My orders say what was chosen, and the price includes it', async ({ page }) => {
    await openMenu(page);
    await addWithOptions(page, 'veg-biryani', ['fullbiry']); // 430
    await openCart(page);
    await expect(page.getByTestId('line-veg-biryani:fullbiry').getByTestId('line-options')).toHaveText('Full');
    await expect(page.getByTestId('total')).toHaveText('₹451.50'); // 430 + 5% GST
    await placeOrder(page);

    const slip = page.getByTestId('order-slip');
    await expect(slip).toContainText('Veg biryani');
    await expect(slip.getByTestId('line-options')).toHaveText('Full');
    await expect(slip.getByTestId('total')).toHaveText('₹451.50');

    await page.getByTestId('view-receipt').click();
    const receipt = page.getByTestId('receipt');
    await expect(receipt.getByTestId('line-options')).toHaveText('Full');
    await expect(receipt.getByTestId('total')).toHaveText('₹451.50');
    await page.keyboard.press('Escape');

    await page.getByTestId('my-orders').click();
    await page.waitForURL('**/r/demo/orders');
    await expect(page.getByTestId('orders-list')).toContainText('Veg biryani (Full) ×1');
  });

  for (const lang of LANGUAGES) {
    test(`the option sheet holds up in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenu(page, `?table=5&lang=${lang}`);
      await dish(page, 'paneer-butter-masala').getByTestId('add').click();
      await expect(sheet(page)).toBeVisible();
      await expect(sheet(page)).toHaveAccessibleName(/.+/);
      await settle(page);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `sheet ${lang}`).toEqual([]);
      expect(await seriousViolations(page), `sheet ${lang}`).toEqual([]);
      // Nothing inside the sheet is wider than the sheet.
      const spill = await sheet(page).evaluate((paper) => {
        const box = paper.getBoundingClientRect();
        return Array.from(paper.querySelectorAll<HTMLElement>('*')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1);
        }).length;
      });
      expect(spill, 'elements sticking out of the sheet').toBe(0);
      expect(errors).toEqual([]);
    });
  }
});

// A combo is a dish made of the menu's own dishes (docs/menu/combo-spec.md). The demo menu has one (src/lib/services/mock/demo-data.ts), `lunch-combo`, "Veg lunch
// combo" at ₹399, in the Combos category:
//   included   papad (a dish kept off the menu, so it exists only in the combo), dal makhani, butter naan x2      groups gpapad01, gdal0001, gnaan001; choices cpapad01, cdal0001, cnaan001
//   choose one hara bhara kebab, or paneer tikka +₹40 ("Choose your starter")                                      group gstart001; choices ckebab01, ctikka01
//   optional   garlic naan +₹40 ("Add to your combo")                                                              group gadd00001; choice cgarlic01
// The guest sees the dishes' own names and marks, in the guest's language; a part that is sold out is disabled and says so.
const COMBO = 'lunch-combo';
const COMBO_LINE = (starter: string) => `line-${COMBO}:${['cdal0001', starter, 'cnaan001', 'cpapad01'].sort().join('.')}`;

/** What the owner's sold-out switch does to dishes that sit inside a combo: marks them in the demo database, then loads the menu again. */
async function markSoldOut(page: Page, dishIds: string[]) {
  await page.evaluate((ids) => {
    const key = 'rm:v1:demo-db';
    const db = JSON.parse(window.localStorage.getItem(key)!);
    for (const category of db.menu) for (const item of category.items) if (ids.includes(item.id)) item.isAvailable = false;
    window.localStorage.setItem(key, JSON.stringify(db));
  }, dishIds);
  await page.reload();
  await expect(dish(page, COMBO)).toBeVisible();
  await settle(page);
}

test.describe('Combos made of the menu\'s own dishes', () => {
  test('the row says what the combo includes and what the guest chooses, in one quiet line; no other dish has that line; the dish only the combo uses is not on the menu', async ({ page }) => {
    await openMenu(page);
    const row = dish(page, COMBO);
    await expect(row.getByTestId('combo-included')).toHaveText('Includes Papad, Dal makhani, Butter naan x2');
    await expect(row.getByTestId('combo-choose')).toHaveText('Your choice: Choose your starter');
    await expect(row.getByTestId('badge-combo')).toHaveText('Combo');
    // The paneer starter costs more, so the price depends on the choice; the included dishes and the optional one do not decide it.
    await expect(row.getByTestId('dish-price')).toHaveText('from ₹399');
    await expect(row.getByTestId('customisable')).toBeVisible();
    await expect(dish(page, 'dal-makhani').getByTestId('combo-includes')).toHaveCount(0);
    await expect(dish(page, 'veg-biryani').getByTestId('combo-includes')).toHaveCount(0);
    await expect(dish(page, 'papad')).toHaveCount(0);
    // A dish with typed options only (no linked dish) keeps its "from" price and has no combo line.
    await expect(dish(page, 'veg-biryani').getByTestId('dish-price')).toHaveText('from ₹250');
  });

  test('the sheet shows the included dishes as lines, not radio buttons; the choose-one group is radio buttons with the dishes\' names and marks; Add waits for the starter', async ({ page }) => {
    await openMenu(page);
    await dish(page, COMBO).getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page)).toContainText('Customise Veg lunch combo');

    // Included: three lines under one heading, already chosen, with nothing to press, the count after the name.
    await expect(page.getByTestId('option-included')).toContainText('Included');
    await expect(page.getByTestId('option-included-cpapad01')).toContainText('Papad');
    await expect(page.getByTestId('option-included-cdal0001')).toContainText('Dal makhani');
    await expect(page.getByTestId('option-included-cnaan001')).toContainText('Butter naan x2');
    await expect(page.getByTestId('option-group-gdal0001')).toHaveAttribute('data-included', 'true');
    await expect(page.getByTestId('option-group-gdal0001').locator('input')).toHaveCount(0);
    await expect(page.getByTestId('option-included').getByTestId('option-sold-out')).toHaveCount(0);

    // Choose one: the dishes of the menu, each with its mark and its extra charge.
    const starter = page.getByTestId('option-group-gstart001');
    await expect(starter).toContainText('Choose your starter');
    await expect(starter).toContainText('Required');
    await expect(starter).toContainText('Choose 1');
    await expect(choice(page, 'ckebab01')).toContainText('Hara bhara kebab');
    await expect(choice(page, 'ctikka01')).toContainText('Paneer tikka');
    await expect(choice(page, 'ckebab01').locator('[data-dietary="veg"]')).toBeVisible();
    await expect(page.getByTestId('option-price-ctikka01')).toHaveText('+₹40');
    await expect(page.getByTestId('option-group-gadd00001')).toContainText('Optional');
    await expect(choice(page, 'cgarlic01')).toContainText('Garlic naan');

    // The included dishes are chosen for the guest; the starter is not, so Add waits for it and says which group.
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-missing')).toContainText('Choose your starter');
    await choice(page, 'ckebab01').click();
    await expect(picked(page, 'ckebab01')).toBeChecked();
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toContainText('₹399');
    await choice(page, 'ctikka01').click();
    await expect(picked(page, 'ckebab01')).not.toBeChecked();
    await expect(sheetAdd(page)).toContainText('₹439');
    await choice(page, 'cgarlic01').click();
    await expect(sheetAdd(page)).toContainText('₹479');
    await choice(page, 'cgarlic01').click();
    await expect(sheetAdd(page)).toContainText('₹439');

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('1');
  });

  test('the cart keeps one line per choice set, writes the included count after the dish, and the combo\'s parts are not units for an offer on those dishes', async ({ page }) => {
    await openMenu(page);
    await addWithOptions(page, COMBO, ['ckebab01']);
    await addWithOptions(page, COMBO, ['ctikka01'], 'increase');
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('2');
    await openCart(page);

    const kebabLine = page.getByTestId(COMBO_LINE('ckebab01'));
    const tikkaLine = page.getByTestId(COMBO_LINE('ctikka01'));
    await expect(page.getByTestId('cart-lines').locator('li')).toHaveCount(2);
    await expect(kebabLine.getByTestId('line-options')).toHaveText('Papad, Dal makhani, Butter naan x2, Hara bhara kebab');
    await expect(tikkaLine.getByTestId('line-options')).toHaveText('Papad, Dal makhani, Butter naan x2, Paneer tikka');
    await expect(kebabLine).toContainText('₹399');
    await expect(tikkaLine).toContainText('₹439');
    await expect(page.getByTestId('subtotal')).toHaveText('₹838');
    // The kebab inside the combo is not a kebab "bought": the demo's buy 1 get 1 free on the Hara bhara kebab gives nothing here.
    await expect(page.getByTestId('offer-applied')).toHaveCount(0);
    await expect(page.getByTestId('offer-nudge')).toHaveCount(0);
    await expect(page.getByTestId('discount')).toHaveCount(0);
    await expect(page.getByTestId('total')).toHaveText('₹879.90'); // 838 + 5% GST

    // More of the same parts is the same line (the count of a part is not part of the line).
    await kebabLine.getByTestId('increase').click();
    await expect(kebabLine.getByTestId('quantity')).toHaveText('2');
    await expect(page.getByTestId('cart-lines').locator('li')).toHaveCount(2);
    await expect(page.getByTestId('discount')).toHaveCount(0);
  });

  test('an order for a combo: the slip and the receipt list its parts with the count, and the price is the combo\'s own plus the extras', async ({ page }) => {
    await openMenu(page);
    await addWithOptions(page, COMBO, ['ckebab01', 'cgarlic01']); // 399 + 40
    await openCart(page);
    await expect(page.getByTestId('subtotal')).toHaveText('₹439');
    await expect(page.getByTestId('total')).toHaveText('₹460.95');
    await placeOrder(page);

    const slip = page.getByTestId('order-slip');
    await expect(slip).toContainText('Veg lunch combo');
    await expect(slip.getByTestId('line-options')).toHaveText('Papad, Dal makhani, Butter naan x2, Hara bhara kebab, Garlic naan');
    await expect(slip.getByTestId('total')).toHaveText('₹460.95');
    await page.getByTestId('view-receipt').click();
    await expect(page.getByTestId('receipt').getByTestId('line-options')).toContainText('Butter naan x2');
    await page.keyboard.press('Escape');
  });

  test('a sold-out dish inside the combo: a starter that is gone is disabled and marked while the other can still be chosen', async ({ page }) => {
    await openMenu(page);
    await markSoldOut(page, ['hara-bhara-kebab']);
    await expect(dish(page, 'hara-bhara-kebab')).toContainText('Sold out');
    // The combo can still be ordered: the paneer starter is there.
    await expect(dish(page, COMBO).getByTestId('add')).toBeVisible();
    await dish(page, COMBO).getByTestId('add').click();
    await expect(sheet(page)).toBeVisible();
    await expect(choice(page, 'ckebab01')).toContainText('Sold out');
    await expect(choice(page, 'ckebab01')).toHaveAttribute('data-available', 'false');
    await expect(picked(page, 'ckebab01')).toBeDisabled();
    await expect(choice(page, 'ctikka01')).not.toContainText('Sold out');
    await choice(page, 'ctikka01').click();
    await expect(sheetAdd(page)).toContainText('₹439');
    await sheetAdd(page).click();
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('1');
  });

  test('a sold-out included dish makes the combo sold out: no Add, the line says which dish, and a combo already in the cart is taken off with a message', async ({ page }) => {
    await openMenu(page);
    await addWithOptions(page, COMBO, ['ckebab01']);
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('1');
    // The papad is only in the combo (it is not on the menu), and it runs out.
    await markSoldOut(page, ['papad']);
    const row = dish(page, COMBO);
    await expect(row).toContainText('Sold out');
    await expect(row.getByTestId('combo-included')).toContainText('Papad (sold out)');
    await expect(row.getByTestId('add')).toHaveCount(0);
    await expect(row.getByTestId('increase')).toHaveCount(0);
    await expect(dish(page, 'dal-makhani').getByTestId('add')).toBeVisible();

    // The guest's cart still held it: the cart page checks the lines against the menu, takes it off and says so.
    await page.locator('[data-testid="sticky-cart"], [data-testid="panel-checkout"]').filter({ visible: true }).first().click();
    await page.waitForURL('**/r/demo/cart');
    await expect(page.getByTestId('cart-changed')).toContainText('Veg lunch combo');
    await expect(page.getByTestId('cart-changed')).toContainText('Not available right now');
    await expect(page.getByTestId('cart-empty')).toBeVisible();
  });

  test('on a menu nobody can order from, the combo lists what it includes and the choices as plain text, with no Add', async ({ page }) => {
    await page.goto('/r/demo-menu?table=5');
    await expect(dish(page, COMBO)).toBeVisible({ timeout: 30_000 });
    await expect(dish(page, COMBO).getByTestId('combo-included')).toHaveText('Includes Papad, Dal makhani, Butter naan x2');
    const options = page.getByTestId(`dish-options-${COMBO}`);
    await expect(options).toContainText('Choose your starter: Hara bhara kebab ₹399 · Paneer tikka ₹439');
    await expect(options).toContainText('Add to your combo: Garlic naan +₹40');
    // The included dishes are in the "Includes" line, not listed twice.
    await expect(options).not.toContainText('Papad');
    await expect(dish(page, COMBO).getByTestId('add')).toHaveCount(0);
  });

  for (const lang of LANGUAGES) {
    test(`the combo's row and its sheet hold up in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenu(page, `?table=5&lang=${lang}`);
      await expect(dish(page, COMBO).getByTestId('combo-included')).toContainText('x2');
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `menu ${lang}`).toEqual([]);

      await dish(page, COMBO).getByTestId('add').click();
      await expect(sheet(page)).toBeVisible();
      await expect(sheet(page)).toHaveAccessibleName(/.+/);
      await expect(page.getByTestId('option-included')).toBeVisible();
      await settle(page);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `combo sheet ${lang}`).toEqual([]);
      expect(await seriousViolations(page), `combo sheet ${lang}`).toEqual([]);
      const spill = await sheet(page).evaluate((paper) => {
        const box = paper.getBoundingClientRect();
        return Array.from(paper.querySelectorAll<HTMLElement>('*')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1);
        }).length;
      });
      expect(spill, 'elements sticking out of the sheet').toBe(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('A cart saved before options existed, and a menu that changed under the cart', () => {
  /** What an older version of the app saved: lines without `options` and `menuItemId`. */
  const legacyCart = (lines: { itemId: string; name: string; price: number; quantity: number }[]) =>
    JSON.stringify({ lines: lines.map((l) => ({ ...l, name: { en: l.name }, dietary: 'veg', imageUrl: null })), instructions: '', promoCode: null });
  const seed = (page: Page, json: string) =>
    page.addInitScript((value) => {
      if (!window.sessionStorage.getItem('rm:v1:cart:demo')) window.sessionStorage.setItem('rm:v1:cart:demo', value);
    }, json);

  test('an old cart still loads, counts and can be placed', async ({ page }) => {
    await seed(page, legacyCart([{ itemId: 'dal-makhani', name: 'Dal makhani', price: 240, quantity: 2 }]));
    await openMenu(page);
    await expect(dish(page, 'dal-makhani').getByTestId('quantity')).toHaveText('2');
    await openCart(page);
    await expect(page.getByTestId('line-dal-makhani')).toContainText('Dal makhani');
    await expect(page.getByTestId('line-dal-makhani').getByTestId('quantity')).toHaveText('2');
    await expect(page.getByTestId('line-dal-makhani').getByTestId('line-options')).toHaveCount(0);
    await expect(page.getByTestId('subtotal')).toHaveText('₹480');
    // Adding the same dish again merges into the loaded line.
    await page.getByTestId('back-to-menu').click();
    await page.waitForURL('**/r/demo/menu');
    await dish(page, 'dal-makhani').getByTestId('increase').click();
    await expect(dish(page, 'dal-makhani').getByTestId('quantity')).toHaveText('3');
    await openCart(page);
    await expect(page.getByTestId('cart-lines').locator('li')).toHaveCount(1);
    await placeOrder(page);
    await expect(page.getByTestId('order-slip')).toContainText('Dal makhani');
  });

  test('a dish that now needs a choice is taken off the order, with a message; the rest of the cart stays', async ({ page }) => {
    await seed(
      page,
      legacyCart([
        { itemId: 'veg-biryani', name: 'Veg biryani', price: 250, quantity: 1 },
        { itemId: 'dal-makhani', name: 'Dal makhani', price: 240, quantity: 1 },
      ]),
    );
    await openMenu(page);
    await openCart(page);
    const notice = page.getByTestId('cart-changed');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('Veg biryani');
    await expect(notice).toContainText('This dish has changed. Please choose again.');
    await expect(page.getByTestId('line-veg-biryani')).toHaveCount(0);
    await expect(page.getByTestId('line-dal-makhani')).toBeVisible();
    await expect(page.getByTestId('subtotal')).toHaveText('₹240');
    await page.getByTestId('cart-changed-close').click();
    await expect(notice).toHaveCount(0);
  });
});

// The demo restaurant runs two offers (src/lib/services/mock/demo-data.ts): WELCOME10, a code (10% off from 300, at most 100), and KEBAB1GET1, which applies by
// itself: buy 1 get 1 free on the Hara bhara kebab (220). No other spec orders that dish, so none of the totals above change.
const kebab = (page: Page) => page.getByTestId('line-hara-bhara-kebab');
const lastDemoOrder = (page: Page) =>
  page.evaluate(() => {
    const db = JSON.parse(window.localStorage.getItem('rm:v1:demo-db')!);
    return db.orders[db.orders.length - 1].order;
  });

test.describe('Offers that apply by themselves', () => {
  test('the offer applies without a code and shows in the totals; the nudge comes and goes as dishes are added', async ({ page }, testInfo) => {
    await openMenu(page);
    await addDish(page, 'hara-bhara-kebab');
    await openCart(page);

    // One kebab: nothing is free yet, but one more would be.
    const nudge = page.getByTestId('offer-nudge');
    await expect(nudge).toContainText('Add 1 more Hara bhara kebab to get 1 free');
    await expect(page.getByTestId('offer-applied')).toHaveCount(0);
    await expect(page.getByTestId('discount')).toHaveCount(0);
    await expect(page.getByTestId('total')).toHaveText('₹231'); // 220 + 5% GST

    // The second kebab makes the offer apply: the line is in the totals, GST is on what is left, and the nudge is gone.
    await kebab(page).getByTestId('increase').click();
    await expect(nudge).toHaveCount(0);
    const applied = page.getByTestId('offer-applied');
    await expect(applied).toContainText('Offer applied: Buy 1 get 1 free on Hara bhara kebab');
    await expect(applied.getByTestId('discount')).toHaveText('−₹220');
    await expect(page.getByTestId('subtotal')).toHaveText('₹440');
    await expect(page.getByTestId('tax')).toHaveText('₹11'); // 5% of the 220 that is left
    await expect(page.getByTestId('total')).toHaveText('₹231');
    // No code was typed, and the offer's own code is never shown to the guest.
    await expect(page.getByTestId('promo-applied')).toHaveCount(0);
    await expect(page.getByTestId('cart-summary')).not.toContainText('KEBAB1GET1');
    await shot(page, 'cart-offer', testInfo);

    // Three kebabs: the next free one is a single kebab away, so the nudge comes back (and says "more").
    await kebab(page).getByTestId('increase').click();
    await expect(nudge).toContainText('Add 1 more Hara bhara kebab to get 1 more free');
    await expect(page.getByTestId('discount')).toHaveText('−₹220');
    // Back to one: the offer goes and the first nudge returns.
    await kebab(page).getByTestId('decrease').click();
    await kebab(page).getByTestId('decrease').click();
    await expect(page.getByTestId('offer-applied')).toHaveCount(0);
    await expect(nudge).toContainText('Add 1 more Hara bhara kebab to get 1 free');
  });

  test('the bar and the order panel on the menu already show the discounted total', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'hara-bhara-kebab', 2);
    const bar = page.getByTestId('sticky-cart');
    if (await bar.isVisible()) await expect(bar).toContainText('₹231');
    else {
      const panel = page.getByTestId('order-panel');
      await expect(panel.getByTestId('offer-applied')).toContainText('Offer applied: Buy 1 get 1 free on Hara bhara kebab');
      await expect(panel.getByTestId('total')).toHaveText('₹231');
    }
  });

  test('an order with an offer that applied by itself: the slip and the receipt say the offer by its title, never its code, and the order records it as automatic', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'hara-bhara-kebab', 2);
    await openCart(page);
    await placeOrder(page);

    const slip = page.getByTestId('order-slip');
    await expect(slip.getByTestId('offer-applied')).toContainText('Offer: Buy 1 get 1 free on Hara bhara kebab');
    await expect(slip.getByTestId('discount')).toHaveText('−₹220');
    await expect(slip.getByTestId('total')).toHaveText('₹231');
    await expect(slip).not.toContainText('KEBAB1GET1');

    await page.getByTestId('view-receipt').click();
    const receipt = page.getByTestId('receipt');
    await expect(receipt.getByTestId('offer-applied')).toContainText('Offer: Buy 1 get 1 free on Hara bhara kebab');
    await expect(receipt.getByTestId('discount')).toHaveText('−₹220');
    await expect(receipt.getByTestId('total')).toHaveText('₹231');
    await expect(receipt).not.toContainText('KEBAB1GET1');

    // What the demo kept: the winner is on the order for the back office, marked as one the guest did not type.
    const order = await lastDemoOrder(page);
    expect(order.offer).toMatchObject({ code: 'KEBAB1GET1', kind: 'buy_get', auto: true });
    expect(order.totals.discount).toBe(220);
  });

  test('a code the guest typed shows as a code on the cart, the slip and the receipt', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'paneer-tikka'); // 260
    await addDish(page, 'butter-chicken'); // 360
    await openCart(page);
    await page.getByRole('textbox', { name: 'Promo code' }).fill('welcome10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-applied')).toContainText('WELCOME10 applied');
    await expect(page.getByTestId('promo-not-used')).toHaveCount(0);
    await expect(page.getByTestId('offer-code')).toContainText('Code WELCOME10');
    await placeOrder(page);

    const slip = page.getByTestId('order-slip');
    await expect(slip.getByTestId('offer-code')).toContainText('Code WELCOME10');
    await expect(slip.getByTestId('discount')).toHaveText('−₹62');
    await page.getByTestId('view-receipt').click();
    const receipt = page.getByTestId('receipt');
    await expect(receipt.getByTestId('offer-code')).toContainText('Code WELCOME10');
    await expect(receipt.getByTestId('total')).toHaveText('₹585.90');
    expect((await lastDemoOrder(page)).offer).toMatchObject({ code: 'WELCOME10', kind: 'percent', auto: false });
  });

  test('a typed code that loses to a better offer that applies by itself is not used, and the order still goes through', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'hara-bhara-kebab', 2); // 440: the free kebab is worth 220, WELCOME10 would be 44
    await openCart(page);
    await page.getByRole('textbox', { name: 'Promo code' }).fill('WELCOME10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-applied')).toContainText('WELCOME10 applied');
    await expect(page.getByTestId('promo-not-used')).toContainText('A better offer is already applied, so this code is not used');
    await expect(page.getByTestId('offer-applied')).toContainText('Offer applied: Buy 1 get 1 free on Hara bhara kebab');
    await expect(page.getByTestId('discount')).toHaveText('−₹220');
    await expect(page.getByTestId('place-order')).toBeEnabled();
    await placeOrder(page);
    await expect(page.getByTestId('order-slip').getByTestId('offer-applied')).toContainText('Offer: Buy 1 get 1 free on Hara bhara kebab');
  });

  test('a typed code that gives nothing on this order says so and blocks placing it, until the order is big enough or the code is removed', async ({ page }) => {
    await openMenu(page);
    await addDish(page, 'butter-naan'); // 60, far below the 300 the code needs
    await openCart(page);
    await page.getByRole('textbox', { name: 'Promo code' }).fill('WELCOME10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-rejected')).toContainText('Code WELCOME10');
    await expect(page.getByTestId('promo-applied')).toHaveCount(0);
    await expect(page.getByTestId('promo-min')).toContainText('Add ₹240 more to use this code');
    await expect(page.getByTestId('discount')).toHaveCount(0);
    await expect(page.getByTestId('place-order')).toBeDisabled();

    // Five naans make 300: the code applies and the order can be placed.
    const naan = page.getByTestId('line-butter-naan');
    for (let i = 0; i < 4; i++) await naan.getByTestId('increase').click();
    await expect(page.getByTestId('promo-applied')).toContainText('WELCOME10 applied');
    await expect(page.getByTestId('promo-rejected')).toHaveCount(0);
    await expect(page.getByTestId('discount')).toHaveText('−₹30');
    await expect(page.getByTestId('place-order')).toBeEnabled();

    // Back below the minimum, then take the code off: the order can be placed without it.
    for (let i = 0; i < 4; i++) await naan.getByTestId('decrease').click();
    await expect(page.getByTestId('place-order')).toBeDisabled();
    await page.getByRole('button', { name: 'Remove code' }).click();
    await expect(page.getByTestId('promo-rejected')).toHaveCount(0);
    await expect(page.getByTestId('place-order')).toBeEnabled();
    await placeOrder(page);
    await expect(page.getByTestId('order-slip').getByTestId('discount')).toHaveCount(0);
  });

  for (const lang of LANGUAGES) {
    test(`the chip, the nudge and the offer line hold up in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenu(page, `?table=5&lang=${lang}`);
      const headline = { en: 'Buy 1 Get 1 free', hi: '1 खरीदें', gu: '1 ખરીદો' }[lang];
      await expect(page.getByTestId('offer-chip-KEBAB1GET1').getByTestId('offer-headline')).toContainText(headline);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `menu ${lang}`).toEqual([]);

      await addDish(page, 'hara-bhara-kebab');
      await openCart(page);
      await expect(page.getByTestId('offer-nudge')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `cart nudge ${lang}`).toEqual([]);

      await kebab(page).getByTestId('increase').click();
      await expect(page.getByTestId('offer-applied')).toBeVisible();
      await expect(page.getByTestId('offer-nudge')).toHaveCount(0);
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), `cart offer ${lang}`).toEqual([]);
      await placeOrder(page);
      await settle(page);
      await expectNoHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }

  test('no serious accessibility violations with the chips, the nudge and the offer line (light and dark)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await openMenu(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), `menu chips ${appearance}`).toEqual([]);

      await addDish(page, 'hara-bhara-kebab');
      await openCart(page);
      await expect(page.getByTestId('offer-nudge')).toBeVisible();
      expect(await seriousViolations(page), `cart nudge ${appearance}`).toEqual([]);

      await kebab(page).getByTestId('increase').click();
      await expect(page.getByTestId('offer-applied')).toBeVisible();
      expect(await seriousViolations(page), `cart offer ${appearance}`).toEqual([]);

      await placeOrder(page);
      await settle(page);
      await expect(page.getByTestId('order-slip').getByTestId('offer-applied')).toBeVisible();
      expect(await seriousViolations(page), `success offer ${appearance}`).toEqual([]);
    }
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
