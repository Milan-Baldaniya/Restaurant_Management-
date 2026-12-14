// Request counters for the staff boot (speed program S2/S4). Run against a `next start` whose build had
//   NEXT_PUBLIC_SUPABASE_URL=http://localhost:<PROXY_PORT>   (so the browser AND the server's middleware go through the proxy below)
// and NEXT_PUBLIC_RM_STAFF_BOOT_CACHE=1 (after) or unset (before). The proxy forwards every request to the real Supabase project and logs
// {start, end, method, path, who} (who = "browser" when the request carries an Origin header, else "server": the middleware / API routes).
//
//   node docs/perf/staff-boot/count.mjs --app http://localhost:3141 --label after --profile laptop --out docs/perf/staff-boot/after-laptop.json
//
// Uses the e2e-live tenant (`node scripts/tenants.mjs e2e-setup`). Never prints a token or a password; the log keeps paths without query values
// of secrets (only table names and filters appear, user ids are replaced by "<uid>").
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { chromium } from '@playwright/test';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const APP = arg('app', 'http://localhost:3141');
const PROXY_PORT = Number(arg('proxy-port', '3199'));
const LABEL = arg('label', 'run');
const PROFILE = arg('profile', 'laptop');
const OUT = arg('out', `docs/perf/staff-boot/${LABEL}-${PROFILE}.json`);
const ROLE = arg('role', 'owner');

function readEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}
const env = readEnv();
const REAL = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
if (!env.E2E_PASSWORD) throw new Error('run `node scripts/tenants.mjs e2e-setup` first');

// ── The logging proxy ────────────────────────────────────────────────────────────────────────────────────────────────────
const log = [];
const proxy = http.createServer((req, res) => {
  const start = Date.now();
  const entry = { start, end: 0, method: req.method, path: req.url, who: req.headers.origin ? 'browser' : 'server', status: 0 };
  log.push(entry);
  const headers = { ...req.headers, host: REAL.host };
  const up = https.request({ hostname: REAL.hostname, port: 443, method: req.method, path: req.url, headers }, (upRes) => {
    entry.status = upRes.statusCode ?? 0;
    res.writeHead(upRes.statusCode ?? 502, upRes.headers);
    upRes.pipe(res);
    upRes.on('end', () => (entry.end = Date.now()));
  });
  up.on('error', () => {
    entry.end = Date.now();
    entry.status = 599;
    res.writeHead(502).end();
  });
  req.pipe(up);
});
await new Promise((resolve) => proxy.listen(PROXY_PORT, resolve));

// ── Classifying and counting ─────────────────────────────────────────────────────────────────────────────────────────────
const kindOf = (e) => {
  const p = e.path.split('?')[0];
  if (e.method === 'OPTIONS') return 'preflight';
  if (p.startsWith('/auth/v1/token')) return 'auth:token';
  if (p.startsWith('/auth/v1/user')) return 'auth:user';
  if (p.startsWith('/auth/v1/.well-known/jwks')) return 'auth:jwks';
  if (p.startsWith('/auth/v1/')) return 'auth:other';
  if (p.startsWith('/rest/v1/restaurant_users')) return 'restaurant_users';
  if (p.startsWith('/rest/v1/restaurant_modules')) return 'restaurant_modules';
  if (p.startsWith('/rest/v1/restaurants')) return 'restaurants';
  if (p.startsWith('/rest/v1/rpc/')) return `rpc:${p.slice('/rest/v1/rpc/'.length)}`;
  if (p.startsWith('/rest/v1/')) return `rest:${p.slice('/rest/v1/'.length)}`;
  return 'other';
};

/** Longest chain of requests where each one starts after the previous one ended (serial Supabase depth), preflights excluded. */
function serialDepth(entries) {
  const list = entries.filter((e) => e.method !== 'OPTIONS' && e.end).sort((a, b) => a.start - b.start);
  const best = new Array(list.length).fill(1);
  let max = list.length ? 1 : 0;
  for (let i = 0; i < list.length; i++)
    for (let j = 0; j < i; j++) if (list[i].start >= list[j].end && best[j] + 1 > best[i]) best[i] = best[j] + 1;
  for (const b of best) max = Math.max(max, b);
  return max;
}

function summarise(entries, t0) {
  const counts = {};
  const byWho = { browser: 0, server: 0 };
  for (const e of entries) {
    const k = kindOf(e);
    counts[k] = (counts[k] ?? 0) + 1;
    if (e.method !== 'OPTIONS') byWho[e.who]++;
  }
  const sequence = entries
    .filter((e) => e.method !== 'OPTIONS')
    .sort((a, b) => a.start - b.start)
    .map((e) => `${String(e.start - t0).padStart(5)}-${String(e.end ? e.end - t0 : '?').padStart(5)} ${e.who === 'server' ? 'S' : 'B'} ${e.method} ${kindOf(e)} ${e.status}`);
  return { counts, requests: entries.filter((e) => e.method !== 'OPTIONS').length, byWho, serialDepth: serialDepth(entries), sequence };
}

const slice = (from, to) => log.filter((e) => e.start >= from && e.start < to);

/** Waits until no request has started for `quietMs` (the navigation's own traffic is over), at most `maxMs`. */
async function quiet(quietMs = 1200, maxMs = 20000) {
  const began = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, 150));
    const last = log.length ? log[log.length - 1].start : 0;
    const open = log.some((e) => !e.end);
    if (!open && Date.now() - Math.max(last, began) > quietMs) return;
    if (Date.now() - began > maxMs) return;
  }
}

// ── The scenario ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const viewport = PROFILE === 'mobile' ? { width: 375, height: 812 } : { width: 1280, height: 800 };
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
} catch {
  browser = await chromium.launch({ channel: 'chrome' });
}
const context = await browser.newContext({ viewport, isMobile: PROFILE === 'mobile' });
const page = await context.newPage();
const pageRequests = []; // document / RSC requests to the staff routes (each one goes through the middleware)
page.on('request', (r) => {
  const u = new URL(r.url());
  if (u.origin === new URL(APP).origin && /^\/(admin|kitchen|platform)(\/|$)/.test(u.pathname)) pageRequests.push({ at: Date.now(), path: u.pathname + (u.searchParams.has('_rsc') ? ' (rsc)' : ''), type: r.resourceType() });
});

const results = { label: LABEL, profile: PROFILE, app: APP, when: new Date().toISOString(), steps: {} };
const email = `${ROLE}@e2e-live.test`;
const middlewareHits = (from, to) => pageRequests.filter((r) => r.at >= from && r.at < to && (r.type === 'document' || r.path.includes('(rsc)') || r.type === 'fetch')).length;

// 1. Cold sign-in (fresh browser profile: no cookies, no saved start-up copy).
await page.goto(`${APP}/admin/login`);
await page.getByTestId('sign-in-submit').waitFor();
await page.waitForTimeout(800);
await quiet(600);
let t0 = Date.now();
await page.getByLabel(/^email/i).fill(email);
await page.getByLabel('Password', { exact: true }).fill(env.E2E_PASSWORD);
const submitAt = Date.now();
await page.getByTestId('sign-in-submit').click();
await page.waitForURL((u) => !u.pathname.startsWith('/admin/login'), { timeout: 60000 });
const urlAt = Date.now();
await page.getByTestId('admin-shell').waitFor({ timeout: 60000 });
const shellAt = Date.now();
await page.getByTestId('stat-orders').waitFor({ timeout: 60000 });
const contentAt = Date.now();
await quiet();
results.steps.coldSignIn = { msToLeaveLogin: urlAt - submitAt, msToShell: shellAt - submitAt, msToFirstContent: contentAt - submitAt, ...summarise(slice(submitAt, Date.now()), submitAt), documentOrRscRequests: middlewareHits(submitAt, Date.now()) };

// 2. In-admin navigations by the sidebar / bottom bar (client-side routing).
const go = async (testId, href) => {
  const from = Date.now();
  const link = page.locator(`a[href="${href}"]`).first();
  if (!(await link.isVisible().catch(() => false)) && PROFILE === 'mobile') {
    // "More" holds the sections beyond the first four.
    await page.getByRole('link', { name: 'More' }).click().catch(() => undefined);
  }
  await link.click();
  await page.waitForURL(`**${href}`, { timeout: 30000 });
  const urlAt = Date.now();
  await quiet();
  const mine = slice(from, Date.now());
  // msToContent: from the click until the page's last Supabase request has finished (its data is on screen right after).
  const settled = Math.max(urlAt, ...mine.map((e) => e.end || 0));
  return { msToUrl: urlAt - from, msToContent: settled - from, ...summarise(mine, from), documentOrRscRequests: middlewareHits(from, Date.now()) };
};
results.steps.navToMenu = await go('nav-menu', '/admin/menu');
results.steps.navToOrders = await go('nav-orders', '/admin/orders');
results.steps.navToOverview = await go('nav-overview', '/admin');
results.steps.navToMenuAgain = await go('nav-menu', '/admin/menu');

// 3. Warm start: a full reload of the same page with the cookies and the saved start-up copy kept.
await page.waitForTimeout(500);
const reloadAt = Date.now();
await page.reload();
await page.getByTestId('admin-shell').waitFor({ timeout: 60000 });
const warmShellAt = Date.now();
await quiet();
const settledAt = Math.max(warmShellAt, ...slice(reloadAt, Date.now()).map((e) => e.end || 0));
results.steps.warmReloadMenu = { msToShell: warmShellAt - reloadAt, msToContent: settledAt - reloadAt, ...summarise(slice(reloadAt, Date.now()), reloadAt), documentOrRscRequests: middlewareHits(reloadAt, Date.now()) };

// 4. A second tab (new page, same profile): the saved copy and cookies are already there.
const tab = await context.newPage();
const tabAt = Date.now();
await tab.goto(`${APP}/admin`);
await tab.getByTestId('admin-shell').waitFor({ timeout: 60000 });
const tabShellAt = Date.now();
await quiet();
results.steps.secondTabOverview = { msToShell: tabShellAt - tabAt, ...summarise(slice(tabAt, Date.now()), tabAt) };

results.totalLogged = log.length;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
for (const [name, step] of Object.entries(results.steps)) {
  const c = step.counts;
  const pick = ['restaurants', 'restaurant_users', 'restaurant_modules', 'auth:user', 'auth:token', 'auth:jwks'].map((k) => `${k}=${c[k] ?? 0}`).join(' ');
  console.log(`${name.padEnd(18)} requests=${String(step.requests).padStart(3)} depth=${step.serialDepth} ${pick} preflights=${c.preflight ?? 0}${step.msToShell ? ` shell=${step.msToShell}ms` : ''}${step.msToContent ? ` content=${step.msToContent}ms` : ''}`);
}
await browser.close();
proxy.close();
process.exit(0);
