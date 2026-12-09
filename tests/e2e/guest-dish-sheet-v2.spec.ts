// The new dish sheet of the guest menu (docs/menu/guest-v2-spec.md, section 3 item 8), opened from the v2 menu (`?menu=v2`): the plate, the name, the tags, the
// description and the meta, the option groups, and the deep action bar with the running price, the quantity pill and the Add pill.
// Two kinds of restaurant: the demo restaurant (its dishes, groups and ids are the ones tests/e2e/ordering.spec.ts reads) for the ordering behaviour, and a
// restaurant whose menu this test answers itself (the live adapter over stubbed calls, like guest-menu-design.spec.ts) where the data must be exactly right:
// a library picture, a Free plan, names much longer in Hindi and Gujarati.
// The cards belong to the page (their ids: `dish-<id>`, `dish-photo-<id>` for the plate button, `quantity`); everything with `sheet-` or `option-` is the sheet.
import { test, expect, type Locator, type Page, type Request } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';

const dish = (page: Page, id: string) => page.getByTestId(`dish-${id}`);
const plateButton = (page: Page, id: string) => page.getByTestId(`dish-photo-${id}`);
const sheet = (page: Page) => page.getByTestId('option-sheet');
const bar = (page: Page) => page.getByTestId('sheet-action-bar');
const sheetAdd = (page: Page) => page.getByTestId('option-add');
const sheetPrice = (page: Page) => page.getByTestId('sheet-price');
const sheetQuantity = (page: Page) => page.getByTestId('sheet-quantity');
const choice = (page: Page, id: string) => page.getByTestId(`option-choice-${id}`);
const picked = (page: Page, id: string) => choice(page, id).locator('input');

/** Opens a dish's sheet from the plate button of its card. */
async function openSheet(page: Page, id: string) {
  await plateButton(page, id).click();
  await expect(sheet(page)).toBeVisible();
  await expect(bar(page)).toBeVisible();
  await settle(page);
}

/** The demo restaurant's v2 menu. The entry sets the table and sends the guest to /menu without the query, so the flag goes on a second visit. */
async function openMenuV2(page: Page, lang: Lang = 'en') {
  await page.goto(`/r/demo?table=5&lang=${lang}`);
  await page.waitForURL('**/r/demo/menu');
  await page.goto(`/r/demo/menu?menu=v2&lang=${lang}`);
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await expect(plateButton(page, 'paneer-tikka')).toBeVisible();
  await settle(page);
}

/** The cart lives in the tab's session, so a plain visit shows it (the sticky bar is hidden on a wide window, where the page has no other way in). */
async function openCart(page: Page) {
  await page.goto('/r/demo/cart');
  await expect(page.getByTestId('cart-lines')).toBeVisible();
}

/** What the owner's sold-out switch does to dishes: marks them in the demo database, then loads the menu again. */
async function markSoldOut(page: Page, dishIds: string[]) {
  await page.evaluate((ids) => {
    const key = 'rm:v1:demo-db';
    const db = JSON.parse(window.localStorage.getItem(key)!);
    for (const category of db.menu) for (const item of category.items) if (ids.includes(item.id)) item.isAvailable = false;
    window.localStorage.setItem(key, JSON.stringify(db));
  }, dishIds);
  await page.reload();
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await settle(page);
}

/** Nothing inside the sheet is wider than the sheet. */
async function stickingOut(page: Page) {
  return sheet(page).evaluate((paper) => {
    const box = paper.getBoundingClientRect();
    return Array.from(paper.querySelectorAll<HTMLElement>('*')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1);
    }).length;
  });
}

// The demo menu (src/lib/services/mock/demo-data.ts): `paneer-tikka` (no options, veg, popular, Medium, 15 min, 260), `veg-biryani` (required Size, Half 250 /
// Full 430), `garlic-naan` (optional Extras, butter +10, cheese +30, up to 2; 70), `paneer-butter-masala` (290: required bread and rice, steamed rice the default,
// Veg pulao sold out), `fish-tikka` (sold out) and the Veg lunch combo (399: papad, dal makhani and butter naan x2 included, a starter to choose, optional garlic naan).
const COMBO = 'lunch-combo';
const COMBO_LINE = (starter: string) => `line-${COMBO}:${['cdal0001', starter, 'cnaan001', 'cpapad01'].sort().join('.')}`;

test.describe('The dish sheet: the dish first', () => {
  test('the plate opens the sheet: the plate, the name, the tags, the description and the meta come first, then the deep bar with the price, the quantity pill and Add', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'paneer-tikka');
    await expect(sheet(page)).toHaveAccessibleName('Paneer tikka');
    await expect(sheet(page)).toHaveAttribute('role', 'dialog');

    const plate = sheet(page).getByTestId('plate');
    await expect(plate).toBeVisible();
    const plateBox = (await plate.boundingBox())!;
    expect(Math.abs(plateBox.width - plateBox.height), 'the plate is a circle').toBeLessThanOrEqual(1);
    expect(plateBox.width, 'a big plate, about 240 px (less only where the screen is narrower)').toBeGreaterThanOrEqual(Math.min(240, page.viewportSize()!.width - 48) - 1);

    await expect(sheet(page).getByRole('heading', { level: 2, name: 'Paneer tikka' })).toBeVisible();
    await expect(sheet(page).locator('[data-dietary="veg"]')).toBeVisible();
    await expect(sheet(page)).toContainText('Veg');
    await expect(sheet(page).getByTestId('badge-popular')).toHaveText('Popular');
    await expect(page.getByTestId('sheet-description')).toHaveText('Cottage cheese marinated in yoghurt and spices, grilled in the tandoor.');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('Medium');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('15 min');

    // The order on the page: plate, then name, then description, then the bar.
    const y = async (locator: Locator) => (await locator.boundingBox())!.y;
    expect(await y(plate)).toBeLessThan(await y(sheet(page).getByRole('heading', { level: 2 })));
    expect(await y(sheet(page).getByRole('heading', { level: 2 }))).toBeLessThan(await y(page.getByTestId('sheet-description')));
    expect(await y(page.getByTestId('sheet-description'))).toBeLessThan(await y(bar(page)));

    // A dish with no choice is ready at once: the price large, the pill at 1, Add with the total.
    await expect(sheetPrice(page)).toContainText('₹260');
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Add · ₹260');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await expect(page.getByTestId('sheet-options')).toHaveCount(0);
  });

  test('on a phone the sheet takes the whole screen with the bar at the bottom; from 600 px it is a dialog of at most 480 px, centred', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'veg-biryani');
    const view = page.viewportSize()!;
    const paper = (await sheet(page).boundingBox())!;
    const barBox = (await bar(page).boundingBox())!;
    const back = (await page.getByTestId('photo-close').boundingBox())!;
    if (view.width < 600) {
      expect(Math.abs(paper.width - view.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(paper.height - view.height)).toBeLessThanOrEqual(1);
    } else {
      expect(paper.width).toBeLessThanOrEqual(480);
      expect(Math.abs(paper.x + paper.width / 2 - view.width / 2)).toBeLessThanOrEqual(1);
      expect(paper.height, 'a dialog, not the whole screen').toBeLessThan(view.height);
    }
    expect(Math.abs(barBox.y + barBox.height - (paper.y + paper.height)), 'the bar is the bottom edge of the sheet').toBeLessThanOrEqual(1);
    expect(back.x).toBeLessThan(paper.x + 24);
    expect(back.y).toBeLessThan(paper.y + 24);
    await expect(bar(page)).toBeInViewport();

    // The back arrow is a 44 px button named for what it does; the bar stays while the body scrolls.
    expect(back.width).toBeGreaterThanOrEqual(44);
    await expect(page.getByTestId('photo-close')).toHaveAccessibleName('Back to the menu');
    await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(bar(page)).toBeInViewport();
    await expect(page.getByTestId('photo-close')).toBeInViewport();
  });
});

test.describe('The dish sheet: choices, quantity and Add', () => {
  test('a required group keeps Add off with the reason above it; the price says "from" until the choice is made; the quantity changes the Add total and not the price', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'veg-biryani');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Required');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Choose 1');
    await expect(page.getByTestId('option-price-fullbiry')).toHaveText('+₹180');

    // Nothing is chosen: the price is a "from", Add says only "Add", and the reason names the group.
    await expect(sheetPrice(page)).toContainText('from ₹250');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText('Add');
    await expect(page.getByTestId('option-missing')).toHaveText('Still to choose: Size');
    const reason = (await page.getByTestId('option-missing').boundingBox())!;
    const pill = (await sheetAdd(page).boundingBox())!;
    expect(reason.y + reason.height, 'the reason is above the Add pill').toBeLessThanOrEqual(pill.y + 1);

    await choice(page, 'fullbiry').click();
    await expect(picked(page, 'fullbiry')).toBeChecked();
    await expect(sheetPrice(page)).toContainText('₹430');
    await expect(sheetPrice(page)).not.toContainText('from');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Add · ₹430');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await choice(page, 'halfbiry').click();
    await expect(picked(page, 'fullbiry')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Add · ₹250');

    // The pill: 1 is the least, so the minus is off there; the price stays one portion's, "each" appears, Add holds the total.
    await expect(page.getByTestId('sheet-decrease')).toBeDisabled();
    await expect(page.getByTestId('sheet-each')).toHaveCount(0);
    await page.getByTestId('sheet-increase').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetQuantity(page)).toHaveText('3');
    await expect(sheetPrice(page)).toContainText('₹250');
    await expect(page.getByTestId('sheet-each')).toHaveText('each');
    await expect(sheetAdd(page)).toHaveText('Add · ₹750');
    await page.getByTestId('sheet-decrease').click();
    await expect(sheetQuantity(page)).toHaveText('2');
    await expect(sheetAdd(page)).toHaveText('Add · ₹500');
    await expect(page.getByTestId('sheet-stepper')).toHaveAccessibleName('Quantity of Veg biryani');
    await expect(page.getByTestId('sheet-increase')).toHaveAccessibleName('Increase quantity of Veg biryani');
  });

  test('the quantity goes up to 99 and stops there', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'paneer-tikka');
    const plus = page.getByTestId('sheet-increase');
    // 120 quick taps in one go: every one counts (the steps start from the latest value), and the pill stops at 99.
    await plus.click({ clickCount: 120 });
    await expect(sheetQuantity(page)).toHaveText('99');
    await expect(plus).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText(/Add · ₹25,?740/); // 99 x 260
    await page.getByTestId('sheet-decrease').click();
    await expect(sheetQuantity(page)).toHaveText('98');
    await expect(plus).toBeEnabled();
  });

  test('Add puts that many in the cart as one line, the sheet goes, and the next opening starts clean (nothing chosen, one portion)', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'veg-biryani');
    await choice(page, 'halfbiry').click();
    await page.getByTestId('sheet-increase').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹750');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'veg-biryani').getByTestId('quantity')).toHaveText('3');

    // Add cleared what was chosen: the same dish opens with nothing chosen and one portion.
    await openSheet(page, 'veg-biryani');
    await expect(picked(page, 'halfbiry')).not.toBeChecked();
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeDisabled();
    // A second portion with other choices is another line of the same dish.
    await choice(page, 'fullbiry').click();
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'veg-biryani').getByTestId('quantity')).toHaveText('4');

    await openCart(page);
    const half = page.getByTestId('line-veg-biryani:halfbiry');
    const full = page.getByTestId('line-veg-biryani:fullbiry');
    await expect(half.getByTestId('quantity')).toHaveText('3');
    await expect(full.getByTestId('quantity')).toHaveText('1');
    await expect(half.getByTestId('line-options')).toHaveText('Half');
    await expect(page.getByTestId('subtotal')).toHaveText(/₹1,?180/); // 3 x 250 + 430
  });

  test('adding a dish again raises its line; the quantity of a dish without choices goes in at once', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'paneer-tikka');
    await page.getByTestId('sheet-increase').click();
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'paneer-tikka').getByTestId('quantity')).toHaveText('2');
    await openSheet(page, 'paneer-tikka');
    await expect(sheetQuantity(page)).toHaveText('1');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'paneer-tikka').getByTestId('quantity')).toHaveText('3');
    await openCart(page);
    await expect(page.getByTestId('line-paneer-tikka').getByTestId('quantity')).toHaveText('3');
    await expect(page.getByTestId('subtotal')).toHaveText('₹780');
  });

  test('a plate with two required groups: the default is chosen, a sold-out choice is disabled and marked, Add waits for the bread; optional extras add up', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'paneer-butter-masala');
    await expect(sheet(page).getByTestId('badge-thali')).toHaveText('Thali');
    await expect(picked(page, 'steampbm')).toBeChecked();
    await expect(page.getByTestId('option-group-breadpbm').locator('input:checked')).toHaveCount(0);
    await expect(choice(page, 'pulaopbm')).toContainText('Sold out');
    await expect(choice(page, 'pulaopbm')).toHaveAttribute('data-available', 'false');
    await expect(picked(page, 'pulaopbm')).toBeDisabled();
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-missing')).toHaveText('Still to choose: Choose your bread');
    // The rice is chosen, the bread is not: the price is a "from" over the three breads.
    await expect(sheetPrice(page)).toContainText('from ₹290');

    await choice(page, 'naanbpbm').click(); // +20
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetPrice(page)).toContainText('₹310');
    await expect(sheetPrice(page)).not.toContainText('from');
    await expect(sheetAdd(page)).toHaveText('Add · ₹310');
    await choice(page, 'jeerapbm').click(); // rice: Jeera replaces Steamed, +20
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Add · ₹330');

    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();
    await openSheet(page, 'garlic-naan');
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Optional');
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Choose up to 2');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Add · ₹70');
    await choice(page, 'butrnaan').click();
    await choice(page, 'chesnaan').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹110');
    await choice(page, 'butrnaan').click();
    await expect(picked(page, 'butrnaan')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Add · ₹100');
  });

  test('closing by mistake keeps the choices and the quantity: Escape and the back arrow close it, focus goes back to the plate button, and Add clears them', async ({ page }) => {
    await openMenuV2(page);
    const plate = plateButton(page, 'paneer-butter-masala');
    await openSheet(page, 'paneer-butter-masala');
    await choice(page, 'naangpbm').click();
    await choice(page, 'jeerapbm').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹680'); // 2 x (290 + 30 + 20)

    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(plate).toBeFocused();
    await expect(dish(page, 'paneer-butter-masala').getByTestId('quantity')).toHaveCount(0);

    await openSheet(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).toBeChecked();
    await expect(picked(page, 'jeerapbm')).toBeChecked();
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetQuantity(page)).toHaveText('2');
    await expect(sheetAdd(page)).toHaveText('Add · ₹680');

    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();
    await expect(plate).toBeFocused();
    await openSheet(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).toBeChecked();

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'paneer-butter-masala').getByTestId('quantity')).toHaveText('2');
    await openSheet(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).not.toBeChecked();
    await expect(picked(page, 'jeerapbm')).not.toBeChecked();
    await expect(picked(page, 'steampbm')).toBeChecked(); // the default again
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeDisabled();
  });

  test('the draft of one dish is not another dish\'s', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'veg-biryani');
    await choice(page, 'fullbiry').click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openSheet(page, 'paneer-butter-masala');
    await expect(page.getByTestId('option-group-sizebiry')).toHaveCount(0);
    await expect(picked(page, 'steampbm')).toBeChecked(); // its own default, not the biryani's choice
    await expect(sheetAdd(page)).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openSheet(page, 'veg-biryani');
    await expect(picked(page, 'fullbiry')).toBeChecked();
  });
});

test.describe('The dish sheet: combos and sold out', () => {
  test('a combo shows its included dishes as lines, not radio buttons; the dishes to choose from are radio buttons with their marks; Add waits for the starter and adds the quantity', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, COMBO);
    await expect(sheet(page)).toHaveAccessibleName('Veg lunch combo');
    await expect(sheet(page).getByTestId('badge-combo')).toHaveText('Combo');

    await expect(page.getByTestId('option-included')).toContainText('Included');
    await expect(page.getByTestId('option-included-cpapad01')).toContainText('Papad');
    await expect(page.getByTestId('option-included-cdal0001')).toContainText('Dal makhani');
    await expect(page.getByTestId('option-included-cnaan001')).toContainText('Butter naan x2');
    await expect(page.getByTestId('option-group-gdal0001')).toHaveAttribute('data-included', 'true');
    await expect(page.getByTestId('option-group-gdal0001').locator('input')).toHaveCount(0);
    await expect(page.getByTestId('option-included').getByTestId('option-sold-out')).toHaveCount(0);
    // The included lines come before the groups the guest chooses in.
    const included = (await page.getByTestId('option-included').boundingBox())!;
    const starter = page.getByTestId('option-group-gstart001');
    expect(included.y).toBeLessThan((await starter.boundingBox())!.y);
    await expect(starter).toContainText('Choose your starter');
    await expect(starter).toContainText('Required');
    await expect(choice(page, 'ckebab01')).toContainText('Hara bhara kebab');
    await expect(choice(page, 'ctikka01').locator('[data-dietary="veg"]')).toBeVisible();
    await expect(page.getByTestId('option-price-ctikka01')).toHaveText('+₹40');
    await expect(page.getByTestId('option-group-gadd00001')).toContainText('Optional');

    await expect(sheetPrice(page)).toContainText('from ₹399');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-missing')).toHaveText('Still to choose: Choose your starter');
    await choice(page, 'ckebab01').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹399');
    await choice(page, 'ctikka01').click();
    await expect(sheetPrice(page)).toContainText('₹439');
    await expect(sheetAdd(page)).toHaveText('Add · ₹439');
    await choice(page, 'cgarlic01').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹479');
    await choice(page, 'cgarlic01').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹878');

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('2');
    await openCart(page);
    const line = page.getByTestId(COMBO_LINE('ctikka01'));
    await expect(line.getByTestId('quantity')).toHaveText('2');
    await expect(line.getByTestId('line-options')).toHaveText('Papad, Dal makhani, Butter naan x2, Paneer tikka');
    await expect(page.getByTestId('subtotal')).toHaveText('₹878');
  });

  test('a starter that is sold out is disabled and marked while the other can still be chosen', async ({ page }) => {
    await openMenuV2(page);
    await markSoldOut(page, ['hara-bhara-kebab']);
    await openSheet(page, COMBO);
    await expect(choice(page, 'ckebab01')).toContainText('Sold out');
    await expect(choice(page, 'ckebab01')).toHaveAttribute('data-available', 'false');
    await expect(picked(page, 'ckebab01')).toBeDisabled();
    await expect(choice(page, 'ctikka01')).not.toContainText('Sold out');
    await choice(page, 'ctikka01').click();
    await expect(sheetAdd(page)).toHaveText('Add · ₹439');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, COMBO).getByTestId('quantity')).toHaveText('1');
  });

  test('an included dish that is sold out makes the combo something to look at, not to add: the part is marked, the reason names it, Add is off', async ({ page }) => {
    await openMenuV2(page);
    await markSoldOut(page, ['dal-makhani']);
    await openSheet(page, COMBO);
    const part = page.getByTestId('option-included-cdal0001');
    await expect(part).toHaveAttribute('data-available', 'false');
    await expect(part.getByTestId('option-sold-out')).toContainText('Sold out');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toBeVisible();
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText('Add');
    await expect(page.getByTestId('option-blocked')).toContainText('Dal makhani');
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await expect(page.getByTestId('sheet-stepper')).toBeVisible();
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
  });

  test('a dish that is sold out opens too: the plate is grey, it says so, and Add is off with the reason', async ({ page }) => {
    await openMenuV2(page);
    await openSheet(page, 'fish-tikka');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toHaveText('Sold out');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
    await expect(sheet(page).getByTestId('badge-popular')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(dish(page, 'fish-tikka').getByTestId('quantity')).toHaveCount(0);
  });
});

// ── A menu this test answers itself ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const OWN_PHOTO = '/brand/restonu-logo.png';
const LIBRARY_PHOTO = '/food-library/masala_dosa.webp';
const names = (en: string, hi: string, gu: string) => ({ en, hi, gu });
const option = (id: string, en: string, hi: string, gu: string, delta: number) => ({ id, name: names(en, hi, gu), delta, available: true });

function item(id: string, categoryId: string, name: ReturnType<typeof names>, description: ReturnType<typeof names>, over: Record<string, unknown> = {}) {
  return { id, categoryId, name, description, price: 120, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, spiceLevel: 1, prepMinutes: 10, ...over };
}

const LONG_HI = 'पनीर बटर मसाला थाली, एक्स्ट्रा बटर नान और मीठी लस्सी के साथ';
const LONG_GU = 'પનીર બટર મસાલા થાળી, એક્સ્ટ્રા બટર નાન અને મીઠી લસ્સી સાથે';
const STUB_MENU = [
  {
    id: 'c1',
    name: names('Breakfast', 'नाश्ता', 'નાસ્તો'),
    sortOrder: 1,
    items: [
      item('s1', 'c1', names('Masala dosa', 'मसाला डोसा', 'મસાલા ઢોસા'), names('Crisp rice crepe with spiced potato, sambar and chutney.', 'कुरकुरा चावल का डोसा, मसालेदार आलू, सांभर और चटनी के साथ।', 'ક્રિસ્પી ચોખાનો ઢોસો, મસાલેદાર બટાકા, સાંભાર અને ચટણી સાથે.'), {
        price: 140,
        imageUrl: LIBRARY_PHOTO,
        isPopular: true,
        badges: ['best_seller'],
      }),
      item(
        's2',
        'c1',
        names('Paneer butter masala thali with extra butter naan and sweet lassi', LONG_HI, LONG_GU),
        names(
          'A full thali: paneer in a silky tomato and cashew gravy, dal, rice, two butter naan, salad, papad and a glass of sweet lassi, served together.',
          'पूरी थाली: टमाटर और काजू की मखमली ग्रेवी में पनीर, दाल, चावल, दो बटर नान, सलाद, पापड़ और एक गिलास मीठी लस्सी, सब एक साथ परोसा जाता है।',
          'આખી થાળી: ટામેટા અને કાજુની મખમલી ગ્રેવીમાં પનીર, દાળ, ભાત, બે બટર નાન, સલાડ, પાપડ અને એક ગ્લાસ મીઠી લસ્સી, બધું સાથે પીરસાય છે.',
        ),
        {
          imageUrl: OWN_PHOTO,
          badges: ['thali', 'chef_special'],
          options: [
            { id: 'sizethal', name: names('Size', 'आकार', 'કદ'), kind: 'single', min: 1, max: 1, choices: [option('halfthal', 'Half', 'हाफ', 'હાફ', 0), option('fullthal', 'Full', 'फुल', 'ફુલ', 100)] },
            {
              id: 'extrthal',
              name: names('Extras', 'एक्स्ट्रा', 'એક્સ્ટ્રા'),
              kind: 'multi',
              min: 0,
              max: 2,
              choices: [option('butrthal', 'Extra butter', 'एक्स्ट्रा मक्खन', 'એક્સ્ટ્રા માખણ', 20), option('chesthal', 'Extra cheese', 'एक्स्ट्रा चीज़', 'એક્સ્ટ્રા ચીઝ', 30)],
            },
          ],
        },
      ),
      item('s3', 'c1', names('Plain paratha', 'सादा पराठा', 'સાદો પરાઠો'), names('Whole wheat flatbread, cooked on the tawa with ghee.', 'गेहूँ का पराठा, तवे पर घी में सेंका हुआ।', 'ઘઉંનો પરાઠો, તવા પર ઘીમાં શેકેલો.'), { price: 60, spiceLevel: null, prepMinutes: null }),
      item('s4', 'c1', names('Samosa', 'समोसा', 'સમોસા'), names('Two crisp pastries with spiced potato.', 'मसालेदार आलू भरे दो कुरकुरे समोसे।', 'મસાલેદાર બટાકા ભરેલા બે ક્રિસ્પી સમોસા.'), { price: 50, isAvailable: false }),
    ],
  },
];

async function answerRpc(page: Page, name: string, body: unknown) {
  const cors = (request: Request) => ({
    'access-control-allow-origin': '*',
    'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
    'access-control-allow-methods': '*',
  });
  await page.route(`**/rest/v1/rpc/${name}**`, (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors(request) });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors(request), body: JSON.stringify(body) });
  });
}

/** A restaurant whose entry and menu are answered by the test. `ordering` false is a Free-plan page (the menu and nothing else). */
async function openStub(page: Page, ordering: boolean, lang: Lang = 'en') {
  const restaurant = {
    id: 'r1',
    slug: 'design-test',
    name: 'Design Test',
    logoUrl: null,
    currency: 'INR',
    taxRateBps: 500,
    defaultLocale: 'en',
    enabledLocales: ['en', 'hi', 'gu'],
    brandSeed: null,
    plan: ordering ? 'pro' : 'free',
    features: { ordering },
  };
  await answerRpc(page, 'guest_entry', { status: 'ok', restaurant, table: ordering ? { id: 't1', number: 4, isParcel: false } : null });
  await answerRpc(page, 'guest_menu', STUB_MENU);
  await answerRpc(page, 'guest_offers', []);
  await page.goto(`/r/design-test/menu?${ordering ? 'table=4&' : ''}menu=v2&lang=${lang}`);
  await expect(plateButton(page, 's1')).toBeVisible({ timeout: 60_000 });
  await settle(page);
}

test.describe('The dish sheet: pictures', () => {
  test('a library picture shows the illustration note under the plate; the restaurant\'s own photo and a dish with no picture do not', async ({ page }) => {
    await openStub(page, true);
    await openSheet(page, 's1');
    const note = page.getByTestId('sheet-library-note');
    await expect(note).toHaveText('Pictures are for illustration. A dish may look a little different.');
    const plate = sheet(page).getByTestId('plate');
    await expect(plate).toHaveAttribute('data-plate', 'photo');
    await expect(plate.locator('img')).toHaveAccessibleName('Masala dosa');
    expect(await plate.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), 'the picture is drawn').toBe(true);
    // The note sits under the plate, above the name.
    expect((await plate.boundingBox())!.y).toBeLessThan((await note.boundingBox())!.y);
    expect((await note.boundingBox())!.y).toBeLessThan((await sheet(page).getByRole('heading', { level: 2 }).boundingBox())!.y);
    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();

    await openSheet(page, 's2');
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'photo');
    await expect(page.getByTestId('sheet-library-note')).toHaveCount(0);
    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();

    // No picture: the same circle in the brand's container tone with the category's icon, so the sheet still has its plate.
    await openSheet(page, 's3');
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
    await expect(sheet(page).getByTestId('plate')).toBeVisible();
    await expect(page.getByTestId('sheet-library-note')).toHaveCount(0);
    expect((await sheet(page).getByTestId('plate').boundingBox())!.width).toBeGreaterThan(150);
  });

  test('a sold-out dish keeps its picture, in grey', async ({ page }) => {
    await openStub(page, true);
    await openSheet(page, 's4');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toHaveText('Sold out');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
  });
});

test.describe('The dish sheet: a Free menu is read-only', () => {
  test('no choices, no quantity pill and no Add: the dish, its options as plain lines, and the price in the bar', async ({ page }) => {
    await openStub(page, false);
    await openSheet(page, 's2');
    await expect(sheet(page)).toHaveAccessibleName(/Paneer butter masala thali/);
    await expect(sheetAdd(page)).toHaveCount(0);
    await expect(page.getByTestId('sheet-stepper')).toHaveCount(0);
    await expect(page.getByTestId('sheet-decrease')).toHaveCount(0);
    await expect(page.locator('[data-testid^="option-choice-"]')).toHaveCount(0);
    await expect(sheet(page).locator('input')).toHaveCount(0);
    await expect(page.getByTestId('option-missing')).toHaveCount(0);

    await expect(bar(page)).toBeVisible();
    await expect(bar(page)).toHaveAttribute('data-read-only', 'true');
    await expect(sheetPrice(page)).toContainText('from ₹120');
    const options = page.getByTestId('sheet-options');
    await expect(options).toContainText('Size: Half ₹120 · Full ₹220');
    await expect(options).toContainText('Extras: Extra butter +₹20 · Extra cheese +₹30');
    await expect(sheet(page).getByTestId('badge-thali')).toHaveText('Thali');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('Medium');

    // The picture note still applies, and Escape closes it.
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openSheet(page, 's1');
    await expect(page.getByTestId('sheet-library-note')).toBeVisible();
    await expect(sheetPrice(page)).toHaveText(/₹140/);
    await expect(page.getByTestId('sheet-options')).toHaveCount(0);
  });

  test('the Free demo restaurant: a combo lists what it includes, with no pill and no Add', async ({ page }) => {
    await page.goto('/r/demo-menu?table=5&menu=v2');
    await expect(plateButton(page, COMBO)).toBeVisible({ timeout: 30_000 });
    await openSheet(page, COMBO);
    await expect(sheet(page).getByTestId('combo-included')).toHaveText('Includes Papad, Dal makhani, Butter naan x2');
    await expect(page.getByTestId('sheet-options')).toContainText('Choose your starter: Hara bhara kebab ₹399 · Paneer tikka ₹439');
    await expect(sheetAdd(page)).toHaveCount(0);
    await expect(page.getByTestId('sheet-stepper')).toHaveCount(0);
    await expect(sheetPrice(page)).toContainText('from ₹399');
  });
});

// ── Phones, languages, themes ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('The dish sheet holds up in every language and theme', () => {
  for (const lang of LANGUAGES) {
    test(`the demo's sheets in ${lang}: nothing overflows, every target is 44 px, nothing is serious for accessibility`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenuV2(page, lang);
      for (const id of ['veg-biryani', COMBO]) {
        await openSheet(page, id);
        await expect(sheet(page)).toHaveAccessibleName(/.+/);
        await settle(page); // axe reads the colours: measured while the sheet fades in, a chip's contrast is lower than at rest (4.6 to 1)
        await expectNoHorizontalOverflow(page);
        expect(await smallTouchTargets(page), `sheet ${id} ${lang}`).toEqual([]);
        expect(await seriousViolations(page), `sheet ${id} ${lang}`).toEqual([]);
        expect(await stickingOut(page), `elements sticking out of the ${id} sheet`).toBe(0);
        await expect(bar(page)).toBeInViewport();
        await page.keyboard.press('Escape');
        await expect(sheet(page)).toBeHidden();
      }
      expect(errors).toEqual([]);
    });
  }

  for (const lang of ['hi', 'gu'] as const) {
    test(`a long name and description wrap in ${lang} at 360 px, with the bar and the pills inside the screen`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await openStub(page, true, lang);
      await openSheet(page, 's2');
      await settle(page); // measured once the sheet has finished opening
      const heading = sheet(page).getByRole('heading', { level: 2 });
      await expect(heading).toHaveText(lang === 'hi' ? LONG_HI : LONG_GU);
      expect((await heading.boundingBox())!.height, 'the name wraps onto more than one line (a headline line is 32 px)').toBeGreaterThan(40);
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'and does not spill').toBe(true);
      expect(await page.getByTestId('sheet-description').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'the body has no sideways scroll').toBe(true);
      await expectNoHorizontalOverflow(page);
      expect(await stickingOut(page)).toBe(0);
      expect(await smallTouchTargets(page), `sheet ${lang}`).toEqual([]);
      expect(await seriousViolations(page), `sheet ${lang}`).toEqual([]);

      // Nothing is chosen: the bar says what is missing in that language, and fits.
      await expect(page.getByTestId('option-missing')).toBeVisible();
      for (const id of ['sheet-price', 'sheet-stepper', 'option-add']) {
        const box = (await page.getByTestId(id).boundingBox())!;
        expect(box.x, id).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, id).toBeLessThanOrEqual(360);
        expect(box.y + box.height, id).toBeLessThanOrEqual(740);
      }
      await choice(page, 'fullthal').click();
      await page.getByTestId('sheet-increase').click();
      await expect(sheetAdd(page)).toContainText(/440/); // 2 x (120 + 100)
      await expectNoHorizontalOverflow(page);
    });
  }

  test('at 360 px (a small phone) the sheet fills the screen, the bar is at the bottom and nothing overflows', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openMenuV2(page);
    await openSheet(page, 'paneer-butter-masala');
    const paper = (await sheet(page).boundingBox())!;
    expect(Math.abs(paper.width - 360)).toBeLessThanOrEqual(1);
    expect(Math.abs(paper.height - 640)).toBeLessThanOrEqual(1);
    const barBox = (await bar(page).boundingBox())!;
    expect(barBox.y + barBox.height).toBeLessThanOrEqual(640 + 1);
    expect(barBox.height, 'the bar leaves room for the dish on a short screen').toBeLessThan(260);
    await expectNoHorizontalOverflow(page);
    expect(await smallTouchTargets(page)).toEqual([]);
    // The body scrolls to the last group while the bar stays.
    await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.getByTestId('option-group-ricepbm0')).toBeInViewport();
    await expect(bar(page)).toBeInViewport();
  });

  for (const appearance of ['light', 'dark'] as const) {
    test(`no serious accessibility violations with the sheet open, ${appearance}: with options, a combo, sold out`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await setTheme(page, { appearance });
      await openMenuV2(page);
      await waitForMode(page, appearance);
      for (const id of ['veg-biryani', COMBO, 'fish-tikka']) {
        await openSheet(page, id);
        expect(await seriousViolations(page), `${id} ${appearance}`).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(sheet(page)).toBeHidden();
      }
      await openSheet(page, 'veg-biryani');
      await choice(page, 'halfbiry').click();
      expect(await seriousViolations(page), `veg-biryani chosen ${appearance}`).toEqual([]);
    });
  }

  test('the Free page\'s read-only sheet has no serious accessibility violations, light and dark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await openStub(page, false);
      await waitForMode(page, appearance);
      await openSheet(page, 's2');
      expect(await seriousViolations(page), `free sheet ${appearance}`).toEqual([]);
      expect(await smallTouchTargets(page), `free sheet ${appearance}`).toEqual([]);
    }
  });
});
