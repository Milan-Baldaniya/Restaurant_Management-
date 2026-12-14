// The server-drawn guest menu (docs/perf G4 + G5): the first HTML already holds the menu, the QR link needs no redirect, the screen is the same one the browser used to draw, and
// the menu keeps itself fresh quietly. It needs a server started with the flag ON and a stand-in database the SERVER asks (the older specs stub the browser's own calls, which
// a server cannot see), so it has its own config:
//   NEXT_DIST_DIR=.next-g5 npx next build
//   PW_PORT=3112 SSR_STUB_PORT=3213 NEXT_DIST_DIR=.next-g5 npx playwright test -c playwright.ssr.config.ts --project=mobile --project=laptop
// Every restaurant here is made by the test (a new id every run, so the server's 60 second menu copy of an earlier run is never read).
import { randomUUID } from 'node:crypto';
import { test, expect, type APIRequestContext, type Page, type Request } from '@playwright/test';
import { generateTheme } from '../../src/design-system/theme/hct';
import { LIVE_READY, LIVE_SKIP_REASON, signInLive, tenantId } from './helpers/live';
import { settle, watchErrors } from './helpers/app';

const STUB = `http://127.0.0.1:${process.env.SSR_STUB_PORT ?? 3213}`;
const RUN = Date.now().toString(36);
const text = (en: string, hi?: string, gu?: string) => ({ en, ...(hi ? { hi } : {}), ...(gu ? { gu } : {}) });
const PHOTO = '/brand/restonu-logo.png';
const SEED = '#4470E3';

function dish(id: string, categoryId: string, name: ReturnType<typeof text>, over: Record<string, unknown> = {}) {
  return { id, categoryId, name, description: text(`${name.en}, made fresh`), price: 120, options: [], badges: [], imageUrl: PHOTO, dietary: 'veg', isAvailable: true, isPopular: false, ...over };
}
/** Six plates with photos in the first category, so "the first plates" are all there (nothing popular: the page opens on the first category). */
const menu = (price = 120, soldOut = false) => [
  {
    id: 'c1',
    name: text('Starters', 'स्टार्टर', 'સ્ટાર્ટર'),
    sortOrder: 1,
    items: [
      dish('d1', 'c1', text('Paneer tikka', 'पनीर टिक्का', 'પનીર ટિક્કા'), { price }),
      dish('d2', 'c1', text('Corn chaat', 'कॉर्न चाट'), { isAvailable: !soldOut }),
      dish('d3', 'c1', text('Samosa'), {}),
      dish('d4', 'c1', text('Chicken lollipop'), { dietary: 'non_veg' }),
      dish('d5', 'c1', text('Hara bhara kebab')),
      dish('d6', 'c1', text('Cheese balls')),
    ],
  },
  { id: 'c2', name: text('Drinks'), sortOrder: 2, items: [dish('d7', 'c2', text('Masala chai'), { imageUrl: null }), dish('d8', 'c2', text('Sweet lassi'), { imageUrl: null })] },
];

interface Fixture {
  slug: string;
  restaurant: Record<string, unknown> & { id: string; name: string };
  menu: unknown[];
  offers: unknown[];
  tables: { id: string; number: number; token?: string; active?: boolean }[];
  active?: boolean;
  requireToken?: boolean;
  failMenu?: boolean;
}

function fixture(name: string, over: Omit<Partial<Fixture>, 'restaurant'> & { restaurant?: Record<string, unknown> } = {}): Fixture {
  const slug = `ssr-${name}-${RUN}`;
  const { restaurant: restaurantOver, ...rest } = over;
  return {
    slug,
    restaurant: { id: randomUUID(), slug, name: `Kitchen ${name}`, logoUrl: null, currency: 'INR', taxRateBps: 500, defaultLocale: 'en', enabledLocales: ['en', 'hi', 'gu'], brandSeed: SEED, plan: 'pro', features: { ordering: true }, ...restaurantOver },
    menu: menu(),
    offers: [],
    tables: [
      { id: 't0', number: 0 },
      { id: 't2', number: 2, token: 'abc123' },
      { id: 't3', number: 3, token: 'def456' },
    ],
    ...rest,
  } as Fixture;
}

async function put(request: APIRequestContext, f: Fixture) {
  const response = await request.put(`${STUB}/__fixture/${f.slug}`, { data: f });
  expect(response.ok()).toBe(true);
}
/** The database calls the server made for ONE restaurant (the projects of a run share the stand-in, so the whole log would mix them). */
async function callsOf(request: APIRequestContext, f: Fixture) {
  const all = (await (await request.get(`${STUB}/__log`)).json()) as { fn: string; args: Record<string, unknown> }[];
  return all.filter((c) => c.args.p_slug === f.slug || c.args.p_restaurant === f.restaurant.id);
}

/** Answers the BROWSER's own calls (the quiet refresh, and the old path of ?menu=v1, ?ssr=0 and the demo) with what the test says. */
async function answerBrowserRpc(page: Page, answers: { guest_entry?: unknown; guest_menu?: unknown; guest_offers?: unknown }) {
  for (const [name, body] of Object.entries(answers)) {
    await page.route(`**/rest/v1/rpc/${name}**`, (route) => {
      const request: Request = route.request();
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*', 'access-control-allow-methods': '*' };
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
    });
  }
}
const browserAnswers = (f: Fixture, table: unknown = null) => ({ guest_entry: { status: 'ok', restaurant: f.restaurant, table }, guest_menu: f.menu, guest_offers: f.offers });
const rpcCalls = (requests: string[]) => requests.filter((url) => /\/rest\/v1\/rpc\/guest_(entry|menu|offers)/.test(url) && !url.startsWith(STUB));

/**
 * Opens a page and waits until the streamed page has been put where the loading screen was. For a few milliseconds the server's hidden copy and the page's own exist side
 * by side (that is how React moves a streamed page in, and the hidden one is never seen), so a locator that runs in that moment can find every element twice.
 */
async function open(page: Page, url: string) {
  await page.goto(url);
  await inPlace(page);
}
async function inPlace(page: Page) {
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"] [data-testid]') && !document.querySelector('[data-testid="portal-splash"]:not([hidden] *)'), undefined, { timeout: 20_000 });
}
const menuRoot = (page: Page) => page.getByTestId('menu-v2');

const qr = (f: Fixture, table = 2, token = 'abc123') => `/r/${f.slug}?menu=v2&table=${table}&t=${token}`;
const timingOf = (html: string) => html.match(/data-rm-server-timing="([^"]*)"/)?.[1] ?? '';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
});

test.describe('the first HTML', () => {
  test('already holds the restaurant, its plates with real <img> tags, its colour and the table, with no script and no redirect', async ({ request }, testInfo) => {
    const f = fixture('html');
    await put(request, f);
    const response = await request.get(qr(f), { maxRedirects: 0 });
    expect(response.status(), 'a page, not a redirect').toBe(200);
    expect(response.headers()['location']).toBeUndefined();
    const html = await response.text();

    expect(html).toContain(f.restaurant.name);
    for (const name of ['Paneer tikka', 'Corn chaat', 'Samosa', 'Chicken lollipop', 'Hara bhara kebab', 'Cheese balls']) expect(html, name).toContain(name);
    expect(html).toContain('Table 2');
    expect(html).toContain('<title>' + f.restaurant.name); // generateMetadata: the restaurant's name is the tab's title

    const plates = html.match(/<img\b[^>]*>/g)?.filter((tag) => tag.includes(PHOTO)) ?? [];
    expect(plates.length, 'one <img> for each of the six plates').toBeGreaterThanOrEqual(6);
    // The first four load at once (no `loading="lazy"`), the rest are lazy.
    for (const tag of plates.slice(0, 4)) expect(tag).not.toContain('loading="lazy"');
    expect(html, 'the priority plates are preloaded from the head').toMatch(/<link rel="preload" as="image" href="[^"]*restonu-logo.png"/);
    for (const tag of plates.slice(4)) expect(tag).toContain('loading="lazy"');

    // The restaurant's colour is in the document before any script has run (the variables the browser sets afterwards are these very values).
    const scheme = generateTheme({ brandPrimaryHex: SEED });
    expect(html).toContain(`:root:not([data-guest-seed]){--md-sys-color-primary:${scheme.light.hex.primary}!important`);
    expect(html).toContain('prefers-color-scheme:dark');

    expect(timingOf(html)).toMatch(/^entry;dur=[\d.]+, menu;dur=[\d.]+;desc=(miss|hit|stale)$/);
    testInfo.annotations.push({ type: 'html-bytes', description: String(Buffer.byteLength(html)) });
  });

  test('the colour is on the screen without any script', async ({ browser, baseURL }) => {
    const f = fixture('colour');
    const request = (await browser.newContext()).request;
    await put(request, f);
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
    const page = await context.newPage();
    await page.goto(`${baseURL}${qr(f)}`, { waitUntil: 'domcontentloaded' });
    const scheme = generateTheme({ brandPrimaryHex: SEED });
    const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary').trim());
    expect(primary).toBe(scheme.light.hex.primary);
    const ground = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="menu-v2"]')!).getPropertyValue('--menu-ground').trim());
    expect(ground).toMatch(/^#[0-9a-f]{6}$/i);
    await context.close();
  });
});

test.describe('the colours', () => {
  // The first HTML paints the restaurant's colours before any script has run; the script then sets the same values itself. Nothing may change when it takes over.
  for (const scheme of ['light', 'dark'] as const) {
    test(`the ${scheme} colours before the script and after it are the same`, async ({ browser, baseURL }) => {
      const f = fixture(`colours${scheme}`);
      const request = (await browser.newContext()).request;
      await put(request, f);
      const probe = () =>
        (document.querySelector('[data-testid="menu-v2"]') as HTMLElement | null)
          ? {
              primary: getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary').trim(),
              surface: getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-surface').trim(),
              ground: getComputedStyle(document.querySelector('[data-testid="menu-v2"]')!).getPropertyValue('--menu-ground').trim(),
              deep: getComputedStyle(document.querySelector('[data-testid="menu-v2"]')!).getPropertyValue('--menu-deep').trim(),
              ink: getComputedStyle(document.querySelector('[data-testid="menu-v2"]')!).getPropertyValue('--menu-ink').trim(),
              paint: getComputedStyle(document.querySelector('[data-testid="menu-v2"]')!).backgroundColor,
            }
          : null;

      const plain = await browser.newContext({ javaScriptEnabled: false, colorScheme: scheme, viewport: { width: 375, height: 812 } });
      const before = await plain.newPage();
      await before.goto(`${baseURL}${qr(f)}`, { waitUntil: 'domcontentloaded' });
      const first = await before.evaluate(probe);
      await plain.close();

      const live = await browser.newContext({ colorScheme: scheme, viewport: { width: 375, height: 812 } });
      const after = await live.newPage();
      await answerBrowserRpc(after, browserAnswers(f, { id: 't2', number: 2, isParcel: false }));
      await open(after, qr(f));
      await after.waitForURL(`**/r/${f.slug}/menu`);
      await expect(after.locator('html')).toHaveAttribute('data-theme', scheme);
      await expect(after.locator('html')).toHaveAttribute('data-guest-seed', '1'); // the server's rule has been handed over
      await settle(after);
      const second = await after.evaluate(probe);
      await live.close();

      expect(first, 'the first paint has the restaurant colours').toBeTruthy();
      expect(second).toEqual(first);
      const generated = generateTheme({ brandPrimaryHex: SEED })[scheme];
      expect(first!.primary).toBe(generated.hex.primary);
    });
  }
});

test.describe('a QR link, with the script', () => {
  test('a table: the menu is drawn in place, no redirect, no browser round trip, then the address is tidied to /menu', async ({ page, request }) => {
    const f = fixture('table');
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f, { id: 't2', number: 2, isParcel: false }));
    const errors = watchErrors(page);
    const requests: string[] = [];
    const navigations: string[] = [];
    page.on('request', (r) => {
      requests.push(r.url());
      if (r.isNavigationRequest()) navigations.push(r.url());
    });

    await open(page, qr(f));
    await expect(menuRoot(page)).toBeVisible();
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('table-badge')).toHaveText('Table 2');
    await page.waitForURL(`**/r/${f.slug}/menu`);

    // At the moment the address is tidied the page has hydrated: nothing has been asked of the database from the browser, and no second page was fetched.
    expect(rpcCalls(requests), 'no guest_entry, guest_menu or guest_offers call from the browser before the screen is up').toEqual([]);
    expect(requests.filter((url) => url.includes('_rsc=') && new URL(url).pathname === `/r/${f.slug}/menu`), 'no client-side hop to /menu').toEqual([]);
    expect(navigations, 'one document').toHaveLength(1);
    // What the entry page used to leave behind for the rest of the visit.
    const stored = await page.evaluate((slug) => JSON.parse(sessionStorage.getItem(`rm:v1:entry:${slug}`) ?? 'null'), f.slug);
    expect(stored.table).toMatchObject({ number: 2, isParcel: false });
    expect(stored.restaurant.id).toBe(f.restaurant.id);
    expect(await page.evaluate(() => localStorage.getItem('rm:menu-version-v2'))).toBe('v2');
    // The loading screens never showed once the menu was there.
    await expect(page.locator('[data-testid="portal-splash"]:visible')).toHaveCount(0);
    await expect(page.getByTestId('food-loader')).toHaveCount(0);
    await settle(page);
    expect(errors, 'no console error, no hydration error').toEqual([]);

    // A reload now uses the address and session storage, as before: still the menu, still Table 2.
    await page.reload();
    await inPlace(page);
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('table-badge')).toHaveText('Table 2');
    expect(errors).toEqual([]);
  });

  test('takeaway: a link with no table (or ?table=parcel) says Parcel', async ({ page, request }) => {
    const f = fixture('parcel');
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f));
    await open(page, `/r/${f.slug}?menu=v2`);
    await expect(page.getByTestId('table-badge')).toHaveText('Parcel');
    await page.waitForURL(`**/r/${f.slug}/menu`);
    const noTable = await page.evaluate((slug) => JSON.parse(sessionStorage.getItem(`rm:v1:entry:${slug}`) ?? 'null'), f.slug);
    expect(noTable.table, 'no table in the link is takeaway: null').toBe(null);

    // ?table=parcel is the parcel table of the restaurant (table 0), which the database answers with.
    await open(page, `/r/${f.slug}?menu=v2&table=parcel`);
    await expect(page.getByTestId('table-badge')).toHaveText('Parcel');
    const parcel = await page.evaluate((slug) => JSON.parse(sessionStorage.getItem(`rm:v1:entry:${slug}`) ?? 'null'), f.slug);
    expect(parcel.table).toMatchObject({ number: 0, isParcel: true });
  });

  test('the table secret is checked on every scan: a rotated or missing secret is refused even though the menu is cached', async ({ page, request }) => {
    const f = fixture('token', { requireToken: true });
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f));
    // The good scan fills the menu cache...
    await open(page, qr(f));
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    const before = (await callsOf(request, f)).length;

    // ...and neither a wrong secret nor no secret may read it.
    for (const url of [`/r/${f.slug}?menu=v2&table=2&t=zzzz`, `/r/${f.slug}?menu=v2&table=2`]) {
      const response = await request.get(url, { maxRedirects: 0 });
      const html = await response.text();
      expect(html, url).not.toContain('Paneer tikka');
      await open(page, url);
      await expect(page.getByTestId('not-found-ticket')).toBeVisible();
      await expect(page.getByTestId('dish-d1')).toHaveCount(0);
      expect(new URL(page.url()).search, 'the address of a wrong link is left as it is').toContain('table=2');
    }
    const calls = (await callsOf(request, f)).slice(before);
    expect(calls.filter((c) => c.fn === 'guest_entry').length, 'every scan asks the database').toBeGreaterThanOrEqual(4);
    expect(calls.filter((c) => c.fn === 'guest_menu'), 'a refused scan never even loads a menu').toHaveLength(0);
  });

  test('a table that does not exist, an unknown restaurant and a switched-off restaurant each say so, in place', async ({ page, request }) => {
    const f = fixture('wrong');
    await put(request, f);
    await open(page, `/r/${f.slug}?menu=v2&table=99`);
    await expect(page.getByTestId('not-found-ticket')).toBeVisible();
    expect(page.url()).toContain('table=99');

    await open(page, `/r/no-such-restaurant-${RUN}?menu=v2&table=2`);
    await expect(page.getByTestId('not-found-ticket')).toBeVisible();

    const off = fixture('off', { active: false });
    await put(request, off);
    const html = await (await request.get(qr(off), { maxRedirects: 0 })).text();
    expect(html, 'the message is in the first HTML').toContain('data-testid="entry-message"');
    await open(page, qr(off));
    await expect(page.getByTestId('entry-message')).toBeVisible();
    await expect(page.getByTestId('dish-d1')).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(`/r/${off.slug}`);
  });

  test('the old path stays for ?menu=v1, ?ssr=0 and the demo restaurants: the server draws nothing there', async ({ page, request }) => {
    const f = fixture('old');
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f, { id: 't2', number: 2, isParcel: false }));

    const v1 = await (await request.get(`/r/${f.slug}?menu=v1&table=2&t=abc123`)).text();
    const off = await (await request.get(`/r/${f.slug}?menu=v2&table=2&t=abc123&ssr=0`)).text();
    const demo = await (await request.get('/r/demo?menu=v2&table=5')).text();
    for (const html of [v1, off, demo]) {
      expect(html).not.toContain('data-rm-server-timing');
      expect(html).toContain('portal-splash');
    }
    expect(v1).not.toContain('Paneer tikka');
    expect(off).not.toContain('Paneer tikka');

    // Through the browser they still end at the same screens, by the old route (a redirect to /menu and the browser's own calls).
    await open(page, `/r/${f.slug}?menu=v1&table=2&t=abc123`);
    await page.waitForURL(`**/r/${f.slug}/menu`);
    await expect(page.getByTestId('category-nav')).toBeVisible();
    await expect(page.getByTestId('menu-v2')).toHaveCount(0);

    await open(page, `/r/${f.slug}?menu=v2&table=2&t=abc123&ssr=0`);
    await page.waitForURL(`**/r/${f.slug}/menu`);
    await expect(menuRoot(page)).toBeVisible();
    await expect(page.getByTestId('dish-d1')).toBeVisible();
  });

  test('/menu opened directly is drawn by the server too; the table comes from session storage, and nothing is said about it until then', async ({ page, request }) => {
    const f = fixture('direct');
    await put(request, f);
    const html = await (await request.get(`/r/${f.slug}/menu`)).text();
    expect(html).toContain('Paneer tikka');
    expect(html).toMatch(/data-testid="table-badge"[^>]*>( |&nbsp;|&#160;)<\/p>/); // reserved, empty: never a "Parcel" that turns into a table
    expect(html).not.toMatch(/data-testid="table-badge"[^>]*>(Parcel|Table)/);

    await answerBrowserRpc(page, browserAnswers(f));
    const errors = watchErrors(page);
    // A visit that came through the QR link: the table is in storage.
    await page.addInitScript(
      ([slug, restaurant]) => {
        if (!sessionStorage.getItem(`rm:v1:entry:${slug}`)) sessionStorage.setItem(`rm:v1:entry:${slug}`, JSON.stringify({ restaurant, table: { id: 't3', number: 3, isParcel: false } }));
      },
      [f.slug, f.restaurant] as const,
    );
    await open(page, `/r/${f.slug}/menu`);
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('table-badge')).toHaveText('Table 3');
    expect(errors).toEqual([]);

    // A visit with nothing in storage is takeaway (what the entry page made of a link with no table).
    const fresh = await page.context().browser()!.newContext({ viewport: { width: 375, height: 812 } });
    const page2 = await fresh.newPage();
    await answerBrowserRpc(page2, browserAnswers(f));
    await open(page2, `${new URL(page.url()).origin}/r/${f.slug}/menu`);
    await expect(page2.getByTestId('table-badge')).toHaveText('Parcel');
    const stored = await page2.evaluate((slug) => JSON.parse(sessionStorage.getItem(`rm:v1:entry:${slug}`) ?? 'null'), f.slug);
    expect(stored.table ?? null).toBe(null);
    await fresh.close();
  });
});

test.describe('the menu keeps itself fresh, quietly', () => {
  test('a price and a sold-out dish change arrive without a loading screen; an unchanged answer redraws nothing; a failed refresh keeps the menu', async ({ page, request }) => {
    const f = fixture('fresh');
    f.menu = menu(120, false);
    await put(request, f);
    // What the browser is told a few seconds later: a new price and a dish gone.
    const newer = { ...f, menu: menu(150, true) };
    await answerBrowserRpc(page, { guest_entry: browserAnswers(f).guest_entry, guest_menu: newer.menu, guest_offers: [] });
    await page.addInitScript(() => {
      (window as unknown as { __loaders: number }).__loaders = 0;
      new MutationObserver(() => {
        if (document.querySelector('[data-testid="food-loader"], [data-testid="portal-splash"]:not([hidden] *)')) (window as unknown as { __loaders: number }).__loaders += 1;
      }).observe(document, { childList: true, subtree: true });
    });
    const errors = watchErrors(page);

    await open(page, qr(f));
    await expect(page.getByTestId('dish-d1').getByTestId('dish-price')).toContainText('120');
    await expect(page.getByTestId('dish-available-d2')).toBeVisible();
    const loadersBefore = await page.evaluate(() => (window as unknown as { __loaders: number }).__loaders);

    await expect(page.getByTestId('dish-d1').getByTestId('dish-price')).toContainText('150', { timeout: 15_000 });
    await expect(page.getByTestId('dish-sold-out-d2')).toBeVisible();
    const loadersAfter = await page.evaluate(() => (window as unknown as { __loaders: number }).__loaders);
    expect(loadersAfter, 'no FoodLoader or splash was drawn by the refresh').toBe(loadersBefore);
    await expect(page.locator('[data-testid="portal-splash"]:visible')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('a refresh that finds the same menu changes nothing on the page; one that fails keeps what is there', async ({ page, request }) => {
    const f = fixture('same');
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f));
    await open(page, qr(f));
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await page.evaluate(() => {
      const w = window as unknown as { __mutations: number };
      w.__mutations = 0;
      new MutationObserver((list) => (w.__mutations += list.length)).observe(document.querySelector('[data-testid="menu-v2"]')!, { childList: true, subtree: true, attributes: true, characterData: true });
    });
    const refreshed = await page.waitForRequest((r) => r.url().includes('/rest/v1/rpc/guest_menu') && r.method() === 'POST', { timeout: 15_000 });
    expect(refreshed).toBeTruthy();
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { __mutations: number }).__mutations), 'DOM mutations caused by a refresh that found nothing new').toBe(0);

    // The tab comes back after more than a minute, and the network is down: the menu stays, no error is drawn.
    await page.unroute('**/rest/v1/rpc/guest_menu**');
    await page.route('**/rest/v1/rpc/guest_menu**', (route) => (route.request().method() === 'OPTIONS' ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }) : route.abort()));
    await page.clock.install();
    await page.clock.fastForward(61_000);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForTimeout(500);
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('menu-error')).toHaveCount(0);
    await expect(page.getByTestId('food-loader')).toHaveCount(0);
  });
});

test.describe('language', () => {
  // Hindi and Gujarati: the first HTML and the first client render must say the same (prices and numbers are formatted by Node on the server and by the browser on the client).
  for (const [code, tableWord, dishName] of [
    ['hi', 'टेबल 2', 'पनीर टिक्का'],
    ['gu', 'ટેબલ 2', 'પનીર ટિક્કા'],
  ] as const) {
    test(`the rm-locale cookie (${code}) sets the language of the first HTML and of the screen; no hydration error`, async ({ page, request, baseURL }) => {
      const f = fixture(`lang${code}`);
      await put(request, f);
      await answerBrowserRpc(page, browserAnswers(f));
      const html = await (await request.get(qr(f), { headers: { cookie: `rm-locale=${code}` } })).text();
      expect(html).toContain(tableWord);
      expect(html).toContain(dishName);
      expect(html).not.toContain('Table 2');

      // The language switcher saves both: the cookie for the server, localStorage for the browser's own detection.
      await page.context().addCookies([{ name: 'rm-locale', value: code, url: baseURL! }]);
      await page.addInitScript((value) => localStorage.setItem('rm:v1:locale', value), code);
      const errors = watchErrors(page);
      await open(page, qr(f));
      await expect(page.getByTestId('table-badge')).toHaveText(tableWord);
      await expect(page.getByTestId('dish-d1')).toContainText(dishName);
      await expect(page.getByTestId('dish-d1').getByTestId('dish-price')).toHaveText(/120/);
      await page.waitForURL(`**/r/${f.slug}/menu`);
      await settle(page);
      expect(errors).toEqual([]);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
    });
  }

  test('without a cookie the primary Accept-Language tag decides; a language the restaurant does not offer is English', async ({ request }) => {
    const f = fixture('accept');
    const hiOnly = fixture('accepthi', { restaurant: { enabledLocales: ['en', 'hi'] } });
    await put(request, f);
    await put(request, hiOnly);
    const get = async (fx: Fixture, headers: Record<string, string>) => (await request.get(qr(fx), { headers })).text();
    expect(await get(f, { 'accept-language': 'gu-IN,gu;q=0.9,en;q=0.8' })).toContain('ટેબલ 2');
    expect(await get(f, { 'accept-language': 'hi' })).toContain('टेबल 2');
    expect(await get(f, { 'accept-language': 'fr-FR,fr;q=0.9,hi;q=0.5' }), 'only the primary tag counts, as navigator.language does in the browser').toContain('Table 2');
    expect(await get(f, {})).toContain('Table 2');
    expect(await get(hiOnly, { 'accept-language': 'gu-IN' })).toContain('Table 2');
    expect(await get(hiOnly, { cookie: 'rm-locale=gu', 'accept-language': 'hi' }), 'a saved language the restaurant does not offer is skipped').toContain('टेबल 2');
    expect(await get(f, { cookie: 'rm-locale=hi', 'accept-language': 'gu' }), 'the saved choice beats the browser').toContain('टेबल 2');
  });
});

test.describe('the rest of the visit', () => {
  test('the language chosen on the server-drawn menu carries to the cart (the nested provider hands it to the root one)', async ({ page, request }) => {
    const f = fixture('visit');
    await put(request, f);
    await answerBrowserRpc(page, browserAnswers(f, { id: 't2', number: 2, isParcel: false }));
    const errors = watchErrors(page);
    await open(page, qr(f));
    await page.waitForURL(`**/r/${f.slug}/menu`);
    await expect(page.getByTestId('table-badge')).toHaveText('Table 2');

    await page.getByTestId('more-menu').click();
    await page.getByRole('menuitemradio', { name: 'हिन्दी' }).click();
    await expect(page.getByTestId('table-badge')).toHaveText('टेबल 2');
    await page.keyboard.press('Escape');

    await page.getByTestId('cart-button').click();
    await page.waitForURL(`**/r/${f.slug}/cart`);
    await expect(page.getByTestId('cart-empty')).toContainText('आपका कार्ट खाली है'); // the cart reads the language the guest chose on the menu
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

    expect(errors).toEqual([]);
  });
});

test.describe('the cache', () => {
  test('a menu is asked of the database once for many scans; every scan asks about the table; the hit and miss are in the document', async ({ request }) => {
    const f = fixture('cache');
    await put(request, f);
    const first = await (await request.get(qr(f))).text();
    const second = await (await request.get(qr(f, 3, 'def456'))).text();
    const third = await (await request.get(`/r/${f.slug}/menu`)).text();
    expect(timingOf(first)).toContain('desc=miss');
    expect(timingOf(second)).toContain('desc=hit');
    expect(timingOf(third)).toContain('desc=hit');
    const calls = await callsOf(request, f);
    expect(calls.filter((c) => c.fn === 'guest_menu')).toHaveLength(1);
    expect(calls.filter((c) => c.fn === 'guest_offers')).toHaveLength(1);
    expect(calls.filter((c) => c.fn === 'guest_entry')).toHaveLength(3);
    expect(second).toContain('Table 3');
  });

  test('a database that is down hands the visit to the old path; the page still opens', async ({ page, request }) => {
    const f = fixture('down');
    await put(request, { ...f, failMenu: true } as Fixture); // the entry works; the menu and the offers answer 500
    await answerBrowserRpc(page, browserAnswers(f, { id: 't2', number: 2, isParcel: false }));
    // Whatever the server could not do, the browser still can: the same menu through the old route (the entry page, a redirect to /menu, the browser's own calls).
    const html = await (await request.get(qr(f))).text();
    expect(html).not.toContain('Paneer tikka');
    expect(html).toContain('portal-splash');
    await open(page, qr(f));
    await page.waitForURL(`**/r/${f.slug}/menu`);
    await expect(page.getByTestId('dish-d1')).toBeVisible();
    await expect(page.getByTestId('table-badge')).toHaveText('Table 2');
  });
});

test.describe('the revalidate hook (the real database, an e2e restaurant)', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.describe.configure({ mode: 'serial' });

  test('401 when signed out, 400 for a bad id; an owner may purge their own restaurant and no other', async ({ page, request }) => {
    const own = tenantId('live');
    const other = tenantId('menu');
    expect((await request.post('/api/admin/revalidate-menu', { data: { restaurantId: own } })).status()).toBe(401);
    expect((await request.post('/api/admin/revalidate-menu', { data: { restaurantId: own }, headers: { origin: 'https://evil.example' } })).status()).toBe(403);

    await signInLive(page, 'live', 'owner');
    expect((await page.request.post('/api/admin/revalidate-menu', { data: { restaurantId: 'nope' } })).status()).toBe(400);
    expect((await page.request.post('/api/admin/revalidate-menu', { data: { restaurantId: own } })).status()).toBe(200);
    const foreign = await page.request.post('/api/admin/revalidate-menu', { data: { restaurantId: other } });
    expect([403, 404]).toContain(foreign.status());
  });

  test('after a purge the next guest gets the new menu at once, not after the 60 seconds', async ({ page, request }) => {
    const id = tenantId('live');
    const f = fixture('purge', { restaurant: { id } });
    f.menu = menu(120);
    await signInLive(page, 'live', 'owner');
    await page.request.post('/api/admin/revalidate-menu', { data: { restaurantId: id } }); // forget whatever an earlier run left
    await put(request, f);
    const read = async () => {
      const html = await (await request.get(qr(f))).text();
      return { price: /data-testid="dish-price"[^>]*>(?:[^<]*<[^>]*>)*?[^<]*?(\d{3})/.exec(html)?.[1], timing: timingOf(html) };
    };
    expect((await read()).timing).toContain('desc=miss');
    f.menu = menu(150);
    await put(request, f);
    expect((await read()).timing, 'inside the minute the copy is served').toContain('desc=hit');
    expect((await page.request.post('/api/admin/revalidate-menu', { data: { restaurantId: id } })).status()).toBe(200);
    const after = await (await request.get(qr(f))).text();
    expect(after).toContain('150');
    expect(timingOf(after)).toContain('desc=miss');
  });
});
