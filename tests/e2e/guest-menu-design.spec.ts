// The guest menu: each category is its own rounded card (name on the left, how many dishes on the right), the dishes are flat rows inside it,
// a dish with a photo shows it as a square at the right and opens it large when tapped, and a dish without a photo simply has no photo slot.
// The menu is stubbed (the entry lookup and the three menu calls), so no restaurant's data is needed; the photos are the app's own logo files.
// Every dish carries `options` and `badges` (empty arrays when it has none), as the server sends them. Two dishes in a third category have sizes and
// extras: on the Free page they are listed as plain text, and where a guest can order, their Add opens the option sheet.
// The offers are answered by the test too, in the shape the live server sends them (`guest_offers`): the chips on both pages, and the cart's bill and order call.
import { test, expect, type Page, type Request } from '@playwright/test';
import { expectNoHorizontalOverflow, seriousViolations, settle } from './helpers/app';

const PHOTO = '/brand/restonu-logo.png';
const text = (en: string) => ({ en });

function dish(id: string, categoryId: string, name: string, over: Record<string, unknown> = {}) {
  return { id, categoryId, name: text(name), description: text(`${name}, made fresh`), price: 120, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, spiceLevel: 1, prepMinutes: 10, ...over };
}
const option = (id: string, name: string, delta: number) => ({ id, name: text(name), delta, available: true });
const SIZE = [{ id: 'sizebiry', name: text('Size'), kind: 'single', min: 1, max: 1, choices: [option('halfbiry', 'Half', 0), option('fullbiry', 'Full', 100)] }];
const EXTRAS = [{ id: 'extrnaan', name: text('Extras'), kind: 'multi', min: 0, max: 2, choices: [option('butrnaan', 'Extra butter', 20), option('chesnaan', 'Extra cheese', 30)] }];
const MENU = [
  { id: 'c1', name: text('Starters'), sortOrder: 1, items: [dish('d1', 'c1', 'Paneer tikka', { imageUrl: PHOTO, isPopular: true }), dish('d2', 'c1', 'Corn chaat'), dish('d3', 'c1', 'Samosa', { imageUrl: PHOTO, isAvailable: false })] },
  { id: 'c2', name: text('Drinks'), sortOrder: 2, items: [dish('d4', 'c2', 'Masala chai', { imageUrl: PHOTO })] },
  // Half is the dish's price (120), Full adds 100. The naan has optional extras only, so its price stays 70 with no "from".
  { id: 'c3', name: text('Mains'), sortOrder: 3, items: [dish('d5', 'c3', 'Veg biryani', { imageUrl: PHOTO, options: SIZE, badges: ['best_seller'] }), dish('d6', 'c3', 'Garlic naan', { price: 70, options: EXTRAS })] },
];

/** An offer the way `guest_offers` sends it. */
function offer(code: string, title: string, over: Record<string, unknown> = {}) {
  return { code, title: text(title), description: text(`${title}, as the owner wrote it`), percentOff: 10, minSubtotal: 0, maxDiscount: null, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, createdAt: '2026-12-01T00:00:00Z', ...over };
}
const buyGet = (code: string, title: string, buyQty: number, getQty: number, percentOff: number, scope: unknown, over: Record<string, unknown> = {}) =>
  offer(code, title, { kind: 'buy_get', buyQty, getQty, percentOff, scope, autoApply: true, ...over });

/** What the stubbed server answers to an rpc call: a body, or a function of the request (which can also record it). */
async function answerRpc(page: Page, name: string, body: unknown | ((request: Request) => unknown)) {
  const cors = (request: Request) => ({
    'access-control-allow-origin': '*',
    'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
    'access-control-allow-methods': '*',
  });
  await page.route(`**/rest/v1/rpc/${name}**`, (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors(request) });
    const answer = typeof body === 'function' ? (body as (r: Request) => unknown)(request) : body;
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors(request), body: JSON.stringify(answer) });
  });
}

/** A restaurant whose entry and menu are answered by the test. `ordering` false is a Free-plan page (the menu and nothing else). */
async function stubMenu(page: Page, ordering: boolean, offers: unknown[] = []) {
  const restaurant = { id: 'r1', slug: 'design-test', name: 'Design Test', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en'], brandSeed: null, plan: ordering ? 'pro' : 'free', features: { ordering } };
  await answerRpc(page, 'guest_entry', { status: 'ok', restaurant, table: ordering ? { id: 't1', number: 4, isParcel: false } : null });
  await answerRpc(page, 'guest_menu', MENU);
  await answerRpc(page, 'guest_offers', offers);
}

const open = async (page: Page, ordering: boolean, offers: unknown[] = []) => {
  await stubMenu(page, ordering, offers);
  // This file is the legacy V1 contract. Keep it explicit now that V2 is the
  // product default, so it also proves the documented rollback remains usable.
  await page.goto(ordering ? '/r/design-test/menu?table=4&menu=v1' : '/r/design-test/menu?menu=v1');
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

  test('on a menu nobody can order from, the sizes and extras of a dish are listed as plain text with their prices, and its tag shows', async ({ page }) => {
    await open(page, false);
    const row = page.getByTestId('dish-d5');
    await expect(row.getByTestId('dish-price')).toHaveText('from ₹120');
    await expect(page.getByTestId('dish-options-d5')).toContainText('Size: Half ₹120 · Full ₹220');
    await expect(page.getByTestId('dish-options-d6')).toContainText('Extras: Extra butter +₹20 · Extra cheese +₹30');
    await expect(row.getByTestId('badge-best_seller')).toHaveText('Best seller');
    // Extras alone do not decide the price, so there is no "from".
    await expect(page.getByTestId('dish-d6').getByTestId('dish-price')).toHaveText('₹70');
    // Nobody can order here: no Add button, and nothing that says "customisable".
    await expect(row.getByTestId('add')).toHaveCount(0);
    await expect(row.getByTestId('customisable')).toHaveCount(0);
    // The photo dialog lists them too.
    await page.getByTestId('dish-photo-d5').click();
    const dialog = page.getByRole('dialog', { name: 'Veg biryani' });
    await expect(dialog.getByTestId('dish-photo-options-d5')).toContainText('Size: Half ₹120 · Full ₹220');
    await expect(dialog).toContainText('from ₹120');
    await page.getByTestId('photo-close').click();
    await expect(dialog).toHaveCount(0);
  });

  test('where a guest can order, a dish with sizes says so, and its Add opens the option sheet instead of adding', async ({ page }) => {
    await open(page, true);
    const row = page.getByTestId('dish-d5');
    await expect(row.getByTestId('customisable')).toBeVisible();
    // The plain-text list is for the menu nobody can order from; here the sheet does that job.
    await expect(page.getByTestId('dish-options-d5')).toHaveCount(0);
    await row.getByTestId('add').click();
    const sheet = page.getByTestId('option-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Customise Veg biryani');
    await expect(row.getByTestId('quantity')).toHaveCount(0);
    await expect(page.getByTestId('option-add')).toBeDisabled();
    await page.getByTestId('option-choice-fullbiry').click();
    await expect(page.getByTestId('option-add')).toContainText('₹220');
    await page.getByTestId('option-add').click();
    await expect(sheet).toBeHidden();
    await expect(row.getByTestId('quantity')).toHaveText('1');
    // A dish without options is still added at once.
    await page.getByTestId('dish-d2').getByTestId('add').click();
    await expect(page.getByTestId('dish-d2').getByTestId('quantity')).toHaveText('1');
  });
});

// ── Offers ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The chips say what each offer does from its FIELDS (kind, quantities, percent, minimum, cap, what it counts); an offer that applies by itself shows no code,
// one the guest types does. The same chips are on the Free page and on the ordering menu.
const LIVE_OFFERS = [
  // Buy 1 get 1 free on a category, and half price on one dish; both apply by themselves.
  buyGet('STARTERS11', 'Starters: buy 1 get 1', 1, 1, 100, { type: 'category', categoryId: 'c1' }),
  buyGet('CHAI50', 'Chai at half price', 1, 1, 50, { type: 'items', itemIds: ['d4'] }),
  // Buy 2 get 1 free on anything, from an order of 300.
  buyGet('THREEFOR2', 'Buy 2 get 1', 2, 1, 100, { type: 'all' }, { minSubtotal: 300 }),
  // A code the guest types: 10% off from 500, at most 150.
  offer('BIG10', '10% off big orders', { percentOff: 10, minSubtotal: 500, maxDiscount: 150 }),
];

test.describe('guest menu: offers', () => {
  for (const ordering of [false, true]) {
    test(`${ordering ? 'the ordering menu' : 'the Free page'} shows one chip per live offer, in words built from its fields`, async ({ page }) => {
      await open(page, ordering, LIVE_OFFERS);
      await expect(page.getByTestId('offers').locator('li')).toHaveCount(4);

      const starters = page.getByTestId('offer-chip-STARTERS11');
      await expect(starters.getByTestId('offer-headline')).toHaveText('Buy 1 Get 1 free');
      await expect(starters.getByTestId('offer-details')).toHaveText('On Starters');
      await expect(starters.getByTestId('offer-typed-code')).toHaveCount(0);

      const chai = page.getByTestId('offer-chip-CHAI50');
      await expect(chai.getByTestId('offer-headline')).toHaveText('Buy 1 get 1 at 50% off');
      await expect(chai.getByTestId('offer-details')).toHaveText('On Masala chai');

      const anything = page.getByTestId('offer-chip-THREEFOR2');
      await expect(anything.getByTestId('offer-headline')).toHaveText('Buy 2 Get 1 free');
      await expect(anything.getByTestId('offer-details')).toHaveText('On any dish · On orders of ₹300 or more');

      const typed = page.getByTestId('offer-chip-BIG10');
      await expect(typed.getByTestId('offer-headline')).toHaveText('10% off on ₹500 or more');
      await expect(typed.getByTestId('offer-details')).toHaveText('Up to ₹150 off');
      await expect(typed.getByTestId('offer-typed-code')).toHaveText('Code BIG10');

      // An offer that applies by itself has no code to show; the owner's title is kept for screen readers, not drawn.
      await expect(page.getByTestId('offers')).not.toContainText('STARTERS11');
      await expect(starters.locator('.sr-only')).toHaveText('Offer: Starters: buy 1 get 1');
    });
  }

  test('a menu with no live offers shows no strip at all', async ({ page }) => {
    await open(page, true, []);
    await expect(page.getByTestId('offers')).toHaveCount(0);
  });

  for (const ordering of [false, true]) {
    test(`on a phone the chips of ${ordering ? 'the ordering menu' : 'the Free page'} wrap, nothing overflows and nothing is serious for accessibility`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await open(page, ordering, LIVE_OFFERS);
      await expect(page.getByTestId('offer-chip-BIG10')).toBeVisible();
      await expectNoHorizontalOverflow(page);
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test('the cart prices the live offers: one applies by itself, the order sends no code for it, and a typed code is sent only when the guest typed it', async ({ page }) => {
    const sent: Record<string, unknown>[] = [];
    await answerRpc(page, 'place_order', (request: Request) => {
      sent.push(request.postDataJSON());
      return { ok: false, reason: 'rejected' };
    });
    await open(page, true, [...LIVE_OFFERS, offer('SAVE10', '10% off', { percentOff: 10, minSubtotal: 200 })]);
    await page.getByTestId('dish-d1').getByTestId('add').click(); // Paneer tikka, 120, in Starters
    const bar = page.getByTestId('sticky-cart');
    if (await bar.isVisible()) await bar.click();
    else await page.getByTestId('panel-checkout').click();
    await page.waitForURL('**/r/design-test/cart');
    await expect(page.getByTestId('cart-lines')).toBeVisible();

    // One starter: the next one is free, and the nudge names the category the offer counts.
    await expect(page.getByTestId('offer-nudge')).toContainText('Add 1 more from Starters to get 1 free');
    await expect(page.getByTestId('offer-applied')).toHaveCount(0);

    await page.getByTestId('line-d1').getByTestId('increase').click();
    await expect(page.getByTestId('offer-nudge')).toHaveCount(0);
    const applied = page.getByTestId('offer-applied');
    await expect(applied).toContainText('Offer applied: Starters: buy 1 get 1');
    await expect(applied.getByTestId('discount')).toHaveText('−₹120');
    await expect(page.getByTestId('subtotal')).toHaveText('₹240');
    await expect(page.getByTestId('tax')).toHaveText('₹6'); // 5% of the 120 that is left
    await expect(page.getByTestId('total')).toHaveText('₹126');
    await expect(page.getByTestId('cart-summary')).not.toContainText('STARTERS11');

    // Placing it: the automatic offer is the server's to choose, so no code is sent.
    await page.getByTestId('place-order').click();
    await expect(page.getByTestId('place-error')).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(sent[0]!.p_promo).toBeNull();
    expect(sent[0]!.p_lines).toEqual([{ itemId: 'd1', quantity: 2 }]);

    // A code the guest types goes with the order, even when the automatic offer is the better one (the server picks the larger discount).
    await page.getByRole('textbox', { name: 'Promo code' }).fill('save10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-applied')).toContainText('SAVE10 applied');
    await expect(page.getByTestId('promo-not-used')).toBeVisible();
    await expect(applied).toContainText('Offer applied: Starters: buy 1 get 1');
    await page.getByTestId('place-order').click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1]!.p_promo).toBe('SAVE10');

    // A code that gives nothing on this order stops the order before it is sent.
    await page.getByRole('button', { name: 'Remove code' }).click();
    await page.getByRole('textbox', { name: 'Promo code' }).fill('BIG10');
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByTestId('promo-rejected')).toContainText('Code BIG10');
    await expect(page.getByTestId('promo-min')).toContainText('Add ₹260 more to use this code');
    await expect(page.getByTestId('place-order')).toBeDisabled();
    expect(sent).toHaveLength(2);
  });
});
