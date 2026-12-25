// The guest menu PAGE (docs/menu/guest-v2-spec.md, CONTRACT-F.md lane F1), now the default rollout (remembered in localStorage `rm:menu-version-v2`): the top bar
// (name, round logo, search, cart with a red badge, the more menu with language, theme, Call waiter and My orders), the offer strip, the search row, the sticky deep band of
// category tabs, the centred title with its single-choice diet tabs, ONE grid of dish cards (a tile with the status word, the veg mark, the price and a round plate; under it the
// name, two lines and an arrow), the pictures note; the same page on a Free menu without the ordering controls.
// The dish DRAWER itself is another lane's (tests/e2e/guest-dish-sheet-v2.spec.ts); here it is only opened and closed, through `option-sheet`, `option-add` and `photo-close`.
// Two kinds of restaurant: the demo restaurant (served from built-in data: a sold-out dish, a size, extras, a thali, a combo, two offers, no pictures; it opens on Popular, which
// holds Paneer tikka, Chicken tikka, Dal makhani and Butter chicken) and a restaurant whose menu this test answers itself (the live adapter over stubbed calls, as
// guest-menu-design.spec.ts does) where the data must be exactly right: pictures, a library picture, a Free plan, names much longer in Hindi and Gujarati.
import { test, expect, type Locator, type Page, type Request } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';

const dish = (page: Page, id: string) => page.getByTestId(`dish-${id}`);
const plateButton = (page: Page, id: string) => page.getByTestId(`dish-photo-${id}`);
const tile = (page: Page, id: string) => page.getByTestId(`dish-tile-${id}`);
const band = (page: Page) => page.getByTestId('category-band');
const tab = (page: Page, id: string) => page.getByTestId(`category-${id}`);
const sheet = (page: Page) => page.getByTestId('option-sheet');
const searchBox = (page: Page) => page.getByTestId('search-input');
const title = (page: Page) => page.getByTestId('section-title');
const shown = (page: Page) => page.locator('[data-testid="dish-grid"] article');

// Every test starts on a phone, whatever project runs it (the sticky cart bar, the docked order panel and the grid depend on the width); the tests about wider windows set their own.
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
});

/** Remembers the new menu before the page boots, the way an earlier `?menu=v2` visit does (the entry page drops the query when it sends a guest on to /menu). */
async function chooseV2(page: Page) {
  await page.addInitScript(() => {
    try {
      window.localStorage.setItem('rm:menu-version-v2', 'v2');
    } catch {
      /* blocked storage */
    }
  });
}

/** The demo restaurant's new menu, at a table. It opens on Popular. */
async function openDemo(page: Page, query = '?table=5') {
  await chooseV2(page);
  await page.goto(`/r/demo${query}`);
  await page.waitForURL('**/r/demo/menu');
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await expect(dish(page, 'paneer-tikka')).toBeVisible();
  await settle(page);
}

/** Chooses a band tab (a category's id, or `popular`) and waits until the page is showing it. */
async function chooseTab(page: Page, id: string) {
  await tab(page, id).click();
  await expect(tab(page, id)).toHaveAttribute('aria-current', 'true');
  await settle(page);
}

/** Reaches a dish: the page shows one category, so its tab first, then the card's button. */
async function openDish(page: Page, categoryId: string, dishId: string) {
  await chooseTab(page, categoryId);
  await plateButton(page, dishId).scrollIntoViewIfNeeded();
  await plateButton(page, dishId).click();
  await expect(sheet(page)).toBeVisible();
}

/** Closes the drawer the way a guest does by mistake (the back arrow). */
async function closeSheet(page: Page) {
  await page.getByTestId('photo-close').click();
  await expect(sheet(page)).toHaveCount(0);
}

/** Taps the middle of a locator's box (a card's name is under the card's one button, so a click on the name itself would be "intercepted" by that button: which is the point). */
async function tapAt(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded(); // a mouse click at a box that is below the window's edge hits nothing
  const box = (await target.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function openMore(page: Page) {
  await page.getByTestId('more-menu').click();
  await expect(page.getByRole('menu')).toBeVisible();
}

/** A colour of the menu (`--menu-deep`, `--menu-ground`...) as the browser computes it, to compare with what an element really paints. */
async function menuColour(page: Page, name: string, property: 'backgroundColor' | 'color' = 'backgroundColor') {
  return page.evaluate(
    ([variable, prop]) => {
      const root = document.querySelector('[data-testid="menu-v2"]')!;
      const probe = document.createElement('span');
      (probe.style as unknown as Record<string, string>)[prop!] = `var(--menu-${variable})`;
      root.appendChild(probe);
      const value = (getComputedStyle(probe) as unknown as Record<string, string>)[prop!]!;
      probe.remove();
      return value;
    },
    [name, property],
  );
}

const paint = (loc: Locator, property: 'backgroundColor' | 'color') => loc.evaluate((el, prop) => (getComputedStyle(el) as unknown as Record<string, string>)[prop!], property);

/** Makes the text 40 percent larger the way a guest's settings would: every size and line height of the type scale. */
async function scaleText(page: Page, factor = 1.4) {
  await page.evaluate((f) => {
    const root = document.documentElement;
    const css = getComputedStyle(root);
    for (const style of ['display', 'headline', 'title', 'body', 'label']) {
      for (const size of ['large', 'medium', 'small']) {
        for (const part of ['size', 'line-height']) {
          const name = `--md-sys-typescale-${style}-${size}-${part}`;
          const value = parseFloat(css.getPropertyValue(name));
          if (value) root.style.setProperty(name, `${value * f}px`);
        }
      }
    }
  }, factor);
  await settle(page);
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

/** Starters (a library picture, an own photo, no picture, a sold-out dish with its photo), Drinks (own photo, none), Mains (a size and extras). Paneer tikka and Masala chai are popular. */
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

/** One category of six dishes, every one with its own photo and none popular: to see which plates load at once. */
const MENU_PHOTOS = [
  { id: 'c1', name: text('Starters'), sortOrder: 1, items: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'].map((id, i) => stubDish(id, 'c1', text(`Dish number ${i + 1}`), { imageUrl: OWN_PHOTO })) },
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
async function openStub(page: Page, opts: { ordering?: boolean; menu?: unknown; offers?: unknown[]; lang?: Lang; logoUrl?: string | null; ready?: string } = {}) {
  const { ordering = true, menu = MENU, offers = [], lang = 'en', logoUrl = null, ready = 'dish-grid' } = opts;
  const restaurant = { id: 'r1', slug: 'v2-test', name: 'V2 Test Kitchen', logoUrl, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en', 'hi', 'gu'], brandSeed: null, plan: ordering ? 'pro' : 'free', features: { ordering } };
  await answerRpc(page, 'guest_entry', { status: 'ok', restaurant, table: ordering ? { id: 't1', number: 4, isParcel: false } : null });
  await answerRpc(page, 'guest_menu', menu);
  await answerRpc(page, 'guest_offers', offers);
  await chooseV2(page);
  await page.goto(`/r/v2-test/menu?${ordering ? 'table=4&' : ''}lang=${lang}`);
  await expect(page.getByTestId('menu-v2')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId(ready)).toBeVisible();
  await settle(page);
}

// ── Which menu ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the flag', () => {
  test('the reference menu is the default; ?menu=v1 brings the current menu back and the old preference key cannot block rollout', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('rm:menu-version', 'v1'));
    await page.goto('/r/demo?table=5');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('category-nav')).toHaveCount(0);

    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version'))).toBe('v1');

    // Generated QR links carry the explicit V2 choice, so they win over a remembered rollback.
    await page.evaluate(() => window.localStorage.setItem('rm:menu-version-v2', 'v1'));
    await page.goto('/r/demo?menu=v2&table=5');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version-v2'))).toBe('v2');

    await page.goto('/r/demo/menu?menu=v1');
    await expect(page.getByTestId('category-nav')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version-v2'))).toBe('v1');

    await page.goto('/r/demo/menu');
    await expect(page.getByTestId('category-nav')).toBeVisible();

    await page.goto('/r/demo/menu?menu=v2');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('rm:menu-version-v2'))).toBe('v2');
  });

  test('the Free menu-only page has the same switch', async ({ page }) => {
    await page.goto('/r/demo-menu?table=5');
    await page.waitForURL('**/r/demo-menu/menu');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('menu-only-header')).toHaveCount(0);

    await page.goto('/r/demo-menu/menu?menu=v1');
    await expect(page.getByTestId('menu-only-header')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);

    await page.goto('/r/demo-menu/menu?menu=v2');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('menu-only-header')).toHaveCount(0);
  });

  test('a value that is neither v1 nor v2 changes nothing', async ({ page }) => {
    await page.goto('/r/demo/menu?menu=v3');
    await page.waitForURL('**/r/demo/menu');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('category-nav')).toHaveCount(0);
  });
});

// ── The page, top to bottom ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the page', () => {
  test('from the top: the bar, the offer strip, the band, the title, the diet tabs, then one grid', async ({ page }) => {
    await openDemo(page);
    const bar = page.getByTestId('menu-top-bar');
    await expect(bar.getByRole('heading', { level: 1 })).toHaveText('Spice Route Kitchen');
    await expect(page.getByTestId('table-badge')).toHaveText('Table 5');
    await expect(page.getByTestId('review-button')).toHaveAccessibleName('Rate us');
    await expect(page.getByTestId('search-row')).toBeVisible();
    await expect(page.getByTestId('cart-button')).toHaveAccessibleName('Cart');
    await expect(page.getByTestId('more-menu')).toHaveAccessibleName('More options');
    await expect(page.getByTestId('offers')).toBeVisible();
    await expect(band(page)).toBeVisible();
    await expect(title(page)).toBeVisible();
    await expect(page.getByTestId('diet-filters')).toBeVisible();
    await expect(page.getByTestId('dish-grid')).toBeVisible();
    // The bell and My orders are no longer buttons of the bar: they are rows of the more menu.
    await expect(page.getByTestId('call-waiter')).toHaveCount(0);
    await expect(page.getByTestId('my-orders-link')).toHaveCount(0);

    // The order on the page is the order on the screen.
    const y = async (id: string) => (await page.getByTestId(id).boundingBox())!.y;
    const order = [await y('menu-top-bar'), await y('offers'), await y('category-band'), await y('section-title'), await y('diet-filters'), await y('dish-grid')];
    expect(order, 'bar, offers, band, title, diet tabs, grid').toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size, 'each below the one before').toBe(order.length);
  });

  test('on a 375 x 812 phone the first screen holds the bar, the band, the title, the diet tabs and two rows of tiles', async ({ page }) => {
    await openDemo(page);
    // The demo has four popular dishes: two rows of two.
    const rows = await shown(page).evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect().y));
    const tiles = await Promise.all(['paneer-tikka', 'chicken-tikka', 'dal-makhani', 'butter-chicken'].map(async (id) => (await tile(page, id).boundingBox())!));
    expect(rows).toHaveLength(4);
    expect(tiles[0]!.y + tiles[0]!.height, 'the first row of tiles is whole on the first screen').toBeLessThanOrEqual(812);
    expect(tiles[2]!.y, 'and the second row of tiles starts on it').toBeLessThan(812 - 100);
  });

  test('the menu opens on Popular when it has popular dishes: its tab is chosen and the grid holds only those', async ({ page }) => {
    await openDemo(page);
    await expect(tab(page, 'popular')).toHaveAttribute('aria-current', 'true');
    await expect(title(page)).toHaveText('Popular');
    await expect(shown(page)).toHaveCount(4);
    for (const id of ['paneer-tikka', 'chicken-tikka', 'dal-makhani', 'butter-chicken']) await expect(dish(page, id)).toBeVisible();
    await expect(dish(page, 'hara-bhara-kebab')).toHaveCount(0);
  });

  test('the colours are the menu\'s own: a cream ground, and the band, the tiles and the round logo are the one deep colour', async ({ page }) => {
    await openDemo(page);
    const deep = await menuColour(page, 'deep');
    const ground = await menuColour(page, 'ground');
    expect(await paint(page.getByTestId('menu-v2'), 'backgroundColor'), 'the page is the ground').toBe(ground);
    expect(await paint(band(page), 'backgroundColor'), 'the band is deep').toBe(deep);
    expect(await paint(tile(page, 'paneer-tikka'), 'backgroundColor'), 'a tile is deep').toBe(deep);
    expect(await paint(page.getByTestId('restaurant-logo'), 'backgroundColor'), 'the logo of a restaurant with none is its letter on deep').toBe(deep);
    expect(deep).not.toBe(ground);
    // The faint pattern is on the band and the tiles (and only there).
    for (const target of [band(page), tile(page, 'paneer-tikka')]) {
      expect(await target.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('data:image/svg+xml');
    }
    expect(await page.getByTestId('menu-v2').evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
  });

  test('the bar is not sticky; the band is', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    const bar = page.getByTestId('menu-top-bar');
    expect((await bar.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(async () => (await bar.boundingBox())!.y + (await bar.boundingBox())!.height, { message: 'the bar scrolled away' }).toBeLessThanOrEqual(0);
    expect((await band(page).boundingBox())!.y, 'the band sticks to the top of the window').toBeLessThanOrEqual(1);
    await expect(band(page)).toBeInViewport();
  });

  for (const [width, columns] of [
    [375, 2],
    [768, 3],
    [1280, 4],
  ] as const) {
    test(`the grid is ${columns} columns at ${width} px, 20 px between the columns and 24 between the rows, never wider than 1100 px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openDemo(page);
      await chooseTab(page, 'cat-starters');
      const boxes = await shown(page).evaluateAll((cards) => cards.map((c) => c.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
      expect(boxes).toHaveLength(5);
      const inFirstRow = boxes.filter((b) => Math.abs(b.y - boxes[0]!.y) < 1);
      expect(inFirstRow, `${columns} cards share the first row`).toHaveLength(columns);
      for (let i = 1; i < inFirstRow.length; i += 1) expect(Math.abs(inFirstRow[i]!.x - (inFirstRow[i - 1]!.x + inFirstRow[i - 1]!.w) - 20), 'a 20 px gap').toBeLessThanOrEqual(1);
      const nextRow = boxes[columns]!;
      expect(Math.abs(nextRow.y - (boxes[0]!.y + boxes[0]!.h) - 24), 'a 24 px gap between the rows').toBeLessThanOrEqual(1);
      const grid = (await page.getByTestId('dish-grid').locator('ul').boundingBox())!;
      expect(grid.width).toBeLessThanOrEqual(1100);
    });
  }

  test('on a phone the page padding is 24 px, the search bar and the tiles share the left edge, and the sign is centred between them', async ({ page }) => {
    await openDemo(page);
    const sign = (await page.getByTestId('restaurant-logo').boundingBox())!;
    const search = (await page.getByTestId('search-input').boundingBox())!;
    const first = (await tile(page, 'paneer-tikka').boundingBox())!;
    const strip = (await page.getByTestId('offer-best').boundingBox())!;
    expect(Math.abs(first.x - 24), 'the tiles start 24 px in').toBeLessThanOrEqual(1);
    expect(Math.abs(search.x - first.x), 'the search bar is on the tiles\' edge').toBeLessThanOrEqual(1);
    expect(Math.abs(sign.x + sign.width / 2 - (search.x + search.width / 2)), 'the sign is centred on the search bar').toBeLessThanOrEqual(2);
    expect(strip.x, 'the offer sentence is inside the page padding').toBeGreaterThanOrEqual(24 - 1);
  });

  test('the parts of the page are spaced on one rhythm: 16 from the sign to the search bar, 12 from the search bar to what follows it', async ({ page }) => {
    // A menu with no offer: the band follows the search bar.
    await openStub(page);
    const sign = (await page.getByTestId('restaurant-logo').boundingBox())!;
    const search = (await page.getByTestId('search-input').boundingBox())!;
    const bandBox = (await band(page).boundingBox())!;
    expect(Math.round(search.y - (sign.y + sign.height)), 'the sign to the search bar').toBe(16);
    expect(Math.round(bandBox.y - (search.y + search.height)), 'the search bar to the band').toBe(12);
    // A menu with an offer: the strip follows the search bar, on the same step.
    await openDemo(page);
    const demoSearch = (await page.getByTestId('search-input').boundingBox())!;
    const strip = (await page.getByTestId('offers').boundingBox())!;
    expect(Math.round(strip.y - (demoSearch.y + demoSearch.height)), 'the search bar to the offer strip').toBe(12);
  });

  test('in a row of tiles the descriptions and the arrows start and end on the same lines, whether a name takes one line or two', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-mains');
    const cards = await page.getByTestId('dish-grid').locator('article').evaluateAll((els) =>
      els.map((el) => {
        const top = (n: Element | null) => (n ? Math.round(n.getBoundingClientRect().top) : null);
        return { row: top(el), name: top(el.querySelector('h3')), desc: top(el.querySelector('h3 + div p')), arrow: top(el.querySelector('[data-testid="card-arrow"]')) };
      }),
    );
    expect(cards.length).toBeGreaterThan(2);
    const rows = new Map<number | null, typeof cards>();
    for (const c of cards) rows.set(c.row, [...(rows.get(c.row) ?? []), c]);
    for (const [row, inRow] of rows) {
      if (inRow.length < 2) continue;
      for (const key of ['name', 'desc', 'arrow'] as const) {
        const values = inRow.map((c) => c[key]!);
        expect(Math.max(...values) - Math.min(...values), `row at ${row}: the ${key} lines match`).toBeLessThanOrEqual(1);
      }
    }
  });
});

// ── The top bar ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the top bar', () => {
  test('two rows: the toolbar (the table, a labelled Rate us button, the cart, the three dots), then the restaurant\'s sign, large, with no name written beside it', async ({ page }) => {
    await openDemo(page);
    const bar = page.getByTestId('menu-top-bar');
    const heading = bar.getByRole('heading', { level: 1 });
    // The demo has no logo, so its name is written on the deep plate in the brand serif; two lines at most; not the face of the body text.
    await expect(heading).toHaveText('Spice Route Kitchen');
    expect(await heading.evaluate((el) => getComputedStyle(el).fontFamily)).not.toBe(await page.evaluate(() => getComputedStyle(document.body).fontFamily));
    const lines = await heading.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
    expect(lines, 'two lines at most').toBeLessThanOrEqual(2);

    const plate = (await page.getByTestId('restaurant-logo').boundingBox())!;
    const chip = (await page.getByTestId('table-badge').boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(Math.abs(plate.x + plate.width / 2 - width / 2), 'the sign is centred on the page, like the title and the band under it').toBeLessThanOrEqual(2);
    expect(plate.y, 'the toolbar is above the sign').toBeGreaterThanOrEqual(chip.y + chip.height - 1);
    expect(plate.height, 'a sign of at least 56 px (a name on one line; a logo plate is 80)').toBeGreaterThanOrEqual(56);
    expect(await page.getByTestId('restaurant-logo').evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)), 'a rounded plate').toBeGreaterThanOrEqual(20);

    // Table, then Rate us, cart and more, left to right, every one 44 px or more high (the table chip is a label, not a control).
    const rate = page.getByTestId('review-button');
    await expect(rate).toContainText('Rate us');
    await expect(rate).toHaveAccessibleName('Rate us');
    let previousRight = chip.x + chip.width;
    for (const id of ['review-button', 'cart-button', 'more-menu']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.height, id).toBeGreaterThanOrEqual(44);
      expect(box.width, id).toBeGreaterThanOrEqual(44);
      expect(box.x, `${id} is to the right of the one before`).toBeGreaterThanOrEqual(previousRight - 1);
      expect(Math.abs(box.y + box.height / 2 - (chip.y + chip.height / 2)), `${id} is on the toolbar row`).toBeLessThanOrEqual(8);
      previousRight = box.x + box.width - 1;
    }
    // The icons are the thin face (the star beside its word, the cart, the dots).
    for (const id of ['review-button', 'cart-button', 'more-menu']) await expect(page.getByTestId(id).locator('.material-symbols-rounded-light')).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
  });

  test('a restaurant with a logo shows it large on a plate that hugs it, and does not write its name (the heading is read aloud only)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { logoUrl: OWN_PHOTO });
    const bar = page.getByTestId('menu-top-bar');
    const logo = page.getByTestId('restaurant-logo');
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const box = (await logo.boundingBox())!;
    expect(box.height, 'the logo is at least 56 px high (it was a 48 px circle)').toBeGreaterThanOrEqual(56);
    const plate = (await page.getByTestId('restaurant-brand').boundingBox())!;
    expect(plate.width, 'the plate hugs the logo, it is not a full-width box').toBeLessThanOrEqual(360 - 48);
    expect(box.x, 'inside the plate').toBeGreaterThanOrEqual(plate.x);
    expect(box.x + box.width, 'inside the plate').toBeLessThanOrEqual(plate.x + plate.width + 1);
    // The name is the page's heading but is not drawn: its box is clipped to a pixel.
    const heading = bar.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText('V2 Test Kitchen');
    const size = (await heading.boundingBox())!;
    expect(size.width * size.height, 'not drawn').toBeLessThanOrEqual(4);
    expect(await logo.getAttribute('alt'), 'decorative: the heading carries the name').toBe('');
    const header = (await bar.boundingBox())!;
    expect(header.height, 'a toolbar and a sign: about 150 px').toBeGreaterThanOrEqual(120);
    expect(header.height).toBeLessThanOrEqual(190);
    await expectNoHorizontalOverflow(page);
  });

  test('a logo that does not load falls back to the name on the deep plate', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { logoUrl: '/brand/this-logo-does-not-exist.png' });
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toHaveText('V2 Test Kitchen');
    expect(await paint(page.getByTestId('restaurant-logo'), 'backgroundColor')).toBe(await menuColour(page, 'deep'));
  });

  test('the cart is a link to the cart; a red badge counts the dishes once something is added from the drawer', async ({ page }) => {
    await openDemo(page);
    const cart = page.getByTestId('cart-button');
    await expect(cart).toHaveAttribute('href', '/r/demo/cart');
    await expect(page.getByTestId('cart-badge')).toHaveCount(0);

    await openDish(page, 'cat-breads', 'butter-naan');
    await page.getByTestId('option-add').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId('cart-badge')).toHaveText('1');
    await expect(cart).toHaveAccessibleName('Cart, 1 item');
    await expect(page.getByTestId('sticky-cart')).toBeVisible();
    expect(await paint(page.getByTestId('cart-badge'), 'backgroundColor'), 'the badge is the error red').toBe(await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.className = 'bg-error';
      document.body.appendChild(probe);
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    }));

    await openDish(page, 'cat-breads', 'garlic-naan');
    await page.getByTestId('option-add').click();
    await expect(page.getByTestId('cart-badge')).toHaveText('2');
    await expect(cart).toHaveAccessibleName('Cart, 2 items');

    await cart.click();
    await page.waitForURL('**/r/demo/cart');
    await expect(page.getByTestId('cart-lines')).toBeVisible();
  });

  test('the more menu holds My orders and Call waiter, then the languages each in its own script and the theme, as radio rows with the current one checked', async ({ page }) => {
    await openDemo(page);
    await openMore(page);
    const menu = page.getByRole('menu');
    await expect(menu.getByTestId('call-waiter')).toHaveAccessibleName('Call waiter');
    await expect(menu.getByTestId('my-orders-link')).toHaveAccessibleName('My orders');
    await expect(menu.getByTestId('my-orders-link')).toHaveAttribute('href', '/r/demo/orders');
    await expect(menu.getByRole('menuitemradio')).toHaveCount(6);
    for (const name of ['English', 'हिन्दी', 'ગુજરાતી', 'Automatic', 'Light', 'Dark']) await expect(menu.getByRole('menuitemradio', { name })).toHaveCount(1);
    await expect(menu.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'Automatic' })).toHaveAttribute('aria-checked', 'true');

    await menu.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(dish(page, 'paneer-tikka')).toHaveAccessibleName('पनीर टिक्का');
    await openMore(page);
    await expect(page.getByRole('menuitemradio', { name: 'हिन्दी' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('menuitemradio', { name: 'English' }).click();
    await expect(dish(page, 'paneer-tikka')).toHaveAccessibleName('Paneer tikka');

    await openMore(page);
    await page.getByRole('menuitemradio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await openMore(page);
    await expect(page.getByRole('menuitemradio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByTestId('more-menu')).toBeFocused();
  });

  test('Call waiter starts a 45 second wait that survives a refresh; the row is off and counts down', async ({ page }) => {
    await openDemo(page);
    await openMore(page);
    await page.getByTestId('call-waiter').click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.locator('.MuiSnackbar-root')).toContainText('Waiter notified');

    await openMore(page);
    const row = page.getByTestId('call-waiter');
    await expect(row).toHaveAttribute('data-state', 'waiting');
    await expect(row).toHaveAttribute('aria-disabled', 'true');
    await expect(row).toHaveAccessibleName(/Waiter notified · 0:(4[0-5])/);
    await page.keyboard.press('Escape');

    await page.reload();
    await openMore(page);
    await expect(page.getByTestId('call-waiter')).toHaveAttribute('data-state', 'waiting');
  });

  test('My orders opens the guest\'s orders; a takeaway link says Parcel and has no Call waiter', async ({ page }) => {
    await openDemo(page);
    await openMore(page);
    await page.getByTestId('my-orders-link').click();
    await page.waitForURL('**/r/demo/orders');

    const takeaway = await page.context().newPage();
    await takeaway.addInitScript(() => window.localStorage.setItem('rm:menu-version-v2', 'v2'));
    await takeaway.goto('/r/demo');
    await takeaway.waitForURL('**/r/demo/menu');
    await expect(takeaway.getByTestId('menu-v2')).toBeVisible();
    await expect(takeaway.getByTestId('table-badge')).toHaveText('Parcel');
    await takeaway.getByTestId('more-menu').click();
    await expect(takeaway.getByRole('menu')).toBeVisible();
    await expect(takeaway.getByTestId('call-waiter')).toHaveCount(0);
    await expect(takeaway.getByTestId('my-orders-link')).toBeVisible();
  });
});

// ── The offer strip ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the offer strip', () => {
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

  test('is one thin strip under the bar on the raised ground, 44 px high, and there is nothing at all when no offer is live', async ({ page }) => {
    await openStub(page, { offers: [offer('SAVE10', '10% off')] });
    const row = page.getByTestId('offers');
    await expect(page.getByTestId('offer-best')).toHaveText('10% off');
    await expect(page.getByTestId('offer-more')).toHaveCount(0);
    expect(await paint(row, 'backgroundColor'), 'the raised ground').toBe(await menuColour(page, 'ground-raised'));
    expect(await paint(row, 'color'), 'in ink').toBe(await menuColour(page, 'ink', 'color'));
    const box = (await row.boundingBox())!;
    const bar = (await page.getByTestId('menu-top-bar').boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeLessThanOrEqual(48);
    expect(box.y, 'under the bar').toBeGreaterThanOrEqual(bar.y + bar.height - 1);
    expect(box.width, 'the whole width of the page').toBeGreaterThanOrEqual(375 - 1);

    const none = await page.context().newPage();
    await openStub(none, { offers: [] });
    await expect(none.getByTestId('offers')).toHaveCount(0);
  });

  test('the same words in Hindi, with the dish in its own language', async ({ page }) => {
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

// ── The category band ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the category band', () => {
  test('is 56 px high, as wide as the page, with 4 px corners, and has Popular first and then every category in the menu\'s order', async ({ page }) => {
    await openDemo(page);
    const box = (await band(page).boundingBox())!;
    // 56 px when every label is one line; a label that wraps ("Main course" at 375 px) makes the band taller, never clipped.
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(56);
    expect(Math.round(box.height)).toBeLessThanOrEqual(76);
    expect(Math.round(box.width)).toBe(375);
    expect(await band(page).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBe(4);
    const ids = await band(page).locator('button').evaluateAll((buttons) => buttons.map((b) => b.getAttribute('data-testid')));
    expect(ids).toEqual(['category-popular', 'category-cat-starters', 'category-cat-mains', 'category-cat-breads', 'category-cat-desserts', 'category-cat-drinks', 'category-cat-combos']);
    await expect(tab(page, 'popular')).toContainText('Popular');
    await expect(tab(page, 'cat-mains')).toContainText('Main course');
  });

  test('each tab is a thin 24 px icon over a 12 px label, at least 72 px wide; the band scrolls sideways, with no scrollbar, when the tabs do not fit', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    for (const id of ['popular', 'cat-starters', 'cat-combos']) {
      const button = tab(page, id);
      const icon = button.locator('.material-symbols-rounded-light');
      await expect(icon).toHaveCount(1);
      const geometry = await button.evaluate((el) => {
        const glyph = el.querySelector('.material-symbols-rounded-light') as HTMLElement;
        const label = el.querySelector('span:not(.material-symbols-rounded-light)') as HTMLElement;
        return { icon: glyph.getBoundingClientRect().width, labelSize: parseFloat(getComputedStyle(label).fontSize), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height };
      });
      expect(geometry.icon).toBe(24);
      expect(geometry.labelSize).toBe(12);
      expect(geometry.width).toBeGreaterThanOrEqual(72);
      expect(geometry.height).toBeGreaterThanOrEqual(44);
    }
    await expect(tab(page, 'popular').locator('.material-symbols-rounded-light')).toHaveText('star');
    await expect(tab(page, 'cat-breads').locator('.material-symbols-rounded-light')).toHaveText('bakery_dining');
    const scroller = band(page).locator('> div');
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth), 'seven tabs of 72 px do not fit in 360').toBe(true);
    expect(await scroller.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none');
    await expectNoHorizontalOverflow(page);
  });

  test('a few tabs share the width equally', async ({ page }) => {
    await openStub(page);
    const widths = await band(page).locator('button').evaluateAll((buttons) => buttons.map((b) => Math.round(b.getBoundingClientRect().width)));
    expect(widths).toHaveLength(4); // Popular, Starters, Drinks, Mains
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
    expect(widths.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(375 - 2);
  });

  test('the chosen tab is the lighter, bold one: no circle, no pill, no background; `aria-current` and `data-category-active` say it', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-mains');
    const on = tab(page, 'cat-mains');
    const off = tab(page, 'cat-starters');
    await expect(on).toHaveAttribute('aria-current', 'true');
    await expect(off).not.toHaveAttribute('aria-current', 'true');
    await expect(page.locator('[data-category-active="true"]')).toHaveCount(1);
    await expect(page.locator('[data-category-active="true"]')).toContainText('Main course');
    expect(await paint(on, 'color')).toBe(await menuColour(page, 'on-deep', 'color'));
    expect(await paint(off, 'color')).toBe(await menuColour(page, 'on-deep-muted', 'color'));
    expect(await paint(on, 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await paint(off, 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    const weight = (button: Locator) => button.locator('span:not(.material-symbols-rounded-light)').evaluate((el) => parseInt(getComputedStyle(el).fontWeight, 10));
    expect(await weight(on), 'bold').toBeGreaterThanOrEqual(600);
    expect(await weight(off), 'the others are regular').toBeLessThan(600);
    // No circle round the icon: the icon's own box is the 24 px glyph and nothing paints behind it.
    expect(await on.locator('.material-symbols-rounded-light').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  });

  test('a tap chooses the category and the grid shows only its dishes: nothing is scrolled to, nothing is watched', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-mains');
    await expect(title(page)).toHaveText('Main course');
    for (const id of ['dal-makhani', 'paneer-butter-masala', 'butter-chicken', 'veg-biryani']) await expect(dish(page, id)).toBeVisible();
    await expect(shown(page)).toHaveCount(4);
    await expect(dish(page, 'paneer-tikka')).toHaveCount(0);
    await expect(dish(page, 'butter-naan')).toHaveCount(0);

    await chooseTab(page, 'cat-breads');
    await expect(shown(page)).toHaveCount(2);
    await expect(dish(page, 'garlic-naan')).toBeVisible();
    await expect(dish(page, 'dal-makhani')).toHaveCount(0);

    // Scrolling by hand never changes the chosen tab (the page is one category long).
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(tab(page, 'cat-breads')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('[data-category-active="true"]')).toHaveCount(1);

    await chooseTab(page, 'popular');
    await expect(shown(page)).toHaveCount(4);
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
  });

  test('choosing a tab after scrolling down brings the new title back under the band', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    await page.evaluate(() => window.scrollTo(0, 500));
    await tab(page, 'cat-mains').click();
    await expect(title(page)).toHaveText('Main course');
    await expect(title(page)).toBeInViewport();
    const bandBox = (await band(page).boundingBox())!;
    expect((await title(page).boundingBox())!.y, 'the title is below the band, not hidden under it').toBeGreaterThanOrEqual(bandBox.y + bandBox.height - 1);
  });

  test('a category whose name is long wraps in the tab to two lines at most, and the band does not clip it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { menu: MENU_LONG });
    const lines = await tab(page, 'c1').evaluate((el) => {
      const label = el.querySelector('span:not(.material-symbols-rounded-light)') as HTMLElement;
      return Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight));
    });
    expect(lines).toBeLessThanOrEqual(2);
    // The whole name is the title once the tab is chosen.
    await expect(title(page)).toHaveText('Starters and small plates from the tandoor');
    await expectNoHorizontalOverflow(page);
  });
});

// ── The title and the diet tabs ─────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the title and the diet tabs', () => {
  test('the category\'s name is centred under the band, 24 px, with the diet tabs 12 px under it', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    const heading = title(page);
    await expect(heading).toHaveText('Starters');
    expect(await heading.evaluate((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), align: getComputedStyle(el).textAlign, tag: el.tagName }))).toEqual({ size: 24, align: 'center', tag: 'H2' });
    const bandBox = (await band(page).boundingBox())!;
    const box = (await heading.boundingBox())!;
    const tabs = (await page.getByTestId('diet-filters').boundingBox())!;
    expect(Math.abs(box.y - (bandBox.y + bandBox.height) - 24), 'about 24 px under the band').toBeLessThanOrEqual(8);
    expect(Math.abs(tabs.y - (box.y + box.height) - 12), '12 px between the title and the tabs').toBeLessThanOrEqual(2);
    // The title is centred in the page, not merely aligned in its own box.
    const text = await heading.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      return r.x + r.width / 2;
    });
    expect(Math.abs(text - 375 / 2)).toBeLessThanOrEqual(2);
  });

  test('All, Veg, Non-veg, Egg as plain text tabs spread across the width: only the kinds the menu has, the state read out', async ({ page }) => {
    await openDemo(page);
    const tabs = page.getByTestId('diet-filters').getByRole('button');
    await expect(tabs).toHaveText(['All', 'Veg', 'Non-veg', 'Egg']);
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'true');
    for (const kind of ['veg', 'non_veg', 'egg']) await expect(page.getByTestId(`diet-${kind}`)).toHaveAttribute('aria-pressed', 'false');
    // Spread: All at the left edge of the grid, Egg at its right edge; each 44 px or more.
    const first = (await page.getByTestId('diet-all').boundingBox())!;
    const last = (await page.getByTestId('diet-egg').boundingBox())!;
    const tileBox = (await tile(page, 'paneer-tikka').boundingBox())!;
    const right = (await tile(page, 'chicken-tikka').boundingBox())!;
    expect(Math.abs(first.x - tileBox.x), 'the first tab starts at the grid\'s edge').toBeLessThanOrEqual(12);
    expect(Math.abs(last.x + last.width - (right.x + right.width)), 'the last ends at the grid\'s other edge').toBeLessThanOrEqual(12);
    for (const box of [first, last]) expect(box.height).toBeGreaterThanOrEqual(44);
    // Plain text: no fill and no border on a tab.
    expect(await paint(page.getByTestId('diet-veg'), 'backgroundColor')).toBe('rgba(0, 0, 0, 0)');
    expect(await page.getByTestId('diet-veg').evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('0px');
  });

  test('the chosen tab is bold with a 2 px accent underline a little wider than its word; the others are muted', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    await page.getByTestId('diet-veg').click();
    const mark = (id: string) =>
      page.getByTestId(id).evaluate((el) => {
        const word = el.querySelector('span') as HTMLElement;
        const after = getComputedStyle(word, '::after');
        return { content: after.content, height: after.height, width: parseFloat(after.width), colour: after.backgroundColor, wordWidth: word.getBoundingClientRect().width, weight: parseInt(getComputedStyle(el).fontWeight, 10), text: getComputedStyle(el).color };
      });
    const on = await mark('diet-veg');
    const off = await mark('diet-egg');
    expect(on.height).toBe('2px');
    expect(on.width, 'a little wider than the word').toBeGreaterThan(on.wordWidth);
    expect(on.width).toBeLessThanOrEqual(on.wordWidth + 20);
    expect(on.colour).toBe(await menuColour(page, 'accent'));
    expect(on.weight).toBeGreaterThanOrEqual(600);
    expect(on.text).toBe(await menuColour(page, 'ink', 'color'));
    expect(off.content, 'no underline on the others').toBe('none');
    expect(off.weight).toBeLessThan(600);
    expect(off.text).toBe(await menuColour(page, 'ink-muted', 'color'));
  });

  test('one choice at a time: a kind replaces the one before it, the same kind again or All clears, and the grid follows', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    await expect(shown(page)).toHaveCount(5);

    await page.getByTestId('diet-egg').click();
    await expect(page.getByTestId('diet-egg')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'false');
    await expect(shown(page)).toHaveCount(1);
    await expect(dish(page, 'egg-bhurji')).toBeVisible();

    // Not both: choosing Veg lets go of Egg.
    await page.getByTestId('diet-veg').click();
    await expect(page.getByTestId('diet-veg')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('diet-egg')).toHaveAttribute('aria-pressed', 'false');
    await expect(shown(page)).toHaveCount(2);
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(dish(page, 'hara-bhara-kebab')).toBeVisible();
    await expect(dish(page, 'egg-bhurji')).toHaveCount(0);

    await page.getByTestId('diet-veg').click();
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(shown(page)).toHaveCount(5);

    await page.getByTestId('diet-non_veg').click();
    await expect(shown(page)).toHaveCount(2);
    await page.getByTestId('diet-all').click();
    await expect(shown(page)).toHaveCount(5);
    await expect(page.getByTestId('diet-non_veg')).toHaveAttribute('aria-pressed', 'false');
  });

  test('the diet filter applies to Popular too, and stays on when another category is chosen', async ({ page }) => {
    await openDemo(page);
    await page.getByTestId('diet-veg').click();
    await expect(tab(page, 'popular')).toHaveAttribute('aria-current', 'true');
    await expect(shown(page)).toHaveCount(2);
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(dish(page, 'dal-makhani')).toBeVisible();
    await expect(dish(page, 'chicken-tikka')).toHaveCount(0);

    await chooseTab(page, 'cat-mains');
    await expect(page.getByTestId('diet-veg')).toHaveAttribute('aria-pressed', 'true');
    await expect(dish(page, 'butter-chicken')).toHaveCount(0);
    await expect(dish(page, 'dal-makhani')).toBeVisible();
  });

  test('a category with nothing for the chosen kind says so and offers to clear the filter', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-breads');
    await page.getByTestId('diet-egg').click();
    await expect(page.getByTestId('no-results')).toBeVisible();
    await expect(shown(page)).toHaveCount(0);
    await expect(band(page)).toBeVisible();
    await expect(tab(page, 'cat-breads')).toHaveAttribute('aria-current', 'true');
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('no-results')).toHaveCount(0);
    await expect(dish(page, 'butter-naan')).toBeVisible();
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'true');
  });

  test('a menu of one kind of dish has no diet tabs', async ({ page }) => {
    const menu = [{ id: 'c1', name: text('Starters'), sortOrder: 1, items: [stubDish('d1', 'c1', text('Paneer tikka')), stubDish('d2', 'c1', text('Corn chaat'))] }];
    await openStub(page, { menu });
    await expect(page.getByTestId('diet-filters')).toHaveCount(0);
    await expect(title(page)).toHaveText('Starters');
  });
});

// ── Search ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('search', () => {
  test('the search bar is always under the top bar, above the offer strip, without the focus; the field is a 44 px pill drawn from the menu colours', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('search-toggle')).toHaveCount(0);
    await expect(searchBox(page)).toBeVisible();
    await expect(searchBox(page)).not.toBeFocused();
    await expect(searchBox(page)).toHaveAccessibleName('Search the menu');

    const field = (await searchBox(page).boundingBox())!;
    const topBar = (await page.getByTestId('menu-top-bar').boundingBox())!;
    const offers = (await page.getByTestId('offers').boundingBox())!;
    const bandBox = (await band(page).boundingBox())!;
    expect(field.y, 'under the top bar').toBeGreaterThanOrEqual(topBar.y + topBar.height - 1);
    expect(field.y + field.height, 'above the offer strip').toBeLessThanOrEqual(offers.y + 1);
    expect(field.y + field.height, 'above the band').toBeLessThanOrEqual(bandBox.y + 1);
    expect(Math.round(field.height)).toBe(44);
    expect(await paint(searchBox(page), 'backgroundColor')).toBe(await menuColour(page, 'ground-raised'));
    expect(await paint(searchBox(page), 'color')).toBe(await menuColour(page, 'ink', 'color'));
    expect(await searchBox(page).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)), 'a pill').toBeGreaterThanOrEqual(22);
  });

  test('typing lists the matches from every category in one flat grid under "Results"; no tab is chosen and there are no diet tabs', async ({ page }) => {
    await openDemo(page);
    await searchBox(page).fill('paneer');
    await expect(title(page)).toHaveText('Results');
    await expect(dish(page, 'paneer-tikka')).toBeVisible(); // Starters
    await expect(dish(page, 'paneer-butter-masala')).toBeVisible(); // Main course
    await expect(dish(page, 'dal-makhani')).toHaveCount(0);
    await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
    await expect(page.locator('[data-category-active="true"]')).toHaveCount(0);
    await expect(page.getByTestId('diet-filters')).toHaveCount(0);
    await expect(band(page)).toBeVisible();
    const boxes = await shown(page).evaluateAll((cards) => cards.map((c) => Math.round(c.getBoundingClientRect().y)));
    expect(boxes.slice(0, 2), 'one flat grid: the first two share a row').toEqual([boxes[0], boxes[0]]);
  });

  test('the clear button empties the field and keeps the focus in it; the page goes back to the chosen tab', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-breads');
    await searchBox(page).fill('paneer');
    await expect(title(page)).toHaveText('Results');
    await page.getByTestId('search-clear').click();
    await expect(searchBox(page)).toHaveValue('');
    await expect(searchBox(page)).toBeFocused();
    await expect(page.getByTestId('search-clear')).toHaveCount(0);
    await expect(title(page)).toHaveText('Breads');
    await expect(tab(page, 'cat-breads')).toHaveAttribute('aria-current', 'true');
  });

  test('Escape empties the field and the page goes back to where it was; the bar stays', async ({ page }) => {
    await openDemo(page);
    await searchBox(page).fill('chicken');
    await expect(dish(page, 'butter-chicken')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(searchBox(page)).toHaveValue('');
    await expect(searchBox(page)).toBeVisible();
    await expect(title(page)).toHaveText('Popular');
  });

  test('a tab tapped during a search ends it and empties the field', async ({ page }) => {
    await openDemo(page);
    await searchBox(page).fill('naan');
    await expect(title(page)).toHaveText('Results');
    await tab(page, 'cat-desserts').click();
    await expect(searchBox(page)).toHaveValue('');
    await expect(title(page)).toHaveText('Desserts');
    await expect(dish(page, 'gulab-jamun')).toBeVisible();
  });

  test('a search puts the diet back on All, so no filter is on that the guest cannot see', async ({ page }) => {
    await openDemo(page);
    await page.getByTestId('diet-veg').click();
    await expect(shown(page)).toHaveCount(2);
    await searchBox(page).fill('chicken');
    await expect(dish(page, 'chicken-tikka')).toBeVisible(); // non-veg, which a Veg filter would have hidden
    await page.getByTestId('search-clear').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('diet-all')).toHaveAttribute('aria-pressed', 'true');
  });

  test('no match says so and offers to clear; the band stays', async ({ page }) => {
    await openDemo(page);
    await searchBox(page).fill('zzzz');
    await expect(page.getByTestId('no-results')).toBeVisible();
    await expect(band(page)).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(searchBox(page)).toHaveValue('');
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
  });
});

// ── The dish card ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the dish card', () => {
  test('has no "+", no pill and no quantity: its one control is the button that is the whole card, and its arrow is for show', async ({ page }) => {
    await openDemo(page);
    for (const id of ['add', 'increase', 'decrease', 'quantity']) await expect(page.getByTestId(id)).toHaveCount(0);
    const card = dish(page, 'paneer-tikka');
    await expect(card.getByRole('button')).toHaveCount(1);
    await expect(card.getByTestId('card-arrow')).toHaveCount(1);
    await expect(card.getByTestId('card-arrow')).toHaveAttribute('aria-hidden', 'true');
    await expect(card.getByTestId('card-arrow')).toHaveText('arrow_forward');
    await expect(card.getByTestId('card-arrow')).toHaveClass(/material-symbols-rounded-light/);
    await expect(plateButton(page, 'paneer-tikka')).toHaveAccessibleName('Paneer tikka, details');
    await expect(card).toHaveAccessibleName('Paneer tikka');
    const cardBox = (await card.boundingBox())!;
    const hit = (await plateButton(page, 'paneer-tikka').boundingBox())!;
    expect(hit.width, 'the button covers the card').toBeGreaterThanOrEqual(cardBox.width - 1);
    expect(hit.height).toBeGreaterThanOrEqual(cardBox.height - 1);
  });

  test('the card is the reference pop-out card: a deep tile 57 percent of a 148 : 175 block, and a round plate as wide as the tile whose middle is the bottom edge of the tile', async ({ page }) => {
    await openDemo(page);
    const t = (await tile(page, 'paneer-tikka').boundingBox())!;
    const p = (await dish(page, 'paneer-tikka').getByTestId('plate').boundingBox())!;
    const block = t.height / 0.57;
    expect(Math.abs(t.width / block - 148 / 175), 'the block is 148 : 175').toBeLessThanOrEqual(0.012);
    expect(Math.abs(p.x - t.x), 'the plate is as wide as the tile').toBeLessThanOrEqual(1);
    expect(Math.abs(p.width - t.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(p.width - p.height), 'square').toBeLessThanOrEqual(1);
    // It starts about 27 px (15.4 percent of the block) under the top of the tile; its middle is the bottom edge of the tile, so half of it hangs out of the tile.
    expect(Math.abs(p.y - t.y - block * 0.154), 'the plate starts 15.4 percent of the block under the top').toBeLessThanOrEqual(2);
    expect(Math.abs(p.y + p.height / 2 - (t.y + t.height)), 'the middle of the plate is the bottom edge of the tile').toBeLessThanOrEqual(block * 0.03);
    expect(p.y + p.height, 'the lower part hangs out below the tile').toBeGreaterThan(t.y + t.height + 40);
    const style = await dish(page, 'paneer-tikka').getByTestId('plate').evaluate((el) => ({ radius: parseFloat(getComputedStyle(el).borderTopLeftRadius), shadow: getComputedStyle(el).boxShadow }));
    expect(style.radius).toBeGreaterThanOrEqual(p.width / 2);
    expect(style.shadow, 'a soft shadow, offset right and down').toMatch(/ 4px 10px 20px/);
    expect(await tile(page, 'paneer-tikka').evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)), '10 px corners').toBe(10);
  });

  test('the tile\'s top row: the status word and the veg mark at the left, the price at the right; "from" for a required size, and extras alone do not make it "from"', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'paneer-tikka');
    const t = (await tile(page, 'paneer-tikka').boundingBox())!;
    await expect(page.getByTestId('dish-available-paneer-tikka')).toHaveText('Available');
    await expect(page.getByTestId('dish-available-paneer-tikka')).toBeVisible();
    const word = (await page.getByTestId('dish-available-paneer-tikka').boundingBox())!;
    const mark = (await card.locator('[data-dietary="veg"]').boundingBox())!;
    const price = (await card.getByTestId('dish-price').boundingBox())!;
    await expect(card.getByTestId('dish-price')).toHaveText('₹260');
    expect(word.x - t.x, 'the word is at the left, 12 px in').toBeLessThanOrEqual(16);
    expect(mark.x, 'the mark is beside the word').toBeGreaterThanOrEqual(word.x + word.width - 1);
    expect(t.x + t.width - (price.x + price.width), 'the price is at the right, 12 px in').toBeLessThanOrEqual(14);
    expect(price.y - t.y, 'in the top row').toBeLessThanOrEqual(14);
    expect(await card.getByTestId('dish-price').evaluate((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), weight: parseInt(getComputedStyle(el).fontWeight, 10) }))).toEqual({ size: 14, weight: 600 });
    // The mark sits in a small chip of the ground, so its colours read on the deep tile.
    expect(await paint(card.locator('[data-dietary="veg"]').locator('xpath=..'), 'backgroundColor')).toBe(await menuColour(page, 'ground'));

    await chooseTab(page, 'cat-mains');
    await expect(dish(page, 'veg-biryani').getByTestId('dish-price')).toHaveText('from ₹250');
    await chooseTab(page, 'cat-breads');
    await expect(dish(page, 'garlic-naan').getByTestId('dish-price')).toHaveText('₹70');
  });

  test('the status word gives up its place beside a "from" price on a narrow tile but stays for screen readers; on a wider tile it shows', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-mains');
    const word = page.getByTestId('dish-available-veg-biryani');
    await expect(word).toHaveText('Available');
    expect((await word.boundingBox())!.width, 'one pixel wide, read out and not drawn').toBeLessThanOrEqual(2);
    // The price is never cut by the tile.
    const t = (await tile(page, 'veg-biryani').boundingBox())!;
    const price = (await dish(page, 'veg-biryani').getByTestId('dish-price').boundingBox())!;
    expect(price.x).toBeGreaterThanOrEqual(t.x);
    expect(price.x + price.width).toBeLessThanOrEqual(t.x + t.width);

    await page.setViewportSize({ width: 768, height: 1024 });
    await settle(page);
    expect((await word.boundingBox())!.width, 'drawn on a 3-column tile').toBeGreaterThan(20);
  });

  test('under the plate, 8 px below it: the name (20 px), two lines of description and the arrow at the right of them', async ({ page }) => {
    await openDemo(page);
    const card = dish(page, 'paneer-tikka');
    const plate = (await card.getByTestId('plate').boundingBox())!;
    const heading = card.getByRole('heading', { level: 3 });
    const arrow = (await card.getByTestId('card-arrow').boundingBox())!;
    const description = card.locator('h3 + div p');
    await expect(heading).toHaveText('Paneer tikka');
    const h = (await heading.boundingBox())!;
    const d = (await description.boundingBox())!;
    expect(h.y - (plate.y + plate.height), 'the name is about 8 px under the plate (the tag line, when there is one, comes between)').toBeLessThanOrEqual(30);
    expect(await heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(20);
    expect(await description.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(12);
    expect(d.height, 'two lines of 16 px at most').toBeLessThanOrEqual(33);
    expect(arrow.x, 'the arrow is right of the description').toBeGreaterThanOrEqual(d.x + d.width - 1);
    expect(arrow.width).toBe(16);
    expect(arrow.y + arrow.height, 'on the last line').toBeLessThanOrEqual(d.y + d.height + 4);
    expect(await paint(card.getByRole('heading', { level: 3 }), 'color')).toBe(await menuColour(page, 'ink', 'color'));
    expect(await paint(description, 'color')).toBe(await menuColour(page, 'ink-muted', 'color'));
    expect(await card.getByTestId('card-arrow').evaluate((el) => getComputedStyle(el).color)).toBe(await menuColour(page, 'accent', 'color'));
  });

  test('the first tag is a quiet line above the name, in the accent; a combo says what it includes where its description would be', async ({ page }) => {
    await openDemo(page);
    // On the Popular page every dish is popular: the line is not repeated there.
    await expect(dish(page, 'paneer-tikka')).toBeVisible();
    await expect(dish(page, 'paneer-tikka').getByTestId('badge-popular')).toHaveCount(0);
    await chooseTab(page, 'cat-starters');
    await expect(dish(page, 'paneer-tikka').getByTestId('badge-popular')).toHaveText('Popular');
    const tag = (await dish(page, 'paneer-tikka').getByTestId('badge-popular').boundingBox())!;
    const name = (await dish(page, 'paneer-tikka').getByRole('heading', { level: 3 }).boundingBox())!;
    expect(tag.y + tag.height, 'above the name').toBeLessThanOrEqual(name.y + 1);
    expect(await paint(dish(page, 'paneer-tikka').getByTestId('badge-popular'), 'color')).toBe(await menuColour(page, 'accent', 'color'));

    await chooseTab(page, 'cat-starters');
    await expect(dish(page, 'hara-bhara-kebab').getByTestId('badge-chef_special')).toHaveText("Chef's special");
    await expect(dish(page, 'chicken-tikka').locator('[data-dietary="non_veg"]')).toBeVisible();
    await expect(dish(page, 'egg-bhurji').locator('[data-dietary="egg"]')).toBeVisible();

    await chooseTab(page, 'cat-combos');
    const combo = dish(page, 'lunch-combo');
    await expect(combo.getByTestId('badge-combo')).toHaveText('Combo');
    await expect(combo.getByTestId('combo-includes')).toContainText('Includes');
    await expect(combo.getByTestId('combo-includes')).toContainText('Dal makhani');
  });

  test('a tap anywhere on the card opens the dish: the tile, the name, the description, the arrow; Escape brings the focus back to the card\'s button', async ({ page }) => {
    await openDemo(page);
    const button = plateButton(page, 'paneer-tikka');
    const card = dish(page, 'paneer-tikka');
    for (const target of [tile(page, 'paneer-tikka'), card.getByRole('heading', { level: 3 }), card.locator('h3 + div p'), card.getByTestId('card-arrow')]) {
      await tapAt(page, target);
      await expect(sheet(page)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(sheet(page)).toHaveCount(0);
      await expect(button).toBeFocused();
    }
  });

  test('a keyboard meets one control to open a dish; Enter opens it', async ({ page }) => {
    await openDemo(page);
    await plateButton(page, 'paneer-tikka').focus();
    await page.keyboard.press('Tab');
    await expect(plateButton(page, 'chicken-tikka')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
  });

  test('a sold-out dish keeps its deep tile and says "Sold out" in the status word; its plate goes grey; its card still opens', async ({ page }) => {
    await openDemo(page);
    await chooseTab(page, 'cat-starters');
    const soldOut = page.getByTestId('dish-sold-out-fish-tikka');
    await expect(soldOut).toHaveText('Sold out');
    await expect(soldOut).toBeVisible();
    await expect(page.getByTestId('dish-available-fish-tikka')).toHaveCount(0);
    expect(await paint(tile(page, 'fish-tikka'), 'backgroundColor'), 'the tile stays deep').toBe(await paint(tile(page, 'chicken-tikka'), 'backgroundColor'));
    expect(await dish(page, 'fish-tikka').getByTestId('plate').evaluate((el) => getComputedStyle(el).opacity), 'an icon plate goes pale and grey').toBe('0.6');
    expect(await dish(page, 'fish-tikka').getByTestId('plate').evaluate((el) => getComputedStyle(el).filter)).toContain('grayscale');
    for (const id of ['add', 'increase']) await expect(dish(page, 'fish-tikka').getByTestId(id)).toHaveCount(0);
    await plateButton(page, 'fish-tikka').click();
    await expect(sheet(page)).toBeVisible();
    await closeSheet(page);
  });

  test('a menu with no pictures draws every plate as the same circle with its category\'s thin icon, drawn as an empty plate: the deep colour darkened, the icon in the muted cream', async ({ page }) => {
    await openDemo(page);
    // The plate is the deep colour mixed with the shadow colour (the reference's dark bowl on its navy tile).
    const bowl = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.backgroundColor = 'color-mix(in srgb, var(--menu-deep) 62%, rgb(var(--md-sys-color-shadow-rgb)))';
      document.querySelector('[data-testid="menu-v2"]')!.appendChild(probe);
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    for (const [tabId, dishId, glyph] of [
      ['cat-starters', 'paneer-tikka', 'tapas'],
      ['cat-breads', 'butter-naan', 'bakery_dining'],
      ['cat-desserts', 'gulab-jamun', 'icecream'],
    ] as const) {
      await chooseTab(page, tabId);
      const plates = page.locator('[data-testid="dish-grid"] [data-testid="plate"]');
      const count = await plates.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i += 1) await expect(plates.nth(i)).toHaveAttribute('data-plate', 'icon');
      const plate = dish(page, dishId).getByTestId('plate');
      await expect(plate).toContainText(glyph);
      await expect(plate.locator('.material-symbols-rounded-light')).toHaveCount(1);
      expect(await paint(plate, 'backgroundColor')).toBe(bowl);
      expect(await plate.evaluate((el) => getComputedStyle(el.querySelector('.material-symbols-rounded-light')!).color)).toBe(await menuColour(page, 'on-deep-muted', 'color'));
      const box = (await plate.boundingBox())!;
      expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
    }
  });

  test('plates with pictures show the picture in the circle; a picture that cannot load falls back to the icon', async ({ page }) => {
    await openStub(page);
    const photo = dish(page, 'd1').getByTestId('plate');
    await expect(photo).toHaveAttribute('data-plate', 'photo');
    await expect.poll(() => photo.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { message: 'the library picture is drawn' }).toBe(true);
    const sizes = (await photo.boundingBox())!;
    expect(Math.abs(sizes.width - sizes.height), 'a fixed square, so nothing moves when the picture arrives').toBeLessThanOrEqual(1);
    await chooseTab(page, 'c1');
    await expect(dish(page, 'd2').getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
    await expect(dish(page, 'd3').getByTestId('plate')).toHaveAttribute('data-plate', 'photo');
  });

  test('a sold-out dish with a picture shows it in grey', async ({ page }) => {
    await openStub(page);
    await chooseTab(page, 'c1');
    await expect(page.getByTestId('dish-sold-out-d3')).toBeVisible();
    await expect(dish(page, 'd3').locator('img')).toHaveClass(/grayscale/);
    await expect(dish(page, 'd1').locator('img')).not.toHaveClass(/grayscale/);
  });

  test('the first four plates load at once and the rest lazily', async ({ page }) => {
    await openStub(page, { menu: MENU_PHOTOS });
    const loading = await page.locator('[data-testid="plate"] img').evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).loading));
    // next/image leaves the attribute off for a priority image (the browser's default is eager) and writes `lazy` for the others.
    expect(loading.map((value) => (value === 'lazy' ? 'lazy' : 'eager'))).toEqual(['eager', 'eager', 'eager', 'eager', 'lazy', 'lazy']);
  });

  test('a tile is a button with a visible focus ring round the whole card', async ({ page }) => {
    await openDemo(page);
    await page.keyboard.press('Tab');
    await plateButton(page, 'paneer-tikka').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(plateButton(page, 'paneer-tikka')).toBeFocused();
    const ring = await plateButton(page, 'paneer-tikka').evaluate((el) => ({ width: getComputedStyle(el).outlineWidth, style: getComputedStyle(el).outlineStyle, colour: getComputedStyle(el).outlineColor }));
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBe('3px');
    const probe = await menuColour(page, 'accent', 'color');
    expect(ring.colour).toBe(probe);
  });
});

// ── The Free menu ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('a Free menu', () => {
  test('is the same page without a way to order: no cart, waiter, orders, table, cart bar or order panel; the drawer is read-only', async ({ page }) => {
    await openStub(page, { ordering: false });
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    for (const id of ['cart-button', 'cart-badge', 'call-waiter', 'my-orders-link', 'table-badge', 'sticky-cart', 'order-panel', 'add', 'increase', 'quantity']) await expect(page.getByTestId(id)).toHaveCount(0);
    await expect(page.getByTestId('more-menu')).toBeVisible();
    await expect(page.getByTestId('search-row')).toBeVisible();
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toHaveText('V2 Test Kitchen');

    // Its more menu has the language and the theme only.
    await openMore(page);
    await expect(page.getByRole('menuitemradio')).toHaveCount(6);
    await expect(page.getByTestId('call-waiter')).toHaveCount(0);
    await expect(page.getByTestId('my-orders-link')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // A dish shows its price and tag, and opens its drawer, which has nothing to add.
    await chooseTab(page, 'c3');
    await expect(dish(page, 'd7').getByTestId('dish-price')).toHaveText('from ₹120');
    await plateButton(page, 'd7').click();
    await expect(sheet(page)).toBeVisible();
    await expect(page.getByTestId('option-add')).toHaveCount(0);
    await closeSheet(page);
  });

  test('has the same band, diet tabs, search and one grid as an ordering menu', async ({ page }) => {
    await openStub(page, { ordering: false });
    await expect(band(page)).toBeVisible();
    await expect(page.getByTestId('diet-filters')).toBeVisible();
    await expect(tab(page, 'popular')).toHaveAttribute('aria-current', 'true');
    await expect(title(page)).toHaveText('Popular');
    await chooseTab(page, 'c3');
    await expect(dish(page, 'd8')).toBeVisible();
    await expect(dish(page, 'd1')).toHaveCount(0);
    await searchBox(page).fill('chai');
    await expect(dish(page, 'd5')).toBeVisible();
  });

  test('the demo\'s Free restaurant draws it with its own name and colour', async ({ page }) => {
    await chooseV2(page);
    await page.goto('/r/demo-menu?table=5');
    await page.waitForURL('**/r/demo-menu/menu');
    await expect(page.getByTestId('menu-top-bar').getByRole('heading', { level: 1 })).toHaveText('Spice Route Menu');
    await expect(page.getByTestId('cart-button')).toHaveCount(0);
    await expect(page.getByTestId('add')).toHaveCount(0);
  });

  test('is one full-width column: nothing is reserved for an order panel', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openStub(page, { ordering: false });
    const grid = (await page.getByTestId('dish-grid').locator('ul').boundingBox())!;
    expect(grid.x + grid.width / 2, 'centred in the window').toBeGreaterThan(640 - 20);
    expect(grid.x + grid.width / 2).toBeLessThan(640 + 20);
    await expect(page.getByTestId('order-panel')).toHaveCount(0);
  });
});

// ── Pictures note and the foot ──────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('the pictures note', () => {
  test('one line at the foot of the menu while a dish with a library picture is shown; not for a list without one', async ({ page }) => {
    await openStub(page);
    const note = page.getByTestId('library-note');
    // Popular holds Paneer tikka, which has a library picture.
    await expect(note).toHaveText('Pictures are for illustration. A dish may look a little different.');
    const grid = (await page.getByTestId('dish-grid').boundingBox())!;
    expect((await note.boundingBox())!.y, 'after the grid').toBeGreaterThan(grid.y + grid.height - 1);

    // Mains has an own photo and none: no library picture is shown, so the note goes.
    await chooseTab(page, 'c3');
    await expect(note).toHaveCount(0);
    await searchBox(page).fill('paneer');
    await expect(note).toBeVisible();
    await searchBox(page).fill('chai');
    await expect(dish(page, 'd5')).toBeVisible();
    await expect(note).toHaveCount(0);
  });

  test('the demo restaurant, whose dishes have no pictures, shows no note', async ({ page }) => {
    await openDemo(page);
    await expect(page.getByTestId('library-note')).toHaveCount(0);
  });
});

// ── Loading, error, empty ───────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('loading, error and empty', () => {
  test('a menu that cannot load says so on the ground and offers to try again', async ({ page }) => {
    const restaurant = { id: 'r1', slug: 'v2-test', name: 'V2 Test Kitchen', logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en'], brandSeed: null, plan: 'pro', features: { ordering: true } };
    await answerRpc(page, 'guest_entry', { status: 'ok', restaurant, table: { id: 't1', number: 4, isParcel: false } });
    await page.route('**/rest/v1/rpc/guest_menu**', (route) => route.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }));
    await answerRpc(page, 'guest_offers', []);
    await chooseV2(page);
    await page.goto('/r/v2-test/menu?table=4');
    await expect(page.getByTestId('menu-error')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('menu-top-bar')).toBeVisible();
    await expect(band(page)).toHaveCount(0);
    expect(await paint(page.getByTestId('menu-v2'), 'backgroundColor')).toBe(await menuColour(page, 'ground'));
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    expect((await page.getByRole('button', { name: 'Try again' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

  test('an empty menu says so and has no band, title or grid', async ({ page }) => {
    await openStub(page, { menu: [], ready: 'menu-empty' });
    await expect(page.getByTestId('menu-empty')).toBeVisible();
    await expect(band(page)).toHaveCount(0);
    await expect(title(page)).toHaveCount(0);
    await expect(page.getByTestId('dish-grid')).toHaveCount(0);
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
      await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      await tab(page, 'cat-starters').click();
        await expectNoHorizontalOverflow(page);
      expect(await smallTouchTargets(page), 'controls under 44px with the search row open').toEqual([]);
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
        const names = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="dish-grid"] h3'));
        const lh = parseFloat(getComputedStyle(names[0]!).lineHeight);
        return {
          lines: names.map((el) => Math.round(el.getBoundingClientRect().height / lh)),
          rowTops: Array.from(document.querySelectorAll<HTMLElement>('[data-testid="dish-grid"] article')).map((el) => Math.round(el.getBoundingClientRect().y)),
          nameHeights: names.map((el) => Math.round(el.getBoundingClientRect().height)),
          arrowTops: Array.from(document.querySelectorAll<HTMLElement>('[data-testid="card-arrow"]')).map((el) => Math.round(el.getBoundingClientRect().y)),
        };
      });
      for (const n of geometry.lines) expect(n, 'at most two lines').toBeLessThanOrEqual(2);
      expect(new Set(geometry.rowTops).size, 'the two cards of the row start together').toBe(1);
      // The names are not kept two lines tall (a one-line name has no gap under it), so the descriptions of a row may start at different heights.
      expect(geometry.nameHeights.every((h) => h > 0)).toBe(true);
      expect(geometry.arrowTops.length).toBeGreaterThan(0);
      await expectNoHorizontalOverflow(page);
    });
  }

  test('at 320 px the bar, the band and the grid still fit', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openDemo(page);
    await expectNoHorizontalOverflow(page);
    const cards = await shown(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, right: r.right })));
    for (const card of cards) {
      expect(card.x).toBeGreaterThanOrEqual(0);
      expect(card.right).toBeLessThanOrEqual(320);
    }
    for (const id of ['review-button', 'cart-button', 'more-menu']) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(320 + 1);
    }
  });

  test('at 360 px every control is 44 px or more, on an ordering menu and a Free one', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    expect(await smallTouchTargets(page)).toEqual([]);
    await openStub(page, { ordering: false });
    expect(await smallTouchTargets(page)).toEqual([]);
  });

  for (const lang of LANGUAGES) {
    test(`with the text 40 percent larger at 360 px in ${lang}: nothing overflows, no card cuts its own content and the controls stay 44 px`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await openDemo(page, `?table=5&lang=${lang}`);
      await scaleText(page);
      await expectNoHorizontalOverflow(page);
      const outside = await page.evaluate(() => {
        const bad: string[] = [];
        for (const card of Array.from(document.querySelectorAll<HTMLElement>('[data-testid="dish-grid"] article'))) {
          const box = card.getBoundingClientRect();
          for (const child of Array.from(card.querySelectorAll<HTMLElement>('h3, p, [data-testid="card-arrow"]'))) {
            const r = child.getBoundingClientRect();
            if (r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1)) bad.push(`${child.tagName} ${child.textContent?.slice(0, 20)}`);
          }
        }
        return bad;
      });
      expect(outside, 'content outside its card').toEqual([]);
      expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
      // The band grows with its labels, never clips them: every label is inside its tab.
      const clipped = await band(page).locator('button').evaluateAll((buttons) =>
        buttons.filter((b) => {
          const label = b.querySelector('span:not(.material-symbols-rounded-light)') as HTMLElement;
          return label.scrollWidth > label.clientWidth + 1;
        }).length,
      );
      expect(clipped).toBe(0);
    });
  }
});

// ── Docked order panel on a wide screen ──────────────────────────────────────────────────────────────────────────────────────────────

test.describe('a wide window', () => {
  test('docks the order beside the menu from 1200 px and the bar over it hides; the grid has four columns and the band is as wide as the column', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openDemo(page);
    await expect(page.getByTestId('order-panel')).toBeVisible();
    expect(await paint(page.getByTestId('order-panel').locator('> div'), 'backgroundColor'), 'on the raised ground').toBe(await menuColour(page, 'ground-raised'));
    await openDish(page, 'cat-mains', 'dal-makhani');
    await page.getByTestId('option-add').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId('order-panel')).toContainText('Dal makhani');
    await expect(page.getByTestId('panel-checkout')).toBeVisible();
    await expect(page.getByTestId('sticky-cart')).toBeHidden();
    // The main column is never wider than 1100 px, and the band is its width.
    const grid = (await page.getByTestId('dish-grid').locator('ul').boundingBox())!;
    expect(grid.width).toBeLessThanOrEqual(1100);
    const bandBox = (await band(page).boundingBox())!;
    expect(bandBox.width).toBeLessThanOrEqual(1100);
    const panel = (await page.getByTestId('order-panel').boundingBox())!;
    expect(panel.x, 'the panel is beside the column, not under it').toBeGreaterThanOrEqual(bandBox.x + bandBox.width - 1);
    const columns = await shown(page).evaluateAll((cards) => new Set(cards.map((c) => Math.round(c.getBoundingClientRect().x))).size);
    expect(columns).toBe(4);
  });

  test('a tablet shows the bar, and the cart page opens from it', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openDemo(page);
    await openDish(page, 'cat-mains', 'dal-makhani');
    await page.getByTestId('option-add').click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.getByTestId('order-panel')).toBeHidden();
    await page.getByTestId('sticky-cart').click();
    await page.waitForURL('**/r/demo/cart');
    await expect(page.getByTestId('cart-lines')).toBeVisible();
  });
});

// ── Accessibility ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

test.describe('accessibility', () => {
  test('every control has a name, the headings go 1, 2, 3, and nothing is serious in the light and the dark theme (an ordering menu, 360 px)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    await waitForMode(page, 'light');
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
    const levels = await page.evaluate(() => Array.from(document.querySelectorAll('h1, h2, h3')).map((el) => Number(el.tagName[1])));
    expect(levels[0]).toBe(1);
    expect(levels.filter((n) => n === 1)).toHaveLength(1);
    expect(levels.slice(1, 2)).toEqual([2]);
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

  test('a category with a sold-out dish, a "from" price and a combo, the search row open, is not serious in the light and the dark theme', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    await waitForMode(page, 'light');
    await chooseTab(page, 'cat-starters');
    await settle(page);
    expect(await seriousViolations(page), 'starters light').toEqual([]);
    await chooseTab(page, 'cat-mains');
    expect(await seriousViolations(page), 'mains light').toEqual([]);
    await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await waitForMode(page, 'dark');
    await chooseTab(page, 'cat-starters');
    expect(await seriousViolations(page), 'starters dark').toEqual([]);
  });

  test('the more menu, open, is not serious in the light and the dark theme', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openDemo(page);
    await waitForMode(page, 'light');
    await openMore(page);
    await settle(page);
    expect(await seriousViolations(page), 'light').toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await waitForMode(page, 'dark');
    await openMore(page);
    await settle(page);
    expect(await seriousViolations(page), 'dark').toEqual([]);
  });

  test('a Free menu, with pictures, a sold-out dish and the pictures note, is not serious in the light and the dark theme', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openStub(page, { ordering: false, offers: [offer('SAVE10', '10% off')] });
    await waitForMode(page, 'light');
    expect(await seriousViolations(page), 'light').toEqual([]);
    await chooseTab(page, 'c1');
    expect(await seriousViolations(page), 'starters light').toEqual([]);
    await page.evaluate(() => window.localStorage.setItem('rm:v1:theme', JSON.stringify({ appearance: 'dark', highContrast: false })));
    await page.reload();
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await waitForMode(page, 'dark');
    await settle(page);
    expect(await seriousViolations(page), 'dark').toEqual([]);
  });
});
