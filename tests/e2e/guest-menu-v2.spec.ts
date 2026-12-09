// The new guest menu PAGE (docs/menu/guest-v2-spec.md, section 3 items 1 to 7, 9 and 10, and section 4), drawn when the address says `?menu=v2` (remembered in
// localStorage `rm:menu-version`): the top bar and its menu, the offer line and its sheet, search, the sticky band of category icon tabs, the diet tabs, the sections
// and the grid, the dish card (tile, plate, price, tag, sold out, combo, quick add against the sheet) and the foot note; the same page on a Free menu without "+".
// The dish SHEET itself is another lane's (tests/e2e/guest-dish-sheet-v2.spec.ts); here it is only opened and closed, through `option-sheet`, `option-choice-*`,
// `option-add` and `photo-close`.
// Two kinds of restaurant: the demo restaurant (served from built-in data: sold-out dish, a size, extras, a thali, a combo, two offers, no pictures) and a restaurant whose
// menu this test answers itself (the live adapter over stubbed calls, as guest-menu-design.spec.ts does) where the data must be exactly right: pictures, a library
// picture, a Free plan, names much longer in Hindi and Gujarati.
import { test, expect, type Locator, type Page, type Request } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';

const dish = (page: Page, id: string) => page.getByTestId(`dish-${id}`);
const plateButton = (page: Page, id: string) => page.getByTestId(`dish-photo-${id}`);
const tile = (page: Page, id: string) => page.getByTestId(`dish-tile-${id}`);
const band = (page: Page) => page.getByTestId('category-band');
const tab = (page: Page, id: string) => page.getByTestId(`category-${id}`);
const sheet = (page: Page) => page.getByTestId('option-sheet');
const searchBox = (page: Page) => page.locator('[role="search"] input');

// Every test starts on a phone, whatever project runs it (the sticky cart bar, the docked order panel and the grid depend on the width); the tests about wider windows set their own.
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
});

/** Remembers the new menu before the page boots, the way an earlier `?menu=v2` visit does (the entry page drops the query when it sends a guest on to /menu). */
async function chooseV2(page: Page) {
  await page.addInitScript(() => {
    try {
      window.localStorage.setItem('rm:menu-version', 'v2');
    } catch {
      /* blocked storage */
    }
  });
}

/** The demo restaurant's new menu, at a table. */
async function openDemo(page: Page, query = '?table=5') {
  await chooseV2(page);
  await page.goto(`/r/demo${query}`);
  await page.waitForURL('**/r/demo/menu');
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await expect(dish(page, 'paneer-tikka')).toBeVisible();
  await settle(page);
}

/** Closes the sheet the way a guest does by mistake (the back arrow). */
async function closeSheet(page: Page) {
  await page.getByTestId('photo-close').click();
  await expect(sheet(page)).toHaveCount(0);
}

/** Taps a point of a locator's box (a card's name is under the card's one button, so a click on the name itself would be "intercepted" by that button: which is the point). */
async function tapAt(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded(); // a mouse click at a box that is below the window's edge hits nothing
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// ── A restaurant the test answers for ───────────────────────────────────────────────────────────────────────────────────────────────

const text = (en: string, hi?: string, gu?: string) => ({ en, ...(hi ? { hi } : {}), ...(gu ? { gu } : {}) });
const OWN_PHOTO = '/brand/restonu-logo.png';
const LIBRARY_PHOTO = '/food-library/masala_dosa.webp';

function stubDish(id: string, categoryId: string, name: ReturnType<typeof text>, over: Record<string, unknown> = {}) {
  return { id, categoryId, name, description: text(`${name.en}, made fresh`), price: 120, options: [], badges: [], imageUrl: null, dietary: 'veg', isAvailable: true, isPopular: false, spiceLevel: 1, prepMinutes: 10, ...over };
}
const option = (id: string, name: string, delta: number) => ({ id, name: text(name), delta, available: true });
const SIZE = [{ id: 'sizebiry', name: text('Size'), kind: 'single', min: 1, max: 1, choices: [option('halfbiry', 'Half', 0), option('fullbiry', 'Full', 100)] }];
const EXTRAS = [{ id: 'extrnaan', name: text('Extras'), kind: 'multi', min: 0, max: 2, choices: [option('butrnaan', 'Extra butter', 20), option('chesnaan', 'Extra cheese', 30)] }];

/** Starters (a library picture, an own photo, no picture, a sold-out dish with its photo), Drinks (own photo, none), Mains (a size and extras). */
const MENU = [
  {
    id: 'c1',
    name: text('Starters'),
    sortOrder: 1,
    items: [
      stubDish('d1', 'c1', text('Paneer tikka'), { price: 260, imageUrl: LIBRARY_PHOTO, isPopular: true, badges: ['best_seller'] }),
      stubDish('d2', 'c1', text('Corn chaat')),
      stubDish('d3', 'c1', text('Samosa'), { imageUrl: OWN_PHOTO, isAvailable: false }),
      stubDish('d4', 'c1', text('Chicken lollipop'), { dietary: 'non_veg' }),
    ],
  },
  { id: 'c2', name: text('Drinks'), sortOrder: 2, items: [stubDish('d5', 'c2', text('Masala chai'), { imageUrl: OWN_PHOTO, isPopular: true }), stubDish('d6', 'c2', text('Sweet lassi'), { dietary: 'veg' })] },
  { id: 'c3', name: text('Mains'), sortOrder: 3, items: [stubDish('d7', 'c3', text('Veg biryani'), { imageUrl: OWN_PHOTO, options: SIZE }), stubDish('d8', 'c3', text('Garlic naan'), { price: 70, options: EXTRAS })] },
];

/** Names much longer than the English ones, in the two scripts that run 30 to 100 percent longer. */
const LONG_EN = 'Chef special hand rolled paneer and spinach stuffed tandoori kulcha with white butter';
const LONG_HI = 'शेफ़ की ख़ास हाथ से बेली हुई पनीर और पालक भरी तंदूरी कुलचा सफ़ेद मक्खन के साथ';
const LONG_GU = 'શેફની ખાસ હાથથી વણેલી પનીર અને પાલક ભરેલી તંદૂરી કુલચા સફેદ માખણ સાથે';
const MENU_LONG = [
  {
    id: 'c1',
    name: text('Starters and small plates from the tandoor', 'तंदूर से स्टार्टर्स और छोटी प्लेटें', 'તંદૂરમાંથી સ્ટાર્ટર્સ અને નાની પ્લેટો'),
    sortOrder: 1,
    items: [stubDish('d1', 'c1', text(LONG_EN, LONG_HI, LONG_GU), { price: 260 }), stubDish('d2', 'c1', text('Corn chaat', 'कॉर्न चाट', 'કોર્ન ચાટ'))],
  },
  { id: 'c2', name: text('Drinks'), sortOrder: 2, items: [stubDish('d3', 'c2', text('Masala chai', 'मसाला चाय', 'મસાલા ચા'))] },
];

/** An offer the way `guest_offers` sends it. */
function offer(code: string, title: string, over: Record<string, unknown> = {}) {
  return { code, title: text(title), description: text(title), percentOff: 10, minSubtotal: 0, maxDiscount: null, kind: 'percent', buyQty: null, getQty: null, scope: { type: 'all' }, autoApply: false, createdAt: '2026-12-01T00:00:00Z', ...over };
}

async function answerRpc(page: Page, name: string, body: unknown) {
  await page.route(`**/rest/v1/rpc/${name}**`, (route) => {
    const request: Request = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
}

/** A restaurant whose entry and menu are answered by the test. `ordering` false is a Free-plan page (the menu and nothing else). */
async function openStub(page: Page, opts: { ordering?: boolean; menu?: unknown; offers?: unknown[]; lang?: Lang } = {}) {
  const { ordering = true, menu = MENU, offers = [], lang = 'en' } = opts;
  const restaurant = { id: 'r1', slug: 'v2-test', name: 'V2 Test Kitchen', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en', 'hi', 'gu'], brandSeed: null, plan: ordering ? 'pro' : 'free', features: { ordering } };
  await answerRpc(page, 'guest_entry', { status: 'ok', restaurant, table: ordering ? { id: 't1', number: 4, isParcel: false } : null });
  await answerRpc(page, 'guest_menu', menu);
  await answerRpc(page, 'guest_offers', offers);
  await chooseV2(page);
  await page.goto(`/r/v2-test/menu?${ordering ? 'table=4&' : ''}lang=${lang}`);
  await expect(page.getByTestId('menu-v2')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('category-section-c1')).toBeVisible();
  await settle(page);
}

// ── Which menu ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the flag', () => {
  test('the current menu is the default; ?menu=v2 shows the new one and is remembered; ?menu=v1 brings the current one back', async ({ page }) => {
    await page.goto('/r/demo?table=5');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('category-nav')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);

    await page.goto('/r/demo/menu?menu=v2');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('category-nav')).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version'))).toBe('v2');

    // The address is gone, the choice is not.
    await page.goto('/r/demo/menu');
    await expect(page.getByTestId('menu-v2')).toBeVisible();

    await page.goto('/r/demo/menu?menu=v1');
    await expect(page.getByTestId('category-nav')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version'))).toBe('v1');
  });

  test('the Free menu-only page has the same switch', async ({ page }) => {
    await page.goto('/r/demo-menu?table=5');
    await page.waitForURL('**/r/demo-menu/menu');
    await expect(page.getByTestId('menu-only-header')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);

    await page.goto('/r/demo-menu/menu?menu=v2');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('menu-only-header')).toHaveCount(0);
  });

  test('a value that is neither v1 nor v2 changes nothing', async ({ page }) => {
    await page.goto('/r/demo/menu?menu=v3');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('category-nav')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);
  });
});

// ── The page, top to bottom ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the page', () => {
  test('from the top: the bar with the restaurant, its table and three buttons, the offer line, search, the band, the diet tabs, then Popular and the categories', async ({ page }) => {
    await openDemo(page);
    const bar = page.getByTestId('menu-top-bar');
    await expect(bar.getByRole('heading', { level: 1 })).toHaveText('Spice Route Kitchen');
    await expect(page.getByTestId('table-badge')).toHaveText('Table 5');
    await expect(page.getByTestId('call-waiter')).toBeVisible();
    await expect(page.getByTestId('my-orders-link')).toHaveAccessibleName('My orders');
    await expect(page.getByTestId('more-menu')).toHaveAccessibleName('More options');
    await expect(page.getByTestId('offers')).toBeVisible();
    await expect(searchBox(page)).toBeVisible();
    await expect(band(page)).toBeVisible();
    await expect(page.getByTestId('diet-filters')).toBeVisible();

    // The order on the page is the order on the screen.
    const y = async (id: string) => (await page.getByTestId(id).boundingBox())!.y;
    const order = [await y('menu-top-bar'), await y('offers'), await y('category-band'), await y('diet-filters'), await y('popular'), await y('category-section-cat-starters')];
    expect(order, 'bar, offers, band, diet tabs, Popular, then the first category').toEqual([...order].sort((a, b) => a - b));
    expect((await searchBox(page).boundingBox())!.y).toBeGreaterThan(await y('offers'));
    expect((await searchBox(page).boundingBox())!.y).toBeLessThan(await y('category-band'));

    // The categories, in the menu's order, one tab and one section each.
    for (const id of ['cat-starters', 'cat-mains', 'cat-breads', 'cat-desserts', 'cat-drinks']) {
      await expect(tab(page, id)).toBeVisible();
      await expect(page.getByTestId(`category-section-${id}`)).toBeAttached();
    }
    await expect(page.getByTestId('category-count-cat-starters')).toHaveText('5 dishes');
    await expect(page.getByRole('heading', { level: 2, name: 'Starters' })).toBeVisible();
  });

  test('on a 375 x 812 phone the first screen already shows the first row of dishes, tile, name and the way to add it', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openDemo(page);
    // The Popular section comes first, with Paneer tikka in it.
    const popularTile = (await page.getByTestId('popular-tile-paneer-tikka').boundingBox())!;
    expect(popularTile.y, 'the top of the first tile is on the first screen').toBeLessThan(812 - 200);
    expect(popularTile.y + popularTile.height, 'and the whole tile').toBeLessThanOrEqual(812);
    const add = (await page.getByTestId('popular-paneer-tikka').getByTestId('add').boundingBox())!;
    expect(add.y + add.height, 'and the round plus under it').toBeLessThanOrEqual(812);
  });

  test('the band, the tiles and the plates are the one strong colour: the band and the tiles are the same brand role, the chosen tab is the circle inverted', async ({ page }) => {
    await openDemo(page);
    const colours = await page.evaluate(() => {
      const css = (el: Element | null) => (el ? getComputedStyle(el) : null);
      const bandBox = document.querySelector('[data-testid="category-band"] > div');
      const firstTile = document.querySelector('[data-testid="dish-tile-paneer-tikka"]');
      const active = document.querySelector('[data-category-active="true"] button > span');
      const idle = document.querySelectorAll('[data-testid="category-band"] button > span:first-child')[1];
      return {
        band: css(bandBox)?.backgroundColor,
        bandText: css(bandBox)?.color,
        tile: css(firstTile)?.backgroundColor,
        page: css(document.body)?.backgroundColor,
        activeFill: css(active)?.backgroundColor,
        idleFill: css(idle)?.backgroundColor,
        circle: active ? { w: active.getBoundingClientRect().width, h: active.getBoundingClientRect().height } : null,
      };
    });
    expect(colours.tile, 'the tile is the band\'s colour').toBe(colours.band);
    expect(colours.tile).not.toBe(colours.page);
    expect(colours.activeFill, 'the chosen tab is an on-primary circle').toBe(colours.bandText);
    expect(colours.idleFill, 'the others have no circle').toBe('rgba(0, 0, 0, 0)');
    expect(colours.circle, 'the circle is 56 px').toEqual({ w: 56, h: 56 });
  });

  test('every plate of a menu with no pictures is the same circle with its category\'s icon', async ({ page }) => {
    await openDemo(page);
    const plates = page.locator('[data-testid="dish-paneer-tikka"] [data-testid="plate"], [data-testid^="dish-"] [data-testid="plate"]');
    const count = await plates.count();
    expect(count).toBeGreaterThan(10);
    for (let i = 0; i < count; i += 1) await expect(plates.nth(i)).toHaveAttribute('data-plate', 'icon');
    // Square, and round.
    const shape = await plates.first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) };
    });
    expect(shape.w).toBe(shape.h);
    expect(shape.radius).toBeGreaterThanOrEqual(shape.w / 2);
    // The category's icon is in it: bread has its own, the rest of the demo's categories use the default plate and cutlery.
    await expect(page.getByTestId('dish-butter-naan').getByTestId('plate')).toContainText('bakery_dining');
    await expect(page.getByTestId('dish-gulab-jamun').getByTestId('plate')).toContainText('icecream');
  });

  test('plates with pictures show the picture in the circle; a picture that cannot load falls back to the icon', async ({ page }) => {
    await openStub(page);
    const photo = page.getByTestId('dish-d1').getByTestId('plate');
    await expect(photo).toHaveAttribute('data-plate', 'photo');
    await expect.poll(() => photo.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { message: 'the library picture is drawn' }).toBe(true);
    await expect(page.getByTestId('dish-d2').getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
    const sizes = await page.getByTestId('dish-d1').getByTestId('plate').boundingBox();
    expect(Math.abs(sizes!.width - sizes!.height), 'a fixed square, so nothing moves when the picture arrives').toBeLessThanOrEqual(1);
  });

  test('a price, "from" for a required size, is on the tile; extras alone do not make it "from"', async ({ page }) => {
    await openDemo(page);
    await expect(dish(page, 'paneer-tikka').getByTestId('dish-price')).toHaveText('₹260');
    await expect(dish(page, 'veg-biryani').getByTestId('dish-price')).toHaveText('from ₹250');
    await expect(dish(page, 'garlic-naan').getByTestId('dish-price')).toHaveText('₹70');
    // The price is on the tile, at its top right, and the plate is under it.
    const priceBox = (await dish(page, 'paneer-tikka').getByTestId('dish-price').boundingBox())!;
    const tileBox = (await tile(page, 'paneer-tikka').boundingBox())!;
    const plateBox = (await dish(page, 'paneer-tikka').getByTestId('plate').boundingBox())!;
    expect(priceBox.x + priceBox.width).toBeGreaterThan(tileBox.x + tileBox.width - 20);
    expect(priceBox.y + priceBox.height).toBeLessThanOrEqual(plateBox.y);
    expect(priceBox.y).toBeLessThan(tileBox.y + 24);
  });

  test('the first tag and the veg mark are on the tile; a dish with a combo tag says so', async ({ page }) => {
    await openDemo(page);
    await expect(dish(page, 'paneer-tikka').getByTestId('badge-popular')).toHaveText('Popular');
    await expect(dish(page, 'hara-bhara-kebab').getByTestId('badge-chef_special')).toHaveText("Chef's special");
    await expect(dish(page, 'paneer-tikka').locator('[data-dietary="veg"]')).toBeVisible();
    await expect(dish(page, 'chicken-tikka').locator('[data-dietary="non_veg"]')).toBeVisible();
    await expect(dish(page, 'egg-bhurji').locator('[data-dietary="egg"]')).toBeVisible();
    await expect(dish(page, 'lunch-combo').getByTestId('badge-combo')).toHaveText('Combo');
  });

  test('a combo says what it includes where its description would be', async ({ page }) => {
    await openDemo(page);
    const combo = dish(page, 'lunch-combo');
    await expect(combo.getByTestId('combo-includes')).toContainText('Includes');
    await expect(combo.getByTestId('combo-includes')).toContainText('Dal makhani');
  });

  test('Popular is the first section when there are popular dishes, and it goes away while searching or filtering', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('popular')).toBeVisible();
    await expect(page.getByTestId('popular-paneer-tikka')).toBeVisible();
    await expect(page.getByTestId('popular-chicken-tikka')).toBeVisible();
    // The same dish is also in its own category, and the ids stay unique.
    await expect(dish(page, 'paneer-tikka')).toHaveCount(1);
    await searchBox(page).fill('paneer');
    await expect(page.getByTestId('popular')).toHaveCount(0);
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await searchBox(page).fill('');
    await page.getByTestId('diet-veg').click();
    await expect(page.getByTestId('popular')).toHaveCount(0);
  });

  for (const [width, columns] of [
    [375, 2],
    [768, 3],
    [1280, 4],
  ] as const) {
    test(`a section is a grid of ${columns} columns at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openDemo(page);
      const boxes = await page.getByTestId('category-section-cat-starters').locator('article').evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) })));
      const inFirstRow = boxes.filter((b) => b.y === boxes[0]!.y);
      expect(inFirstRow, `${columns} cards share the first row`).toHaveLength(columns);
      const gaps = inFirstRow.slice(1).map((b, i) => b.x - (inFirstRow[i]!.x + inFirstRow[i]!.w));
      for (const gap of gaps) expect(Math.abs(gap - 16), 'a 16 px gap').toBeLessThanOrEqual(1);
    });
  }
});

// ── The category band and scroll-spy ─────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the category band', () => {
  test('is sticky at the top, follows the scroll, and a tap jumps to the section', async ({ page }) => {
    await openDemo(page);
    await expect(tab(page, 'cat-starters')).toHaveAttribute('aria-current', 'true');

    await tab(page, 'cat-desserts').click();
    await expect(tab(page, 'cat-desserts')).toHaveAttribute('aria-current', 'true');
    await expect(tab(page, 'cat-starters')).not.toHaveAttribute('aria-current', 'true');
    await expect(dish(page, 'gulab-jamun')).toBeInViewport();
    await expect.poll(async () => { const first = await page.evaluate(() => window.scrollY); await page.waitForTimeout(250); return first === (await page.evaluate(() => window.scrollY)); }, { message: 'the smooth scroll of the tap has ended' }).toBe(true);
    // The section's heading is not hidden under the band.
    const bandBox = (await band(page).boundingBox())!;
    const heading = (await page.getByRole('heading', { level: 2, name: 'Desserts' }).boundingBox())!;
    expect(bandBox.y, 'the band sticks to the top of the window').toBeLessThanOrEqual(1);
    expect(heading.y, 'and the heading is below it').toBeGreaterThanOrEqual(bandBox.y + bandBox.height - 1);

    // Scrolling by hand moves the chosen tab.
    await page.evaluate(() => {
      const section = document.getElementById('cat-cat-mains')!;
      window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - 130);
    });
    await expect(tab(page, 'cat-mains')).toHaveAttribute('aria-current', 'true');
    await expect(tab(page, 'cat-desserts')).not.toHaveAttribute('aria-current', 'true');
  });

  test('each tab is a 56 px circle with its icon and a name of at most two lines; the band scrolls sideways when the categories do not fit', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { menu: MENU_LONG });
    for (const id of ['c1', 'c2']) {
      const box = (await tab(page, id).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    // The name of the first category is long: it wraps to two lines at most.
    const label = tab(page, 'c1').locator('span').last();
    const lines = await label.evaluate((el) => {
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      return Math.round(el.getBoundingClientRect().height / lh);
    });
    expect(lines).toBeLessThanOrEqual(2);
    await expectNoHorizontalOverflow(page);
  });

  test('on the demo (six categories) the band is the only thing that scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    await expectNoHorizontalOverflow(page);
    const scrolls = await band(page).locator('> div').evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(scrolls, 'six tabs of 72 px do not fit in 328').toBe(true);
  });
});

// ── Diet tabs and search ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('diet tabs and search', () => {
  test('All, Veg, Non-veg and Egg: only the kinds that exist; each filters, All clears, and the state is read out', async ({ page }) => {
    await openDemo(page);
    const tabs = page.getByTestId('diet-filters').getByRole('button');
    await expect(tabs).toHaveText(['All', 'Veg', 'Non-veg', 'Egg']);
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'true');

    await page.getByTestId('diet-egg').click();
    await expect(page.getByTestId('diet-egg')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'false');
    await expect(dish(page, 'egg-bhurji')).toBeVisible();
    await expect(dish(page, 'paneer-tikka')).toHaveCount(0);

    // The same filters as the current menu: Veg and Egg together.
    await page.getByTestId('diet-veg').click();
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(dish(page, 'egg-bhurji')).toBeVisible();
    await expect(dish(page, 'chicken-tikka')).toHaveCount(0);

    await page.getByTestId('diet-all').click();
    await expect(dish(page, 'chicken-tikka')).toBeVisible();
    await expect(page.getByTestId('diet-veg')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the chosen tab is underlined in the brand colour', async ({ page }) => {
    await openDemo(page);
    const underline = async (id: string) => page.getByTestId(id).evaluate((el) => ({ width: getComputedStyle(el).borderBottomWidth, colour: getComputedStyle(el).borderBottomColor }));
    const on = await underline('diet-all');
    const off = await underline('diet-veg');
    expect(on.width).toBe('3px');
    expect(on.colour).not.toBe(off.colour);
    expect(off.colour).toBe('rgba(0, 0, 0, 0)');
  });

  test('a menu of one kind of dish has no diet tabs', async ({ page }) => {
    const menu = [{ id: 'c1', name: text('Starters'), sortOrder: 1, items: [stubDish('d1', 'c1', text('Paneer tikka')), stubDish('d2', 'c1', text('Corn chaat'))] }];
    await openStub(page, { menu });
    await expect(page.getByTestId('diet-filters')).toHaveCount(0);
  });

  test('search narrows the menu; no match says so and offers to clear', async ({ page }) => {
    await openDemo(page);
    await searchBox(page).fill('paneer');
    await expect(dish(page, 'paneer-butter-masala')).toBeVisible();
    await expect(dish(page, 'dal-makhani')).toHaveCount(0);
    await searchBox(page).fill('zzzz');
    await expect(page.getByTestId('no-results')).toBeVisible();
    await expect(band(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(band(page)).toBeVisible();
  });

  test('the search field is 44 px tall', async ({ page }) => {
    await openDemo(page);
    const bar = (await page.locator('[role="search"] .MuiAutocomplete-root > div').first().boundingBox())!;
    expect(bar.height).toBeGreaterThanOrEqual(44);
    expect(bar.height, 'the component\'s own 56 px is brought down to 44').toBeLessThanOrEqual(46);
  });
});

// ── The dish card: quick add against the sheet ───────────────────────────────────────────────────────────────────────────────────────

test.describe('the dish card', () => {
  test('the round plus adds a dish with no required choice at once; the pill appears in the same place and counts', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'butter-naan');
    const plus = card.getByTestId('add');
    await expect(plus).toHaveAccessibleName('Add Butter naan to your order');
    await plus.scrollIntoViewIfNeeded(); // measured where it is tapped: clicking scrolls it into view, which would move a box taken before
    const before = (await plus.boundingBox())!;
    await plus.click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(card.getByTestId('quantity')).toHaveText('1');
    await expect(card.getByTestId('add')).toHaveCount(0);
    await expect(page.getByTestId('sticky-cart')).toBeVisible();

    // The plus of the pill is where the round plus was: tapping it again does not move the thumb.
    const after = (await card.getByTestId('increase').boundingBox())!;
    expect(Math.abs(after.x + after.width - (before.x + before.width)), 'the right edge').toBeLessThanOrEqual(6);
    expect(Math.abs(after.y + after.height / 2 - (before.y + before.height / 2)), 'the same row').toBeLessThanOrEqual(6);
    await card.getByTestId('increase').click();
    await expect(card.getByTestId('quantity')).toHaveText('2');
    await card.getByTestId('decrease').click();
    await expect(card.getByTestId('quantity')).toHaveText('1');
    await card.getByTestId('decrease').click();
    await expect(card.getByTestId('add')).toBeVisible();
    await expect(page.getByTestId('sticky-cart')).toHaveCount(0);
  });

  test('adding or removing a dish moves nothing: the card is as tall before as after', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'dal-makhani');
    await card.scrollIntoViewIfNeeded();
    const before = (await card.boundingBox())!;
    const below = (await dish(page, 'butter-chicken').boundingBox())!;
    await card.getByTestId('add').click();
    await expect(card.getByTestId('quantity')).toHaveText('1');
    const after = (await card.boundingBox())!;
    const belowAfter = (await dish(page, 'butter-chicken').boundingBox())!;
    expect(after.height, 'the card is as tall').toBe(before.height);
    expect(belowAfter.y - after.y, 'and the row below is where it was').toBe(below.y - before.y);
  });

  test('a dish with only optional extras is added as it comes, and its extras are one tap away on its sheet', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'garlic-naan');
    await expect(card.getByTestId('add')).not.toHaveAttribute('aria-haspopup', 'dialog');
    await card.getByTestId('add').click();
    await expect(card.getByTestId('quantity')).toHaveText('1');
    await expect(sheet(page)).toHaveCount(0);
  });

  test('a dish with a required choice (a size, a thali) or a combo opens its sheet from the plus, and the pill appears once it is added', async ({ page }) => {
    await openDemo(page);
    for (const id of ['veg-biryani', 'paneer-butter-masala', 'lunch-combo']) {
      const card = dish(page, id);
      await expect(card.getByTestId('add'), `${id}: the plus says a dialog opens`).toHaveAttribute('aria-haspopup', 'dialog');
      await card.getByTestId('add').click();
      await expect(sheet(page)).toBeVisible();
      await expect(card.getByTestId('quantity'), `${id}: nothing was added by the tap`).toHaveCount(0);
      await closeSheet(page);
    }
    await dish(page, 'veg-biryani').getByTestId('add').click();
    await page.getByTestId('option-choice-fullbiry').click();
    await page.getByTestId('option-add').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(dish(page, 'veg-biryani').getByTestId('quantity')).toHaveText('1');
    // Its plus, with a required choice, asks again in the sheet.
    await dish(page, 'veg-biryani').getByTestId('increase').click();
    await expect(sheet(page)).toBeVisible();
    await closeSheet(page);
  });

  test('the whole card opens the sheet: the plate button, the tile and the name; Escape brings focus back to the card\'s button', async ({ page }) => {
    await openDemo(page);
    const button = plateButton(page, 'paneer-tikka');
    await expect(button).toHaveAccessibleName('Paneer tikka, details');
    const card = (await dish(page, 'paneer-tikka').boundingBox())!;
    const hit = (await button.boundingBox())!;
    expect(hit.width, 'the button covers the card').toBeGreaterThanOrEqual(card.width - 1);
    expect(hit.height).toBeGreaterThanOrEqual(card.height - 1);

    await tapAt(page, tile(page, 'paneer-tikka'));
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await expect(button).toBeFocused();

    await tapAt(page, dish(page, 'paneer-tikka').getByRole('heading', { level: 3 }));
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
  });

  test('a keyboard meets one control to open a dish, then its plus', async ({ page }) => {
    await openDemo(page);
    await plateButton(page, 'paneer-tikka').focus();
    await page.keyboard.press('Tab');
    await expect(dish(page, 'paneer-tikka').getByTestId('add')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dish(page, 'paneer-tikka').getByTestId('quantity')).toHaveText('1');
  });

  test('a sold-out dish has a neutral tile, a plate in grey with "Sold out" on it, and no plus; its card still opens', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'fish-tikka');
    await expect(page.getByTestId('dish-sold-out-fish-tikka')).toHaveText('Sold out');
    await expect(card.getByTestId('add')).toHaveCount(0);
    await expect(card.getByTestId('increase')).toHaveCount(0);
    const fills = await page.evaluate(() => ({
      sold: getComputedStyle(document.querySelector('[data-testid="dish-tile-fish-tikka"]')!).backgroundColor,
      live: getComputedStyle(document.querySelector('[data-testid="dish-tile-chicken-tikka"]')!).backgroundColor,
    }));
    expect(fills.sold, 'the tile gives up the brand colour').not.toBe(fills.live);
    await plateButton(page, 'fish-tikka').click();
    await expect(sheet(page)).toBeVisible();
    await closeSheet(page);
  });

  test('a sold-out dish with a picture shows it in grey', async ({ page }) => {
    await openStub(page);
    await expect(page.getByTestId('dish-sold-out-d3')).toBeVisible();
    await expect(dish(page, 'd3').locator('img')).toHaveClass(/grayscale/);
    await expect(dish(page, 'd5').locator('img')).not.toHaveClass(/grayscale/);
  });

  test('the first four plates load at once and the rest lazily', async ({ page }) => {
    await openDemo(page);
    const eager = await page.locator('[data-testid="plate"] img').evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).loading));
    // The demo has no pictures, so every plate is an icon: the rule is checked on the stub menu below.
    expect(eager).toEqual([]);
    await openStub(page);
    const loading = await page.locator('[data-testid="plate"] img').evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).loading));
    // Popular (d1, d5), then Starters (d1, d2, d3, d4): the first four cards are eager; the pictures after them (d3, d5 of Drinks, d7) are lazy.
    // The first four plates are the priority ones: the browser is not told `lazy` for them (next/image leaves the attribute off and asks for high priority).
    expect(loading.map((value) => (value === 'lazy' ? 'lazy' : 'eager'))).toEqual(['eager', 'eager', 'eager', 'lazy', 'lazy', 'lazy']);
  });
});

// ── Offers ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the offer line', () => {
  test('says the best offer in words with "+1 more"; a tap opens a sheet that lists every offer, with its code only where the guest types one', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('offer-best')).toHaveText('Buy 1 Get 1 free on Hara bhara kebab');
    await expect(page.getByTestId('offer-more')).toHaveText('+1 more');
    const row = page.getByTestId('offers');
    await expect(row).toHaveAttribute('aria-haspopup', 'dialog');
    await row.click();

    const list = page.getByTestId('offers-sheet');
    await expect(list).toBeVisible();
    await expect(list.getByRole('heading', { name: 'Offers' })).toBeVisible();
    const kebab = page.getByTestId('offer-item-KEBAB1GET1');
    await expect(kebab.getByTestId('offer-headline')).toHaveText('Buy 1 Get 1 free');
    await expect(kebab.getByTestId('offer-details')).toHaveText('On Hara bhara kebab');
    await expect(kebab.getByTestId('offer-typed-code')).toHaveCount(0);
    await expect(kebab.getByTestId('offer-auto')).toHaveText('Applied automatically');
    const welcome = page.getByTestId('offer-item-WELCOME10');
    await expect(welcome.getByTestId('offer-headline')).toHaveText('10% off on ₹300 or more');
    await expect(welcome.getByTestId('offer-details')).toHaveText('Up to ₹100 off');
    await expect(welcome.getByTestId('offer-typed-code')).toHaveText('Code WELCOME10');
    await expect(page.getByTestId('offers-list')).not.toContainText('KEBAB1GET1');

    await page.getByTestId('offers-close').click();
    await expect(list).toBeHidden();
    await expect(row).toBeFocused();
  });

  test('is one row in the secondary container, and there is nothing at all when no offer is live', async ({ page }) => {
    await openStub(page, { offers: [offer('SAVE10', '10% off')] });
    const row = page.getByTestId('offers');
    await expect(page.getByTestId('offer-best')).toHaveText('10% off');
    await expect(page.getByTestId('offer-more')).toHaveCount(0);
    const fills = await page.evaluate(() => ({ row: getComputedStyle(document.querySelector('[data-testid="offers"]')!).backgroundColor, page: getComputedStyle(document.body).backgroundColor }));
    expect(fills.row).not.toBe(fills.page);
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    const none = await page.context().newPage();
    await openStub(none, { offers: [] });
    await expect(none.getByTestId('offers')).toHaveCount(0);
  });

  test('the same words in Hindi and Gujarati, with the dish in its own language', async ({ page }) => {
    await openDemo(page, '?table=5&lang=hi');
    await expect(page.getByTestId('offer-best')).toHaveText('हरा भरा कबाब पर 1 खरीदें, 1 मुफ़्त पाएँ');
    await expect(page.getByTestId('offer-more')).toHaveText('+1 और');
  });

  test('on a Free menu the sheet lists the offers and the codes, and says nothing about applying them', async ({ page }) => {
    await openStub(page, { ordering: false, offers: [offer('SAVE10', '10% off', { autoApply: false }), offer('AUTO20', '20% off', { percentOff: 20, autoApply: true })] });
    await page.getByTestId('offers').click();
    await expect(page.getByTestId('offer-item-SAVE10').getByTestId('offer-typed-code')).toHaveText('Code SAVE10');
    await expect(page.getByTestId('offer-auto')).toHaveCount(0);
  });
});

// ── The top bar's menu ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the top bar', () => {
  test('the menu holds the languages, each in its own script, and the theme, as radio rows with the current one checked', async ({ page }) => {
    await openDemo(page);
    await page.getByTestId('more-menu').click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitemradio')).toHaveCount(6);
    for (const name of ['English', 'हिन्दी', 'ગુજરાતી', 'Automatic', 'Light', 'Dark']) await expect(menu.getByRole('menuitemradio', { name })).toHaveCount(1);
    await expect(menu.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Automatic' })).toHaveAttribute('aria-checked', 'true');

    await menu.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(dish(page, 'paneer-tikka')).toHaveAccessibleName('पनीर टिक्का');
    await page.getByTestId('more-menu').click();
    await expect(page.getByRole('menuitemradio', { name: 'हिन्दी' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(dish(page, 'paneer-tikka')).toHaveAccessibleName('Paneer tikka');

    await page.getByTestId('more-menu').click();
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('more-menu').click();
    await expect(page.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByTestId('more-menu')).toBeFocused();
  });

  test('the waiter bell starts a 45 second wait that survives a refresh', async ({ page }) => {
    await openDemo(page);
    const bell = page.getByTestId('call-waiter');
    await expect(bell).toHaveAccessibleName('Call waiter');
    await bell.click();
    await expect(bell).toBeDisabled();
    await expect(bell).toHaveAttribute('data-state', 'waiting');
    await expect(bell).toHaveAccessibleName(/Waiter notified · 0:(4[0-5])/);
    await expect(page.locator('.MuiSnackbar-root')).toContainText('Waiter notified');
    await page.reload();
    await expect(page.getByTestId('call-waiter')).toHaveAttribute('data-state', 'waiting');
  });

  test('my orders is a link to the guest\'s orders; a takeaway link says Parcel and has no bell', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('my-orders-link')).toHaveAttribute('href', '/r/demo/orders');
    const takeaway = await page.context().newPage();
    await takeaway.addInitScript(() => window.localStorage.setItem('rm:menu-version', 'v2'));
    await takeaway.goto('/r/demo');
    await takeaway.waitForURL('**/r/demo/menu');
    await expect(takeaway.getByTestId('menu-v2')).toBeVisible();
    await expect(takeaway.getByTestId('table-badge')).toHaveText('Parcel');
    await expect(takeaway.getByTestId('call-waiter')).toHaveCount(0);
  });

  test('the bar is 56 px tall on a phone and the name is its heading', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    const bar = (await page.getByTestId('menu-top-bar').boundingBox())!;
    expect(bar.height, 'a 56 px bar').toBeLessThanOrEqual(60);
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toBeVisible();
  });
});

// ── The Free menu ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('a Free menu', () => {
  test('is the same page without a way to order: no plus, pill, bell, orders, table, cart bar or order panel; the sheet is read-only', async ({ page }) => {
    await openStub(page, { ordering: false });
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    for (const id of ['add', 'increase', 'quantity', 'call-waiter', 'my-orders-link', 'table-badge', 'sticky-cart', 'order-panel']) await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.getByTestId('more-menu')).toBeVisible();
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toHaveText('V2 Test Kitchen');

    // A dish shows its price and tag, and opens its sheet, which has nothing to add.
    await expect(dish(page, 'd7').getByTestId('dish-price')).toHaveText('from ₹120');
    await plateButton(page, 'd7').click();
    await expect(sheet(page)).toBeVisible();
    await expect(page.getByTestId('option-add')).toHaveCount(0);
    await closeSheet(page);
  });

  test('has the same band, diet tabs, search and sections as an ordering menu', async ({ page }) => {
    await openStub(page, { ordering: false });
    await expect(band(page)).toBeVisible();
    await expect(page.getByTestId('diet-filters')).toBeVisible();
    await expect(page.getByTestId('popular')).toBeVisible();
    await tab(page, 'c3').click();
    await expect(tab(page, 'c3')).toHaveAttribute('aria-current', 'true');
    await expect(dish(page, 'd8')).toBeInViewport();
  });

  test('the demo\'s Free restaurant draws it with its own name and colour', async ({ page }) => {
    await chooseV2(page);
    await page.goto('/r/demo-menu?table=5');
    await page.waitForURL('**/r/demo-menu/menu');
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toHaveText('Spice Route Menu');
    await expect(page.getByTestId('add')).toHaveCount(0);
  });
});

// ── The foot note ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the pictures note', () => {
  test('one line at the foot of the menu while a dish with a library picture is shown; not for a menu without one', async ({ page }) => {
    await openStub(page);
    const note = page.getByTestId('library-note');
    await expect(note).toHaveText('Pictures are for illustration. A dish may look a little different.');
    const last = (await page.getByTestId('category-section-c3').boundingBox())!;
    expect((await note.boundingBox())!.y, 'after the last section').toBeGreaterThan(last.y + last.height - 1);

    // Search for a dish with its own photo: no library picture is shown, so the note goes.
    await searchBox(page).fill('chai');
    await expect(dish(page, 'd5')).toBeVisible();
    await expect(note).toHaveCount(0);
    await searchBox(page).fill('paneer');
    await expect(note).toBeVisible();
  });

  test('the demo restaurant, whose dishes have no pictures, shows no note', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('library-note')).toHaveCount(0);
  });
});

// ── Hindi and Gujarati, long names, small phones ─────────────────────────────────────────────────────────────────────────────────────

test.describe('other languages and small screens', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}: language set, no overflow, 44 px targets, no console errors`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: 360, height: 740 });
      await openDemo(page, `?table=5&lang=${lang}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await dish(page, 'paneer-tikka').getByTestId('add').click();
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  for (const lang of ['hi', 'gu'] as const) {
    test(`very long dish and category names in ${lang} wrap to two lines and the grid stays whole`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await openStub(page, { menu: MENU_LONG, lang });
      const card = dish(page, 'd1');
      await expect(card.getByRole('heading', { level: 3 })).toContainText(lang === 'hi' ? 'शेफ़' : 'શેફ');
      const geometry = await page.evaluate(() => {
        const heights = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector)).map((el) => el.getBoundingClientRect());
        const names = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="category-section-c1"] h3'));
        const lh = parseFloat(getComputedStyle(names[0]!).lineHeight);
        return {
          lines: names.map((el) => Math.round(el.getBoundingClientRect().height / lh)),
          rowTops: heights('[data-testid="category-section-c1"] article').map((r) => Math.round(r.y)),
          nameHeights: names.map((el) => Math.round(el.getBoundingClientRect().height)),
          actionTops: Array.from(document.querySelectorAll<HTMLElement>('[data-testid="category-section-c1"] article > div:last-child')).map((el) => Math.round(el.getBoundingClientRect().y)),
        };
      });
      for (const n of geometry.lines) expect(n, 'at most two lines').toBeLessThanOrEqual(2);
      expect(new Set(geometry.rowTops).size, 'the two cards of the row start together').toBe(1);
      expect(new Set(geometry.nameHeights).size, 'and their names are as tall as each other, so the rows below line up').toBe(1);
      expect(new Set(geometry.actionTops).size, 'the plus sits at the same height in both').toBe(1);
      await expectNoHorizontalOverflow(page);
    });
  }

  test('at 320 px the grid, the pill and the top bar still fit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openDemo(page);
    await dish(page, 'paneer-tikka').getByTestId('add').click();
    await expect(dish(page, 'paneer-tikka').getByTestId('quantity')).toHaveText('1');
    await expectNoHorizontalOverflow(page);
    const card = (await dish(page, 'paneer-tikka').boundingBox())!;
    const pill = (await dish(page, 'paneer-tikka').getByRole('group').boundingBox())!;
    expect(pill.x + pill.width, 'the pill is inside its card').toBeLessThanOrEqual(card.x + card.width + 1);
  });

  test('at 360 px every control is 44 px or more', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    expect(await smallTouchTargets(page)).toEqual([]);
    await openStub(page, { ordering: false });
    expect(await smallTouchTargets(page)).toEqual([]);
  });
});

// ── Docked order panel on a wide screen ──────────────────────────────────────────────────────────────────────────────────────────────

test.describe('a wide window', () => {
  test('docks the order beside the menu from 1200 px and the bar over it hides; below that the bar is the way to the cart', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openDemo(page);
    await expect(page.getByTestId('order-panel')).toBeVisible();
    await dish(page, 'dal-makhani').getByTestId('add').click();
    await expect(page.getByTestId('order-panel')).toContainText('Dal makhani');
    await expect(page.getByTestId('panel-checkout')).toBeVisible();
    await expect(page.getByTestId('sticky-cart')).toBeHidden();
    // The main column is never wider than 1100 px.
    const main = (await page.getByTestId('category-section-cat-starters').boundingBox())!;
    expect(main.width).toBeLessThanOrEqual(1100);
  });

  test('a tablet shows the bar, and the cart page opens from it', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openDemo(page);
    await dish(page, 'dal-makhani').getByTestId('add').click();
    await expect(page.getByTestId('order-panel')).toBeHidden();
    await page.getByTestId('sticky-cart').click();
    await page.waitForURL('**/r/demo/cart');
    await expect(page.getByTestId('cart-lines')).toBeVisible();
  });
});

// ── Accessibility ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('accessibility', () => {
  test('every control has a name, and nothing is serious in the light and the dark theme (an ordering menu, 360 px)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    await waitForMode(page, 'light');
    await dish(page, 'paneer-tikka').getByTestId('add').click();
    const unnamed = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('button, a[href], input, [role="button"]'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[aria-hidden="true"]');
        })
        .filter((el) => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.textContent ?? '').trim() || el.getAttribute('title') || (el as HTMLInputElement).placeholder))
        .map((el) => el.outerHTML.slice(0, 120)),
    );
    expect(unnamed, 'controls with no name').toEqual([]);
    expect(await seriousViolations(page), 'light').toEqual([]);

    await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await waitForMode(page, 'dark');
    await settle(page);
    expect(await seriousViolations(page), 'dark').toEqual([]);
  });

  for (const lang of ['hi', 'gu'] as const) {
    test(`nothing is serious in ${lang}, light and dark`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
        await openDemo(page, `?table=5&lang=${lang}`);
      await waitForMode(page, 'light');
      expect(await seriousViolations(page), `${lang} light`).toEqual([]);
      await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
      await page.reload();
      await expect(page.getByTestId('menu-v2')).toBeVisible();
      await waitForMode(page, 'dark');
      await settle(page);
      expect(await seriousViolations(page), `${lang} dark`).toEqual([]);
    });
  }

  test('a Free menu, with pictures, a sold-out dish and the pictures note, is not serious in the light and the dark theme', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { ordering: false, offers: [offer('SAVE10', '10% off')] });
    await waitForMode(page, 'light');
    expect(await seriousViolations(page), 'light').toEqual([]);
    await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await waitForMode(page, 'dark');
    await settle(page);
    expect(await seriousViolations(page), 'dark').toEqual([]);
  });
});
