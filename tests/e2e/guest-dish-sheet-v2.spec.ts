// The dish drawer of the guest menu (docs/menu/guest-v2-spec.md section 3, docs/menu/CONTRACT-F.md lane F2), opened from the v2 menu (`?menu=v2`): on a phone a drawer that rises
// from the bottom to the full height, from 600 px a centred dialog, from 900 px two columns; the plate, the name and its tags on the cream, then the deep panel with the meta, the
// description, the option groups and a sticky action row (the price large, the quantity pill and the filled Order pill); the browser's Back closes it.
// Two kinds of restaurant: the demo restaurant (its dishes, groups and ids are the ones tests/e2e/ordering.spec.ts reads) for the ordering behaviour, and a restaurant whose menu this
// test answers itself (the live adapter over stubbed calls, like guest-menu-design.spec.ts) where the data must be exactly right: a library picture, a Free plan, names much longer in
// Hindi and Gujarati.
// The page shows ONE category at a time, chosen in the band: a dish is reached by `openDish(page, name)`, which taps the band tab of the dish's category and then the card's button
// (`dish-photo-<id>`, the whole card). Everything with `sheet-` or `option-` is the drawer.
import { test, expect, type Locator, type Page, type Request } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, waitForMode, watchErrors, type Lang } from './helpers/app';

const sheet = (page: Page) => page.getByTestId('option-sheet');
const bar = (page: Page) => page.getByTestId('sheet-action-bar');
const panel = (page: Page) => page.getByTestId('sheet-panel');
const hero = (page: Page) => page.getByTestId('sheet-hero');
const sheetAdd = (page: Page) => page.getByTestId('option-add');
const sheetPrice = (page: Page) => page.getByTestId('sheet-price');
const sheetQuantity = (page: Page) => page.getByTestId('sheet-quantity');
const choice = (page: Page, id: string) => page.getByTestId(`option-choice-${id}`);
const picked = (page: Page, id: string) => choice(page, id).locator('input');
const cardButton = (page: Page, id: string) => page.getByTestId(`dish-photo-${id}`);
const cartBadge = (page: Page) => page.getByTestId('cart-badge');

// Where each dish lives: the category whose band tab shows it. The demo menu (src/lib/services/mock/demo-data.ts) and the stub menu below.
const DISHES: Record<string, { name: string; category: string }> = {
  'paneer-tikka': { name: 'Paneer tikka', category: 'cat-starters' },
  'hara-bhara-kebab': { name: 'Hara bhara kebab', category: 'cat-starters' },
  'fish-tikka': { name: 'Fish tikka', category: 'cat-starters' },
  'dal-makhani': { name: 'Dal makhani', category: 'cat-mains' },
  'paneer-butter-masala': { name: 'Paneer butter masala', category: 'cat-mains' },
  'veg-biryani': { name: 'Veg biryani', category: 'cat-mains' },
  'garlic-naan': { name: 'Garlic naan', category: 'cat-breads' },
  'lunch-combo': { name: 'Veg lunch combo', category: 'cat-combos' },
  s1: { name: 'Masala dosa', category: 'c1' },
  s2: { name: 'Paneer butter masala thali with extra butter naan and sweet lassi', category: 'c1' },
  s3: { name: 'Plain paratha', category: 'c1' },
  s4: { name: 'Samosa', category: 'c1' },
};

/** The dish a caller means: its id or its (English) name. */
function dishOf(key: string) {
  const found = Object.entries(DISHES).find(([id, dish]) => id === key || dish.name === key);
  if (!found) throw new Error(`the spec does not know the dish "${key}"`);
  return { id: found[0], ...found[1] };
}

/** Taps the band tab of a category and waits until the page says it is the chosen one. */
async function chooseCategory(page: Page, categoryId: string) {
  const tab = page.getByTestId(`category-${categoryId}`);
  await tab.scrollIntoViewIfNeeded();
  await tab.click();
  await expect(tab).toHaveAttribute('aria-current', 'true');
}

/** Opens a dish's drawer: the band tab of its category first (the page shows one category), then the card. Waits until the drawer is drawn and still. */
/** The drawer has stopped moving: its top edge has been the same for several frames (it rises for a few hundred milliseconds; a measurement taken during that is wrong). */
async function drawerAtRest(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __drawerTop?: number; __drawerStill?: number };
    w.__drawerTop = undefined;
    w.__drawerStill = 0;
  });
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-testid="option-sheet"]');
      if (!el) return false;
      const w = window as unknown as { __drawerTop?: number; __drawerStill?: number };
      const top = el.getBoundingClientRect().top;
      w.__drawerStill = w.__drawerTop === top ? (w.__drawerStill ?? 0) + 1 : 0;
      w.__drawerTop = top;
      return (w.__drawerStill ?? 0) >= 4;
    },
    null,
    { polling: 'raf', timeout: 8000 },
  );
}

async function openDish(page: Page, key: string) {
  const dish = dishOf(key);
  await chooseCategory(page, dish.category);
  const card = cardButton(page, dish.id);
  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await expect(sheet(page)).toBeVisible();
  await expect(bar(page)).toBeVisible();
  await drawerAtRest(page);
  await settle(page);
}

/** The demo restaurant's v2 menu. The entry sets the table and sends the guest to /menu without the query, so the flag goes on a second visit. */
async function openMenuV2(page: Page, lang: Lang = 'en') {
  await page.goto(`/r/demo?table=5&lang=${lang}`);
  await page.waitForURL('**/r/demo/menu');
  await page.goto(`/r/demo/menu?menu=v2&lang=${lang}`);
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await expect(page.getByTestId('category-band')).toBeVisible();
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
  await expect(page.getByTestId('category-band')).toBeVisible();
  await settle(page);
}

/** Nothing inside the paper is wider than the paper. */
async function stickingOut(page: Page) {
  return sheet(page).evaluate((paper) => {
    const box = paper.getBoundingClientRect();
    return Array.from(paper.querySelectorAll<HTMLElement>('*')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1);
    }).length;
  });
}

/** The index of the browser's current history entry (Chromium's Navigation API): the drawer must leave it where it found it. */
const entryIndex = (page: Page) => page.evaluate(() => (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation.currentEntry.index);

/** Chooses the dish's category (so the band is where the test wants it) and returns the history entry the page is on: opening the dish must add exactly one after it. */
async function entryBefore(page: Page, key: string) {
  await chooseCategory(page, dishOf(key).category);
  return entryIndex(page);
}

/** The colour the browser resolves a CSS value to when it is used on an element of the page (a variable of the drawer's paper, say), as `rgb(...)`. */
const resolvedColor = (where: Locator, value: string) =>
  where.evaluate((el, css) => {
    const probe = document.createElement('span');
    probe.style.color = css;
    el.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, value);

const TYPE_STYLES = [
  'display-large', 'display-medium', 'display-small', 'headline-large', 'headline-medium', 'headline-small', 'title-large', 'title-medium', 'title-small',
  'body-large', 'body-medium', 'body-small', 'label-large', 'label-medium', 'label-small',
];

/** Makes every text of the app `factor` times larger (the type tokens' size and line height), the way longer Hindi and Gujarati words or a bigger system font would. */
async function scaleText(page: Page, factor: number) {
  await page.evaluate(
    ({ styles, by }) => {
      const root = document.documentElement;
      const computed = getComputedStyle(root);
      for (const style of styles) {
        for (const part of ['size', 'line-height']) {
          const name = `--md-sys-typescale-${style}-${part}`;
          const value = parseFloat(computed.getPropertyValue(name));
          if (value) root.style.setProperty(name, `${Math.round(value * by * 10) / 10}px`);
        }
      }
    },
    { styles: TYPE_STYLES, by: factor },
  );
}

// The demo menu: `paneer-tikka` (no options, veg, popular, Medium, 15 min, 260), `veg-biryani` (required Size, Half 250 / Full 430), `garlic-naan` (optional Extras, butter +10, cheese
// +30, up to 2; 70), `paneer-butter-masala` (290: required bread and rice, steamed rice the default, Veg pulao sold out), `fish-tikka` (sold out) and the Veg lunch combo (399: papad,
// dal makhani and butter naan x2 included, a starter to choose, optional garlic naan).
const COMBO = 'lunch-combo';
const COMBO_LINE = (starter: string) => `line-${COMBO}:${['cdal0001', starter, 'cnaan001', 'cpapad01'].sort().join('.')}`;

test.describe('The dish drawer: the dish first', () => {
  test('the drawer holds the plate, the name, the tags, the description and the meta, then the deep panel with the price, the quantity pill and Order', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    await expect(sheet(page)).toHaveAccessibleName('Paneer tikka');
    await expect(sheet(page)).toHaveAttribute('role', 'dialog');
    await expect(sheet(page)).toHaveAttribute('aria-modal', 'true');

    const plate = sheet(page).getByTestId('plate');
    await expect(plate).toBeVisible();
    const plateBox = (await plate.boundingBox())!;
    expect(Math.abs(plateBox.width - plateBox.height), 'the plate is a circle').toBeLessThanOrEqual(1);
    const view = page.viewportSize()!;
    // 70 percent of the width, at most 264 px on a phone; 320 px from 600 px.
    const expected = view.width < 600 ? Math.min(264, view.width * 0.7) : 320;
    expect(Math.abs(plateBox.width - expected), 'a big plate').toBeLessThanOrEqual(2);

    await expect(sheet(page).getByRole('heading', { level: 2, name: 'Paneer tikka' })).toBeVisible();
    await expect(sheet(page).locator('[data-dietary="veg"]')).toBeVisible();
    await expect(sheet(page)).toContainText('Veg');
    await expect(sheet(page).getByTestId('badge-popular')).toHaveText('Popular');
    await expect(page.getByTestId('sheet-description')).toHaveText('Cottage cheese marinated in yoghurt and spices, grilled in the tandoor.');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('Medium');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('15 min');

    // The description and the meta are inside the deep panel; the plate and the name are not.
    await expect(panel(page).getByTestId('sheet-description')).toBeVisible();
    await expect(panel(page).getByTestId('dish-meta')).toBeVisible();
    await expect(panel(page).getByRole('heading', { level: 2 })).toHaveCount(0);
    await expect(hero(page).getByRole('heading', { level: 2 })).toHaveCount(1);
    await expect(panel(page).getByTestId('sheet-action-bar')).toHaveCount(1);

    // The order on the page: plate, name, then (in one column) the description and the action row; in two columns the plate and name are at the left, the panel at the right.
    const y = async (locator: Locator) => (await locator.boundingBox())!.y;
    const name = sheet(page).getByRole('heading', { level: 2 });
    expect(await y(plate)).toBeLessThan(await y(name));
    if (view.width < 900) {
      expect(await y(name)).toBeLessThan(await y(page.getByTestId('sheet-description')));
      expect(await y(page.getByTestId('sheet-description'))).toBeLessThan(await y(bar(page)));
    } else {
      const heroBox = (await hero(page).boundingBox())!;
      const panelBox = (await panel(page).boundingBox())!;
      expect(heroBox.x + heroBox.width, 'the plate and name are the left column').toBeLessThanOrEqual(panelBox.x + 1);
    }

    // A dish with no choice is ready at once: the price large, the pill at 1, Order with the total.
    await expect(sheetPrice(page)).toContainText('₹260');
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Order · ₹260');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await expect(page.getByTestId('sheet-options')).toHaveCount(0);
  });

  test('the price is the large line at the right, the quantity pill is under it at the left and the filled Order pill at the right', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    const price = (await sheetPrice(page).boundingBox())!;
    const pill = (await page.getByTestId('sheet-stepper').boundingBox())!;
    const order = (await sheetAdd(page).boundingBox())!;
    const barBox = (await bar(page).boundingBox())!;
    expect(price.y + price.height, 'the price is above the row of pills').toBeLessThanOrEqual(pill.y + 1);
    expect(price.x + price.width, 'the price sits at the right edge of the row').toBeGreaterThan(barBox.x + barBox.width - 48);
    expect(pill.x + pill.width, 'the quantity pill is at the left of the Order pill').toBeLessThanOrEqual(order.x + 1);
    expect(order.x + order.width, 'and Order reaches the right edge').toBeGreaterThan(barBox.x + barBox.width - 48);
    expect(pill.height, 'the quantity pill is 44 px high').toBeGreaterThanOrEqual(44);
    expect(pill.height).toBeLessThanOrEqual(46);
    expect(order.height, 'the Order pill is 48 px high').toBeGreaterThanOrEqual(48);
    // The type of the price is the large one.
    expect(await sheetPrice(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(32);
  });

  test('the colours are the restaurant\'s: a cream ground, the deep panel with the pattern, the Order pill cream with deep text (the variables are on the drawer\'s own paper)', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    // The dialog is in the body, outside the page root: the variables must be on its own paper.
    expect(await sheet(page).evaluate((el) => getComputedStyle(el).getPropertyValue('--menu-deep').trim())).toMatch(/^#/);
    const deep = await resolvedColor(sheet(page), 'var(--menu-deep)');
    const ground = await resolvedColor(sheet(page), 'var(--menu-ground)');
    const onDeep = await resolvedColor(sheet(page), 'var(--menu-on-deep)');
    expect(deep).not.toBe(ground);
    await expect(sheet(page)).toHaveCSS('background-color', ground);
    await expect(panel(page)).toHaveCSS('background-color', deep);
    await expect(panel(page)).toHaveCSS('background-image', /data:image\/svg\+xml/);
    await expect(bar(page)).toHaveCSS('background-color', deep);
    await expect(sheetAdd(page)).toHaveCSS('background-color', onDeep);
    await expect(sheetAdd(page)).toHaveCSS('color', deep);
    await expect(sheetPrice(page)).toHaveCSS('color', onDeep);
    await expect(page.getByTestId('sheet-description')).toHaveCSS('color', onDeep);
    // The panel's top corners are rounded in one column.
    if (page.viewportSize()!.width < 900) expect(parseFloat(await panel(page).evaluate((el) => getComputedStyle(el).borderTopLeftRadius))).toBeGreaterThanOrEqual(24);
  });
});

test.describe('The dish drawer: its shape, its motion and its history', () => {
  test('a phone gets a drawer of the full screen, a wider window a centred dialog, from 900 px two columns', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'veg-biryani');
    const view = page.viewportSize()!;
    const paper = (await sheet(page).boundingBox())!;
    // The paper's first child is the drawer.
    await expect(sheet(page).locator(':scope > *').first()).toHaveAttribute('data-testid', 'drawer');
    const radius = parseFloat(await sheet(page).evaluate((el) => getComputedStyle(el).borderTopLeftRadius));
    const barBox = (await bar(page).boundingBox())!;

    if (view.width < 600) {
      await expect(sheet(page)).toHaveAttribute('data-layout', 'phone');
      expect(Math.abs(paper.width - view.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(paper.height - view.height), 'the whole height').toBeLessThanOrEqual(1);
      expect(paper.y, 'no gap at the top').toBeLessThanOrEqual(1);
      expect(radius, 'the top corners of the drawer are rounded like a sheet').toBeGreaterThanOrEqual(24);
    } else if (view.width < 900) {
      await expect(sheet(page)).toHaveAttribute('data-layout', 'dialog');
      expect(paper.width).toBeLessThanOrEqual(560);
      expect(Math.abs(paper.x + paper.width / 2 - view.width / 2), 'centred').toBeLessThanOrEqual(1);
      expect(paper.height, 'a dialog, not the whole screen').toBeLessThanOrEqual(Math.min(view.height - 48, 800) + 1);
      expect(Math.abs(paper.y + paper.height / 2 - view.height / 2), 'centred').toBeLessThanOrEqual(1);
      expect(radius, 'rounded-m3-xl').toBeGreaterThanOrEqual(24);
      // One column: the panel is under the plate and name.
      const heroBox = (await hero(page).boundingBox())!;
      const panelBox = (await panel(page).boundingBox())!;
      expect(panelBox.y).toBeGreaterThanOrEqual(heroBox.y + heroBox.height - 1);
    } else {
      await expect(sheet(page)).toHaveAttribute('data-layout', 'split');
      expect(paper.width).toBeGreaterThan(560);
      expect(paper.width).toBeLessThanOrEqual(880);
      expect(Math.abs(paper.x + paper.width / 2 - view.width / 2), 'centred').toBeLessThanOrEqual(1);
      expect(Math.abs(paper.height - Math.min(view.height - 48, 800)), 'a height of its own, so each column scrolls by itself').toBeLessThanOrEqual(1);
      expect(radius, 'rounded-m3-xl').toBeGreaterThanOrEqual(24);
      // Two columns side by side, the same height, the panel at the right with the action row at its foot.
      const heroBox = (await hero(page).boundingBox())!;
      const panelBox = (await panel(page).boundingBox())!;
      expect(heroBox.x + heroBox.width).toBeLessThanOrEqual(panelBox.x + 1);
      expect(panelBox.x).toBeGreaterThan(paper.x + paper.width / 3);
      expect(Math.abs(panelBox.y - paper.y), 'the panel runs to the top of the dialog').toBeLessThanOrEqual(1);
      await expect(page.getByTestId('sheet-scroll').getByTestId('sheet-panel')).toHaveCount(1);
      await expect(page.getByTestId('sheet-scroll').getByTestId('sheet-hero')).toHaveCount(0);
    }
    // In every shape the action row is the bottom edge of the paper and in view.
    expect(Math.abs(barBox.y + barBox.height - (paper.y + paper.height)), 'the action row is the bottom edge of the drawer').toBeLessThanOrEqual(1);
    await expect(bar(page)).toBeInViewport();
  });

  test('on a phone the drawer rises from below the screen and stops at the top edge without lifting past it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openMenuV2(page);
    test.skip(page.viewportSize()!.width >= 600, 'the drawer rises on a phone; a wider window fades a dialog in');
    const dish = dishOf('paneer-tikka');
    await chooseCategory(page, dish.category);
    await cardButton(page, dish.id).scrollIntoViewIfNeeded();
    // Press the card inside the page and watch the paper frame by frame from the moment it exists.
    const tops = await page.evaluate(async (id) => {
      document.querySelector<HTMLElement>(`[data-testid="dish-photo-${id}"]`)!.click();
      const seen: number[] = [];
      for (let frame = 0; frame < 120; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const paper = document.querySelector('[data-testid="option-sheet"]');
        if (paper) seen.push(Math.round(paper.getBoundingClientRect().top));
        if (seen.length > 8 && seen[seen.length - 1] <= 0 && seen[seen.length - 2] <= 0) break;
      }
      return seen;
    }, dish.id);
    expect(tops.length, 'the paper moved over several frames').toBeGreaterThan(4);
    expect(tops[0], 'it starts below the top of the screen').toBeGreaterThan(100);
    for (let i = 1; i < tops.length; i++) expect(tops[i], `frame ${i} is not lower than the one before`).toBeLessThanOrEqual(tops[i - 1] + 2);
    expect(Math.min(...tops), 'a rising drawer does not overshoot the top edge').toBeGreaterThanOrEqual(0);
    expect(tops[tops.length - 1]).toBe(0);
  });

  test('with reduced motion the drawer is simply there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openMenuV2(page);
    const dish = dishOf('paneer-tikka');
    await chooseCategory(page, dish.category);
    await cardButton(page, dish.id).scrollIntoViewIfNeeded();
    await cardButton(page, dish.id).click();
    await expect(sheet(page)).toBeVisible();
    // Within a few frames it is at rest: no slide to wait for.
    const top = await page.evaluate(async () => {
      for (let frame = 0; frame < 6; frame++) await new Promise((resolve) => requestAnimationFrame(resolve));
      return document.querySelector('[data-testid="option-sheet"]')!.getBoundingClientRect().top;
    });
    if (page.viewportSize()!.width < 600) expect(top).toBeLessThanOrEqual(1);
    await expect(bar(page)).toBeInViewport();
  });

  test('the back arrow closes the drawer, takes its history entry off again and gives focus back to the card', async ({ page }) => {
    await openMenuV2(page);
    const base = await entryBefore(page, 'paneer-tikka');
    await openDish(page, 'paneer-tikka');
    expect(await entryIndex(page), 'opening pushes one entry').toBe(base + 1);
    expect(page.url()).toContain('dish=paneer-tikka');
    expect(page.url(), 'the flag and every other parameter stay').toContain('menu=v2');
    expect(page.url()).toContain('lang=en');

    const back = page.getByTestId('photo-close');
    await expect(back).toHaveAccessibleName('Back to the menu');
    const box = (await back.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    const paper = (await sheet(page).boundingBox())!;
    expect(box.x, 'at the top left').toBeLessThan(paper.x + 32);
    expect(box.y).toBeLessThan(paper.y + 32);
    await expect(back.locator('.material-symbols-rounded-light')).toHaveCount(1);

    await back.click();
    await expect(sheet(page)).toBeHidden();
    await expect.poll(() => entryIndex(page), { message: 'the arrow leaves no extra history entry' }).toBe(base);
    expect(page.url()).not.toContain('dish=');
    expect(page.url()).toContain('menu=v2');
    await expect(cardButton(page, 'paneer-tikka')).toBeFocused();
  });

  test('Escape closes it, leaves no extra history entry, and gives focus back to the card', async ({ page }) => {
    await openMenuV2(page);
    const base = await entryBefore(page, 'veg-biryani');
    await openDish(page, 'veg-biryani');
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect.poll(() => entryIndex(page)).toBe(base);
    expect(page.url()).not.toContain('dish=');
    await expect(cardButton(page, 'veg-biryani')).toBeFocused();
  });

  test('a tap on the backdrop closes a dialog the same way', async ({ page }) => {
    await openMenuV2(page);
    test.skip(page.viewportSize()!.width < 600, 'a phone\'s drawer covers the whole screen: there is no backdrop to tap');
    const base = await entryBefore(page, 'paneer-tikka');
    await openDish(page, 'paneer-tikka');
    await page.mouse.click(4, 4);
    await expect(sheet(page)).toBeHidden();
    await expect.poll(() => entryIndex(page)).toBe(base);
  });

  test('the browser\'s Back closes the drawer and leaves the menu where it was; the next opening starts a fresh entry', async ({ page }) => {
    await openMenuV2(page);
    const base = await entryBefore(page, 'paneer-tikka');
    await openDish(page, 'paneer-tikka');
    expect(await entryIndex(page)).toBe(base + 1);
    await page.evaluate(() => window.history.back());
    await expect(sheet(page)).toBeHidden();
    expect(await entryIndex(page), 'Back went to the entry before the drawer, once').toBe(base);
    expect(page.url()).not.toContain('dish=');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('category-cat-starters')).toHaveAttribute('aria-current', 'true');
    await expect(cardButton(page, 'paneer-tikka')).toBeFocused();

    await cardButton(page, 'paneer-tikka').click();
    await expect(sheet(page)).toBeVisible();
    expect(await entryIndex(page)).toBe(base + 1);
    expect(page.url()).toContain('dish=paneer-tikka');
  });

  test('Order closes the drawer without an extra history entry, and another dish opens with an entry of its own', async ({ page }) => {
    await openMenuV2(page);
    const base = await entryBefore(page, 'paneer-tikka');
    await openDish(page, 'paneer-tikka');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect.poll(() => entryIndex(page)).toBe(base);
    expect(page.url()).not.toContain('dish=');

    const next = await entryBefore(page, 'garlic-naan');
    await openDish(page, 'garlic-naan');
    expect(page.url()).toContain('dish=garlic-naan');
    expect(page.url()).not.toContain('paneer-tikka');
    expect(await entryIndex(page)).toBe(next + 1);
  });

  test('reloading with ?dish= in the address just shows the menu (there is no deep link)', async ({ page }) => {
    await openMenuV2(page);
    await page.goto('/r/demo/menu?menu=v2&dish=paneer-tikka');
    await expect(page.getByTestId('menu-v2')).toBeVisible();
    await expect(page.getByTestId('category-band')).toBeVisible();
    await settle(page);
    await expect(sheet(page)).toHaveCount(0);
    await expect.poll(() => page.url(), { message: 'the stale parameter is cleared' }).not.toContain('dish=');
    expect(page.url()).toContain('menu=v2');
  });
});

test.describe('The dish drawer: choices, quantity and Order', () => {
  test('a required group keeps Order off with the reason above it; the price says "from" until the choice is made; the quantity changes the Order total and not the price', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'veg-biryani');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Required');
    await expect(page.getByTestId('option-group-sizebiry')).toContainText('Choose 1');
    await expect(page.getByTestId('option-price-fullbiry')).toHaveText('+₹180');

    // Nothing is chosen: the price is a "from", Order says only "Order", and the reason names the group.
    await expect(sheetPrice(page)).toContainText('from ₹250');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText('Order');
    await expect(page.getByTestId('option-missing')).toHaveText('Still to choose: Size');
    const reason = (await page.getByTestId('option-missing').boundingBox())!;
    const pill = (await sheetAdd(page).boundingBox())!;
    expect(reason.y + reason.height, 'the reason is above the Order pill').toBeLessThanOrEqual(pill.y + 1);
    // The reason is drawn in the panel's own text colour.
    await expect(page.getByTestId('option-missing')).toHaveCSS('color', await resolvedColor(sheet(page), 'var(--menu-on-deep)'));

    await choice(page, 'fullbiry').click();
    await expect(picked(page, 'fullbiry')).toBeChecked();
    await expect(sheetPrice(page)).toContainText('₹430');
    await expect(sheetPrice(page)).not.toContainText('from');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Order · ₹430');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await choice(page, 'halfbiry').click();
    await expect(picked(page, 'fullbiry')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Order · ₹250');

    // The pill: 1 is the least, so the minus is off there; the price stays one portion's, "each" appears, Order holds the total.
    await expect(page.getByTestId('sheet-decrease')).toBeDisabled();
    await expect(page.getByTestId('sheet-each')).toHaveCount(0);
    await page.getByTestId('sheet-increase').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetQuantity(page)).toHaveText('3');
    await expect(sheetPrice(page)).toContainText('₹250');
    await expect(page.getByTestId('sheet-each')).toHaveText('each');
    await expect(sheetAdd(page)).toHaveText('Order · ₹750');
    await page.getByTestId('sheet-decrease').click();
    await expect(sheetQuantity(page)).toHaveText('2');
    await expect(sheetAdd(page)).toHaveText('Order · ₹500');
    await expect(page.getByTestId('sheet-stepper')).toHaveAccessibleName('Quantity of Veg biryani');
    await expect(page.getByTestId('sheet-increase')).toHaveAccessibleName('Increase quantity of Veg biryani');
    await expect(page.getByTestId('sheet-decrease')).toHaveAccessibleName('Decrease quantity of Veg biryani');
  });

  test('the quantity pill goes up to 99 and stops there', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    const plus = page.getByTestId('sheet-increase');
    // 120 quick taps in one go: every one counts (the steps start from the latest value), and the pill stops at 99.
    await plus.click({ clickCount: 120 });
    await expect(sheetQuantity(page)).toHaveText('99');
    await expect(plus).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText(/Order · ₹25,?740/); // 99 x 260
    await page.getByTestId('sheet-decrease').click();
    await expect(sheetQuantity(page)).toHaveText('98');
    await expect(plus).toBeEnabled();
    // And 1 is the least: the minus is off there.
    await page.getByTestId('sheet-decrease').click({ clickCount: 120 });
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(page.getByTestId('sheet-decrease')).toBeDisabled();
  });

  test('Order puts that many in the cart as one line, the drawer goes, and the next opening starts clean (nothing chosen, one portion)', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'veg-biryani');
    await choice(page, 'halfbiry').click();
    await page.getByTestId('sheet-increase').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹750');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('3');

    // Order cleared what was chosen: the same dish opens with nothing chosen and one portion.
    await openDish(page, 'veg-biryani');
    await expect(picked(page, 'halfbiry')).not.toBeChecked();
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeDisabled();
    // A second portion with other choices is another line of the same dish.
    await choice(page, 'fullbiry').click();
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('4');

    await openCart(page);
    const half = page.getByTestId('line-veg-biryani:halfbiry');
    const full = page.getByTestId('line-veg-biryani:fullbiry');
    await expect(half.getByTestId('quantity')).toHaveText('3');
    await expect(full.getByTestId('quantity')).toHaveText('1');
    await expect(half.getByTestId('line-options')).toHaveText('Half');
    await expect(page.getByTestId('subtotal')).toHaveText(/₹1,?180/); // 3 x 250 + 430
  });

  test('ordering a dish again raises its line; a dish without choices goes in at once', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    await page.getByTestId('sheet-increase').click();
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('2');
    await openDish(page, 'paneer-tikka');
    await expect(sheetQuantity(page)).toHaveText('1');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('3');
    await openCart(page);
    await expect(page.getByTestId('line-paneer-tikka').getByTestId('quantity')).toHaveText('3');
    await expect(page.getByTestId('subtotal')).toHaveText('₹780');
  });

  test('a second tap on Order while the drawer goes away does not add the dish twice', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openMenuV2(page);
    await openDish(page, 'paneer-tikka');
    // Two taps inside one task: the second arrives before the first one's render, while the drawer is still on its way out.
    await sheetAdd(page).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('1');
  });

  test('a plate with two required groups: the default is chosen, a sold-out choice is disabled and marked, Order waits for the bread; optional extras add up', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-butter-masala');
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
    await expect(sheetAdd(page)).toHaveText('Order · ₹310');
    await choice(page, 'jeerapbm').click(); // rice: Jeera replaces Steamed, +20
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Order · ₹330');

    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();
    await openDish(page, 'garlic-naan');
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Optional');
    await expect(page.getByTestId('option-group-extrnaan')).toContainText('Choose up to 2');
    await expect(sheetAdd(page)).toBeEnabled();
    await expect(sheetAdd(page)).toHaveText('Order · ₹70');
    await choice(page, 'butrnaan').click();
    await choice(page, 'chesnaan').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹110');
    await choice(page, 'butrnaan').click();
    await expect(picked(page, 'butrnaan')).not.toBeChecked();
    await expect(sheetAdd(page)).toHaveText('Order · ₹100');
  });

  test('closing by mistake keeps the choices and the quantity: Escape, the back arrow and the browser\'s Back close it, focus goes back to the card, and Order clears them', async ({ page }) => {
    await openMenuV2(page);
    const card = cardButton(page, 'paneer-butter-masala');
    await openDish(page, 'paneer-butter-masala');
    await choice(page, 'naangpbm').click();
    await choice(page, 'jeerapbm').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹680'); // 2 x (290 + 30 + 20)

    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(card).toBeFocused();
    await expect(cartBadge(page)).toHaveCount(0);

    await openDish(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).toBeChecked();
    await expect(picked(page, 'jeerapbm')).toBeChecked();
    await expect(picked(page, 'steampbm')).not.toBeChecked();
    await expect(sheetQuantity(page)).toHaveText('2');
    await expect(sheetAdd(page)).toHaveText('Order · ₹680');

    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();
    await expect(card).toBeFocused();
    await openDish(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).toBeChecked();

    await page.evaluate(() => window.history.back());
    await expect(sheet(page)).toBeHidden();
    await openDish(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).toBeChecked();
    await expect(sheetQuantity(page)).toHaveText('2');

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('2');
    await openDish(page, 'paneer-butter-masala');
    await expect(picked(page, 'naangpbm')).not.toBeChecked();
    await expect(picked(page, 'jeerapbm')).not.toBeChecked();
    await expect(picked(page, 'steampbm')).toBeChecked(); // the default again
    await expect(sheetQuantity(page)).toHaveText('1');
    await expect(sheetAdd(page)).toBeDisabled();
  });

  test('the draft of one dish is not another dish\'s', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'veg-biryani');
    await choice(page, 'fullbiry').click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openDish(page, 'paneer-butter-masala');
    await expect(page.getByTestId('option-group-sizebiry')).toHaveCount(0);
    await expect(picked(page, 'steampbm')).toBeChecked(); // its own default, not the biryani's choice
    await expect(sheetAdd(page)).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openDish(page, 'veg-biryani');
    await expect(picked(page, 'fullbiry')).toBeChecked();
  });

  test('the action row stays at the foot while the panel scrolls: the price, the quantity pill and Order are in view at the top and at the bottom of a long dish', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'paneer-butter-masala');
    const scroller = page.getByTestId('sheet-scroll');
    for (const id of ['sheet-price', 'sheet-stepper', 'option-add']) await expect(page.getByTestId(id)).toBeInViewport();
    await scroller.evaluate((el) => el.scrollTo(0, 0));
    await expect(bar(page)).toBeInViewport();
    const paper = (await sheet(page).boundingBox())!;
    const atTop = (await bar(page).boundingBox())!;
    expect(Math.abs(atTop.y + atTop.height - (paper.y + paper.height)), 'the row is the bottom edge of the drawer').toBeLessThanOrEqual(1);
    await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.getByTestId('option-group-ricepbm0')).toBeInViewport();
    const atEnd = (await bar(page).boundingBox())!;
    expect(Math.abs(atEnd.y - atTop.y), 'the row has not moved').toBeLessThanOrEqual(1);
    for (const id of ['sheet-price', 'sheet-stepper', 'option-add']) await expect(page.getByTestId(id)).toBeInViewport();
    // The back arrow follows the scroll too (a phone and a dialog scroll as one: in two columns the plate has a column of its own).
    if (page.viewportSize()!.width < 900) await expect(page.getByTestId('photo-close')).toBeInViewport();
  });
});

test.describe('The dish drawer: combos and sold out', () => {
  test('a combo shows its included dishes as lines, not radio buttons; the dishes to choose from are radio buttons with their marks; Order waits for the starter and adds the quantity', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, COMBO);
    await expect(sheet(page)).toHaveAccessibleName('Veg lunch combo');
    await expect(sheet(page).getByTestId('badge-combo')).toHaveText('Combo');

    await expect(page.getByTestId('option-included')).toContainText('Included');
    await expect(page.getByTestId('option-included-cpapad01')).toContainText('Papad');
    await expect(page.getByTestId('option-included-cdal0001')).toContainText('Dal makhani');
    await expect(page.getByTestId('option-included-cnaan001')).toContainText('Butter naan x2');
    await expect(page.getByTestId('option-group-gdal0001')).toHaveAttribute('data-included', 'true');
    await expect(page.getByTestId('option-group-gdal0001').locator('input')).toHaveCount(0);
    await expect(page.getByTestId('option-included').getByTestId('option-sold-out')).toHaveCount(0);
    // The included lines and the groups are in the deep panel, the included lines before the groups the guest chooses in.
    await expect(panel(page).getByTestId('sheet-options')).toBeVisible();
    await expect(panel(page).getByTestId('option-included')).toBeVisible();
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
    await expect(sheetAdd(page)).toHaveText('Order · ₹399');
    await choice(page, 'ctikka01').click();
    await expect(sheetPrice(page)).toContainText('₹439');
    await expect(sheetAdd(page)).toHaveText('Order · ₹439');
    await choice(page, 'cgarlic01').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹479');
    await choice(page, 'cgarlic01').click();
    await page.getByTestId('sheet-increase').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹878');

    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('2');
    await openCart(page);
    const line = page.getByTestId(COMBO_LINE('ctikka01'));
    await expect(line.getByTestId('quantity')).toHaveText('2');
    await expect(line.getByTestId('line-options')).toHaveText('Papad, Dal makhani, Butter naan x2, Paneer tikka');
    await expect(page.getByTestId('subtotal')).toHaveText('₹878');
  });

  test('a starter that is sold out is disabled and marked while the other can still be chosen', async ({ page }) => {
    await openMenuV2(page);
    await markSoldOut(page, ['hara-bhara-kebab']);
    await openDish(page, COMBO);
    await expect(choice(page, 'ckebab01')).toContainText('Sold out');
    await expect(choice(page, 'ckebab01')).toHaveAttribute('data-available', 'false');
    await expect(picked(page, 'ckebab01')).toBeDisabled();
    await expect(choice(page, 'ctikka01')).not.toContainText('Sold out');
    await choice(page, 'ctikka01').click();
    await expect(sheetAdd(page)).toHaveText('Order · ₹439');
    await sheetAdd(page).click();
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveText('1');
  });

  test('an included dish that is sold out makes the combo something to look at, not to order: the part is marked, the reason names it, Order is off', async ({ page }) => {
    await openMenuV2(page);
    await markSoldOut(page, ['dal-makhani']);
    await openDish(page, COMBO);
    const part = page.getByTestId('option-included-cdal0001');
    await expect(part).toHaveAttribute('data-available', 'false');
    await expect(part.getByTestId('option-sold-out')).toContainText('Sold out');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toBeVisible();
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(sheetAdd(page)).toHaveText('Order');
    await expect(page.getByTestId('option-blocked')).toContainText('Dal makhani');
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
    await expect(page.getByTestId('option-missing')).toHaveCount(0);
    await expect(page.getByTestId('sheet-stepper')).toBeVisible();
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
  });

  test('a dish that is sold out opens too: the plate is grey, it says so, and Order is off with the reason', async ({ page }) => {
    await openMenuV2(page);
    await openDish(page, 'fish-tikka');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toHaveText('Sold out');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
    await expect(sheet(page).getByTestId('badge-popular')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(cartBadge(page)).toHaveCount(0);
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
  await expect(page.getByTestId('category-band')).toBeVisible({ timeout: 60_000 });
  await settle(page);
}

test.describe('The dish drawer: pictures', () => {
  test('a library picture shows the illustration note under the plate; the restaurant\'s own photo and a dish with no picture do not', async ({ page }) => {
    await openStub(page, true);
    await openDish(page, 's1');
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

    await openDish(page, 's2');
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'photo');
    await expect(page.getByTestId('sheet-library-note')).toHaveCount(0);
    await page.getByTestId('photo-close').click();
    await expect(sheet(page)).toBeHidden();

    // No picture: the same circle in the menu's raised deep tone with the category's icon, so the drawer still has its plate.
    await openDish(page, 's3');
    await expect(sheet(page).getByTestId('plate')).toHaveAttribute('data-plate', 'icon');
    await expect(sheet(page).getByTestId('plate')).toBeVisible();
    await expect(page.getByTestId('sheet-library-note')).toHaveCount(0);
    expect((await sheet(page).getByTestId('plate').boundingBox())!.width).toBeGreaterThan(150);
  });

  test('a sold-out dish keeps its picture, in grey', async ({ page }) => {
    await openStub(page, true);
    await openDish(page, 's4');
    await expect(sheet(page).getByTestId('sheet-sold-out')).toHaveText('Sold out');
    await expect(sheetAdd(page)).toBeDisabled();
    await expect(page.getByTestId('option-blocked')).toContainText('Sold out right now');
  });
});

test.describe('The dish drawer: a Free menu is read-only', () => {
  test('no choices, no quantity pill and no Order: the dish, its options as plain lines in the panel, and the price in the action row', async ({ page }) => {
    await openStub(page, false);
    await openDish(page, 's2');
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
    await expect(panel(page).getByTestId('sheet-options')).toBeVisible();
    await expect(sheet(page).getByTestId('badge-thali')).toHaveText('Thali');
    await expect(sheet(page).getByTestId('dish-meta')).toContainText('Medium');
    // The plain lines are muted cream on the deep panel.
    const onDeepMuted = await resolvedColor(sheet(page), 'var(--menu-on-deep-muted)');
    await expect(options).toHaveCSS('color', onDeepMuted);

    // The picture note still applies, and Escape closes it.
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await openDish(page, 's1');
    await expect(page.getByTestId('sheet-library-note')).toBeVisible();
    await expect(sheetPrice(page)).toHaveText(/₹140/);
    await expect(page.getByTestId('sheet-options')).toHaveCount(0);
  });

  test('the Free demo restaurant: a combo lists what it includes, with no pill and no Order', async ({ page }) => {
    await page.goto('/r/demo-menu?table=5&menu=v2');
    await expect(page.getByTestId('category-band')).toBeVisible({ timeout: 30_000 });
    await openDish(page, COMBO);
    await expect(sheet(page).getByTestId('combo-included')).toHaveText('Includes Papad, Dal makhani, Butter naan x2');
    await expect(page.getByTestId('sheet-options')).toContainText('Choose your starter: Hara bhara kebab ₹399 · Paneer tikka ₹439');
    await expect(sheetAdd(page)).toHaveCount(0);
    await expect(page.getByTestId('sheet-stepper')).toHaveCount(0);
    await expect(sheetPrice(page)).toContainText('from ₹399');
  });
});

// ── Phones, languages, themes ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
test.describe('The dish drawer holds up in every language and theme', () => {
  for (const lang of LANGUAGES) {
    test(`the demo's drawers in ${lang}: nothing overflows, every target is 44 px, nothing is serious for accessibility`, async ({ page }) => {
      const errors = watchErrors(page);
      await openMenuV2(page, lang);
      for (const id of ['veg-biryani', COMBO]) {
        await openDish(page, id);
        await expect(sheet(page)).toHaveAccessibleName(/.+/);
        await settle(page); // axe reads the colours: measured while the drawer rises, a chip's contrast is lower than at rest
        await expectNoHorizontalOverflow(page);
        expect(await smallTouchTargets(page), `drawer ${id} ${lang}`).toEqual([]);
        expect(await seriousViolations(page), `drawer ${id} ${lang}`).toEqual([]);
        expect(await stickingOut(page), `elements sticking out of the ${id} drawer`).toBe(0);
        await expect(bar(page)).toBeInViewport();
        await page.keyboard.press('Escape');
        await expect(sheet(page)).toBeHidden();
      }
      expect(errors).toEqual([]);
    });
  }

  for (const lang of ['hi', 'gu'] as const) {
    test(`a long name and description wrap in ${lang} at 360 px, with the action row and the pills inside the screen`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await openStub(page, true, lang);
      await openDish(page, 's2');
      await settle(page); // measured once the drawer has finished rising
      const heading = sheet(page).getByRole('heading', { level: 2 });
      await expect(heading).toHaveText(lang === 'hi' ? LONG_HI : LONG_GU);
      expect((await heading.boundingBox())!.height, 'the name wraps onto more than one line (a headline line is 32 px)').toBeGreaterThan(40);
      expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'and does not spill').toBe(true);
      expect(await page.getByTestId('sheet-description').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      expect(await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'the body has no sideways scroll').toBe(true);
      await expectNoHorizontalOverflow(page);
      expect(await stickingOut(page)).toBe(0);
      expect(await smallTouchTargets(page), `drawer ${lang}`).toEqual([]);
      expect(await seriousViolations(page), `drawer ${lang}`).toEqual([]);

      // Nothing is chosen: the row says what is missing in that language, and fits.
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

  test('at 360 px (a small phone) the drawer fills the screen, the action row is at the bottom and nothing overflows', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openMenuV2(page);
    await openDish(page, 'paneer-butter-masala');
    const paper = (await sheet(page).boundingBox())!;
    expect(Math.abs(paper.width - 360)).toBeLessThanOrEqual(1);
    expect(Math.abs(paper.height - 640)).toBeLessThanOrEqual(1);
    expect(paper.y).toBeLessThanOrEqual(1);
    const barBox = (await bar(page).boundingBox())!;
    expect(barBox.y + barBox.height).toBeLessThanOrEqual(640 + 1);
    expect(barBox.height, 'the action row leaves room for the dish on a short screen').toBeLessThan(260);
    await expectNoHorizontalOverflow(page);
    expect(await smallTouchTargets(page)).toEqual([]);
    expect(await stickingOut(page)).toBe(0);
    // The body scrolls to the last group while the row stays.
    await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.getByTestId('option-group-ricepbm0')).toBeInViewport();
    await expect(bar(page)).toBeInViewport();
    await expect(page.getByTestId('photo-close')).toBeInViewport();
  });

  test('with the text 40 percent larger at 360 px nothing is clipped or overflows, and the action row still fits', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openMenuV2(page);
    await scaleText(page, 1.4);
    await settle(page);
    for (const id of ['paneer-butter-masala', COMBO]) {
      await openDish(page, id);
      await settle(page);
      await expectNoHorizontalOverflow(page);
      expect(await stickingOut(page), `${id} at +40 percent`).toBe(0);
      expect(await page.getByTestId('sheet-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'no sideways scroll').toBe(true);
      expect(await smallTouchTargets(page), `${id} at +40 percent`).toEqual([]);
      for (const testId of ['sheet-price', 'sheet-stepper', 'option-add']) {
        const box = (await page.getByTestId(testId).boundingBox())!;
        expect(box.x, testId).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, testId).toBeLessThanOrEqual(360);
        expect(box.y + box.height, testId).toBeLessThanOrEqual(740);
      }
      // The pills do not overlap (the row wraps rather than squeezing them).
      const pill = (await page.getByTestId('sheet-stepper').boundingBox())!;
      const order = (await sheetAdd(page).boundingBox())!;
      const apart = pill.x + pill.width <= order.x + 1 || pill.y + pill.height <= order.y + 1 || order.y + order.height <= pill.y + 1;
      expect(apart, 'the quantity pill and the Order pill do not overlap').toBe(true);
      await page.keyboard.press('Escape');
      await expect(sheet(page)).toBeHidden();
    }
  });

  for (const appearance of ['light', 'dark'] as const) {
    for (const lang of LANGUAGES) {
      test(`no serious accessibility violations with the drawer open, ${appearance}, ${lang}: with options, a combo, sold out`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await setTheme(page, { appearance });
        await openMenuV2(page, lang);
        await waitForMode(page, appearance);
        for (const id of ['veg-biryani', COMBO, 'fish-tikka']) {
          await openDish(page, id);
          expect(await seriousViolations(page), `${id} ${appearance} ${lang}`).toEqual([]);
          await page.keyboard.press('Escape');
          await expect(sheet(page)).toBeHidden();
        }
        await openDish(page, 'veg-biryani');
        await choice(page, 'halfbiry').click();
        expect(await seriousViolations(page), `veg-biryani chosen ${appearance} ${lang}`).toEqual([]);
      });
    }
  }

  test('the Free page\'s read-only drawer has no serious accessibility violations, light and dark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await openStub(page, false);
      await waitForMode(page, appearance);
      await openDish(page, 's2');
      expect(await seriousViolations(page), `free drawer ${appearance}`).toEqual([]);
      expect(await smallTouchTargets(page), `free drawer ${appearance}`).toEqual([]);
    }
  });
});
