// What the speed harness measures: each "cell" is one route (or scenario) with its definition of "page usable", written as DOM selectors
// found by reading the real components, so the SAME definition works on the baseline and on every later commit. No app code carries
// performance marks. A cell is measured per profile (profiles.mjs) and per cache variant:
//   cold  a fresh browser context (empty HTTP cache, no storage) with the sign-in cookies where the route needs them, plus the cache disabled
//   warm  the same context after one unthrottled visit, so JS/CSS/fonts come from the HTTP cache and anything the app keeps in storage is there
//
// usable: [{ selector, min }]  every rule must match at least `min` rendered elements. `selector` may be a comma list ("A, B" = either).
// role:   the e2e-perf test account to be signed in as (lib/auth.mjs): owner | kitchen | platform. null = a visitor.
// path:   a string, or an async function for links that need a secret read from the database at run time.
import { rajuEntryPath, prepareKitchen } from './setup.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The most recent press time of the page (ms since its time origin), set by the collector. */
const lastDown = (page) => page.evaluate(() => window.__perf.lastDown ?? null);

/** Longest event duration of each interaction (event timing, which ends at the next paint) since `since` ms, as web-vitals' INP would see it. */
async function interactionsSince(page, since) {
  return page.evaluate((since) => {
    const byId = new Map();
    for (const e of window.__perf.events) {
      if (e.s < since) continue;
      const key = e.id || `solo-${e.n}-${e.s}`;
      const cur = byId.get(key);
      if (!cur || e.d > cur.d) byId.set(key, { name: e.n, target: e.t, duration: e.d, inputDelay: Math.max(0, e.ps - e.s), processing: Math.max(0, e.pe - e.ps), presentation: Math.max(0, e.s + e.d - e.pe), discrete: Boolean(e.id) });
    }
    return [...byId.values()].filter((i) => i.discrete).sort((a, b) => b.duration - a.duration);
  }, since);
}

const worst = (list) => (list.length ? list[0].duration : null);

/** Time from the last trusted press to the moment a selector appears (or, with gone=true, disappears), measured in the page. */
async function waitUntilSelector(page, { timeout = 45_000 } = {}) {
  await page.waitForFunction(() => window.__perf.untilAt != null, null, { timeout, polling: 100 });
  const at = await page.evaluate(() => window.__perf.untilAt);
  const down = await lastDown(page);
  return down == null ? null : Math.round((at - down) * 10) / 10;
}

async function armUntil(page, selector, gone = false) {
  await page.evaluate(({ selector, gone }) => window.__perf.until(selector, gone), { selector, gone });
}

/** After a tap: what the app asked Supabase for, until the network had been quiet for 1.5 s. */
async function afterTap(page, net, sinceEpoch) {
  const quietStart = Date.now();
  while (Date.now() - quietStart < 20_000 && !(net.quietForMs() >= 1500)) await sleep(100);
  const calls = net.requests.filter((r) => r.startWall >= sinceEpoch && /\.supabase\.co/.test(r.url) && r.type !== 'Preflight' && r.method !== 'OPTIONS');
  return {
    supabaseRequests: calls.length,
    rpcCalls: calls.map((r) => r.url.match(/rpc\/([\w-]+)/)?.[1] ?? r.method).join(','),
    responseBytes: calls.reduce((n, r) => n + r.encoded, 0),
    responseDecodedBytes: calls.reduce((n, r) => n + r.decoded, 0),
  };
}

// ── Scenarios: run after the page is usable, return extra metrics for the sample ──────────────────────────────────────────────────────────

/** Guest menu: open search, type two letters, open the first dish's sheet. */
async function guestInteract(page, { net }) {
  const out = {};
  const t0 = await page.evaluate(() => performance.now());
  // 1. Search: the toggle opens the field.
  await armUntil(page, '[data-testid="search-input"]');
  await page.getByTestId('search-toggle').click();
  out.searchOpenMs = await waitUntilSelector(page);
  // 2. Typing: two real key presses, 150 ms apart (event timing of keydown/keyup/input).
  const typeStart = await page.evaluate(() => performance.now());
  await page.getByTestId('search-input').pressSequentially('pa', { delay: 150 });
  await sleep(1200);
  const typing = await interactionsSince(page, typeStart);
  out.typingWorstMs = worst(typing);
  // 3. Open a dish: the whole card is one button; the drawer holds `sheet-panel`.
  const card = page.locator('[data-testid^="dish-photo-"]').first();
  if ((await card.count()) === 0) {
    out.note = 'search left no dish to open';
    return out;
  }
  const dishStart = await page.evaluate(() => performance.now());
  await armUntil(page, '[data-testid="sheet-panel"]');
  await card.click();
  out.dishOpenMs = await waitUntilSelector(page);
  await sleep(900);
  const opening = await interactionsSince(page, dishStart);
  out.dishTapWorstMs = worst(opening);
  out.interactions = [...typing, ...opening].slice(0, 8);
  out.inpScripted = worst([...typing, ...opening].sort((a, b) => b.duration - a.duration));
  void net;
  void t0;
  return out;
}

/** Kitchen: tap the primary button of the first new ticket (Accept) and time the screen's answer (INP-style) and what the app fetched next. */
async function kitchenAdvance(page, { net }) {
  const ticket = page.locator('[data-testid="kds-ticket"][data-status="pending"]').first();
  if ((await ticket.count()) === 0) return { note: 'no new ticket to advance' };
  const id = await ticket.getAttribute('data-order');
  const start = await page.evaluate(() => performance.now());
  const sinceEpoch = Date.now();
  await armUntil(page, `[data-testid="kds-ticket"][data-order="${id}"]:not([data-status="pending"])`);
  await ticket.getByTestId('kds-primary').click();
  const tapToUiMs = await waitUntilSelector(page, { timeout: 60_000 });
  const taps = await interactionsSince(page, start);
  const fetched = await afterTap(page, net, sinceEpoch - 50);
  return { tapToUiMs, inpScripted: worst(taps), interactions: taps.slice(0, 4), afterTap: fetched };
}

export const SECOND = 1000;

/** The cells of the harness, in the order they are run. `report: true` = measured and reported but not a target (the public home page). */
export const CELLS = [
  {
    id: 'home',
    title: '/ (public site, report only)',
    path: '/',
    role: null,
    caches: ['cold'],
    report: true,
    usable: [{ selector: 'main#main h1', min: 1 }],
  },
  {
    id: 'guest-qr',
    title: '/r/raju QR entry (v2 menu)',
    // A printed code carries ?table=N&t=<token>; table 5 does not exist for raju (tables 0-4), so the link uses table 2 with its real token.
    path: () => rajuEntryPath(2),
    redactQuery: true,
    role: null,
    caches: ['cold'],
    usable: [{ selector: '[data-testid="menu-v2"] article[data-testid^="dish-"]', min: 1 }],
    marks: [{ name: 'splash', selector: '[data-testid="portal-splash"]' }, { name: 'menuShell', selector: '[data-testid="menu-v2"]' }],
    lcpImportant: true,
  },
  {
    id: 'admin-login',
    title: '/admin/login',
    path: '/admin/login',
    role: null,
    caches: ['cold'],
    usable: [{ selector: '[data-testid="sign-in-submit"]', min: 1 }],
  },
  {
    id: 'platform-login',
    title: '/platform/login',
    path: '/platform/login',
    role: null,
    caches: ['cold'],
    usable: [{ selector: '[data-testid="platform-sign-in-submit"]', min: 1 }],
  },
  {
    id: 'admin',
    title: '/admin (overview)',
    path: '/admin',
    role: 'owner',
    caches: ['cold', 'warm'],
    usable: [{ selector: '[data-testid="admin-shell"]', min: 1 }, { selector: '[data-testid="stat-orders-value"]', min: 1 }],
    marks: [{ name: 'shell', selector: '[data-testid="admin-shell"]' }],
  },
  {
    id: 'admin-menu',
    title: '/admin/menu',
    path: '/admin/menu',
    role: 'owner',
    caches: ['cold', 'warm'],
    usable: [{ selector: '[data-testid="menu-toolbar"]', min: 1 }, { selector: '[data-testid^="dish-row-"]', min: 3 }],
    marks: [{ name: 'shell', selector: '[data-testid="admin-shell"]' }],
  },
  {
    id: 'kitchen',
    title: '/kitchen',
    path: '/kitchen',
    role: 'kitchen',
    caches: ['cold', 'warm'],
    // The board starts each profile in its standard state (4 new, 2 in progress, 1 ready, 40 closed) and is only topped up between samples.
    prepareOnce: () => prepareKitchen({ reset: true }),
    prepare: () => prepareKitchen(),
    usable: [{ selector: '[data-testid="kds-board"]', min: 1 }, { selector: '[data-testid="kds-ticket"]', min: 1 }],
    marks: [{ name: 'shell', selector: '[data-testid="kds-header"]' }],
    idleMs: 10 * SECOND,
  },
  {
    id: 'platform',
    title: '/platform (dashboard)',
    path: '/platform',
    role: 'platform',
    caches: ['cold', 'warm'],
    usable: [{ selector: '[data-testid="platform-shell"]', min: 1 }, { selector: '[data-testid="dashboard-pipeline"], [data-testid="dashboard-empty"], [data-testid="dashboard-recent"]', min: 1 }],
    marks: [{ name: 'shell', selector: '[data-testid="platform-shell"]' }],
  },
  {
    id: 'platform-customers',
    title: '/platform/customers',
    path: '/platform/customers',
    role: 'platform',
    caches: ['cold', 'warm'],
    usable: [{ selector: '[data-testid="platform-shell"]', min: 1 }, { selector: '[data-testid="customers-table"], [data-testid="customers-cards"], [data-testid="customers-empty"]', min: 1 }],
    marks: [{ name: 'shell', selector: '[data-testid="platform-shell"]' }],
  },
  // Scenarios (cold, one profile each as asked on the command line; they repeat the page load of their route and add the interaction).
  {
    id: 'scn-guest-interact',
    title: 'scenario: guest menu search + dish sheet',
    path: () => rajuEntryPath(2),
    redactQuery: true,
    role: null,
    caches: ['cold'],
    scenario: guestInteract,
    usable: [{ selector: '[data-testid="menu-v2"] article[data-testid^="dish-"]', min: 1 }],
    marks: [{ name: 'splash', selector: '[data-testid="portal-splash"]' }, { name: 'menuShell', selector: '[data-testid="menu-v2"]' }],
  },
  {
    id: 'scn-kitchen-advance',
    title: 'scenario: kitchen Accept tap',
    path: '/kitchen',
    role: 'kitchen',
    caches: ['cold'],
    // The tap consumes a new ticket, so every sample starts from the standard board again.
    prepare: () => prepareKitchen({ reset: true }),
    scenario: kitchenAdvance,
    usable: [{ selector: '[data-testid="kds-board"]', min: 1 }, { selector: '[data-testid="kds-ticket"][data-status="pending"]', min: 1 }],
  },
  {
    id: 'scn-signin',
    title: 'scenario: staff sign-in (submit to admin shell)',
    kind: 'signin',
    path: '/admin/login',
    role: null,
    caches: ['cold'],
    usable: [{ selector: '[data-testid="sign-in-submit"]', min: 1 }],
  },
];

export const cellById = (id) => CELLS.find((c) => c.id === id);
