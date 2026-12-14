// Signed-in browser state for the staff routes. It signs in through the real sign-in form (so the cookies are exactly what a person gets) as
// a user of the isolated e2e-perf restaurant, at full speed and outside any measurement, and hands back Playwright's storageState.
//
// A state is renewed after 25 minutes: Supabase rotates refresh tokens, so a state kept for hours would see its access token expire and the
// stale refresh token get rejected, which would look like a slow page. Cookies only; nothing is written to disk and nothing is printed.
import { baseUrl, loadEnv } from './env.mjs';
import { DEVICE } from '../profiles.mjs';

const MAX_AGE_MS = 25 * 60 * 1000;

export const ACCOUNTS = {
  // `landing(pathname)` says where a signed-in person ends up. It must NOT match the sign-in page itself: an earlier version did, saved the state before the
  // sign-in finished, and produced a cookie-less state that the route guard bounced back to /admin/login.
  owner: { email: 'owner@e2e-perf.test', login: '/admin/login', submit: 'sign-in-submit', landing: (p) => p.startsWith('/admin') && !p.startsWith('/admin/login') },
  kitchen: { email: 'kitchen@e2e-perf.test', login: '/admin/login', submit: 'sign-in-submit', landing: (p) => (p.startsWith('/admin') || p.startsWith('/kitchen')) && !p.startsWith('/admin/login') },
  platform: { email: 'ops@e2e-platform.test', login: '/platform/login', submit: 'platform-sign-in-submit', landing: (p) => p.startsWith('/platform') && !p.startsWith('/platform/login') },
};

const cache = new Map();

export async function signInState(browser, role) {
  const hit = cache.get(role);
  if (hit && Date.now() - hit.at < MAX_AGE_MS) return hit.state;
  const account = ACCOUNTS[role];
  const password = loadEnv().E2E_PASSWORD;
  if (!password) throw new Error('E2E_PASSWORD is missing from .env.local: run `node scripts/tenants.mjs e2e-setup perf` first.');
  const context = await browser.newContext({ ...DEVICE, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl()}${account.login}`, { waitUntil: 'domcontentloaded' });
    await page.getByLabel(/^email/i).fill(account.email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByTestId(account.submit).click();
    await page.waitForURL((url) => account.landing(url.pathname), { timeout: 60_000 });
    // Let the first screen finish so the session cookies are settled before they are copied.
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
    const state = await context.storageState();
    if (!state.cookies.some((c) => c.name.includes('auth-token'))) throw new Error(`signing in as ${role} left no session cookie`);
    cache.set(role, { state, at: Date.now() });
    return state;
  } finally {
    await context.close();
  }
}

export const forgetStates = () => cache.clear();
