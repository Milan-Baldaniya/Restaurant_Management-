#!/usr/bin/env node
// The speed harness: loads each route in a real Chromium that behaves like a Galaxy-A15-class phone on Slow 4G (profiles.mjs), N times,
// and records Core Web Vitals (web-vitals attribution), bytes, requests and every Supabase call (the deterministic counters).
//
//   node scripts/perf/run.mjs                                   every cell x gate, floor, typical; 5 samples (9 when the spread is over 25 percent)
//   node scripts/perf/run.mjs --profiles gate --cells guest-qr  one profile, one route
//   node scripts/perf/run.mjs --n 3 --label try                 quick look; the label goes into the file name
//   PERF_PORT=3190 (default)  the local `next start` of a PRODUCTION build (NEXT_DIST_DIR=.next-perf)
//   PERF_BASE_URL=https://www.restonu.in   a deployed site instead: the only way to see Vercel region and function effects
//   PW_CHANNEL=chrome|msedge  the installed browser to use when Playwright's own Chromium is not installed
//
// Every sample uses a FRESH browser context and a fresh CPU micro-benchmark (stored with it). Results: docs/perf/results/<date>-<sha7>-<profile>.json.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { DEVICE, PROFILES, PROFILE_NAMES, applyProfile } from './profiles.mjs';
import { CELLS } from './routes.mjs';
import { ACCOUNTS, signInState } from './lib/auth.mjs';
import { cpuBench } from './lib/bench.mjs';
import { ROOT, baseUrl, isRemote, gitInfo, launchBrowser, loadEnv, parseArgs, writeJson } from './lib/env.mjs';
import { initScript } from './lib/inject.mjs';
import { serialDepth, watchNetwork } from './lib/network.mjs';
import { PRIMARY_METRICS, benchOf, printResult, resultPath, summarizeCell } from './report.mjs';
import { spread } from './lib/stats.mjs';
import { ensurePerfTenant } from './setup.mjs';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const USABLE_TIMEOUT = 120_000;
const SPREAD_LIMIT = 0.25;
// A sample whose CPU benchmark is this much slower than the fastest one seen in this run was taken while the machine was busy (a build, a test run,
// the laptop throttling): it is set aside, the harness waits 10 s and takes it again, up to NOISY_RETRIES times per cell. After that the sample is accepted
// but marked noisy: true in the file, so a reader knows.
const NOISE_FACTOR = 1.4;
const NOISY_RETRIES = 12;
const quiet = { best: Infinity };
const round = (n, d = 1) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : n);

/** Waits until nothing has crossed the network for `quietMs` (long polls and the realtime websocket do not count), or `maxMs` has passed. */
async function settle(net, { quietMs = 1500, maxMs = 30_000 } = {}) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (net.quietForMs() >= quietMs) return true;
    await sleep(100);
  }
  return false;
}

async function waitUsable(page, timeout = USABLE_TIMEOUT) {
  await page.waitForFunction(() => window.__perf && window.__perf.usable, null, { timeout, polling: 200 });
}

/** The server renders the page once before sampling starts, so the first sample does not pay for a cold server. */
async function warmServer(browser, cell, url) {
  const state = cell.role ? await signInState(browser, cell.role) : undefined;
  const context = await browser.newContext({ ...DEVICE, storageState: state, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 60_000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  } finally {
    await context.close();
  }
}

const redact = (path, cell) => (cell.redactQuery ? path.replace(/([?&]t=)[^&]+/, '$1<token>') : path);

async function collect(page, net, cdp, { usableRequired = true } = {}) {
  const raw = await page.evaluate(() => {
    const P = window.__perf;
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      vitals: P.vitals,
      longTasks: P.longTasks,
      usable: P.usable,
      firsts: P.firsts,
      errors: P.errors,
      now: performance.now(),
      timeOrigin: performance.timeOrigin,
      nav: nav && { responseStart: nav.responseStart, domContentLoaded: nav.domContentLoadedEventEnd, load: nav.loadEventEnd, transferSize: nav.transferSize, decodedBodySize: nav.decodedBodySize },
      url: location.pathname + location.search,
    };
  });
  const documents = net.requests.filter((r) => r.type === 'Document' && !r.redirectTo);
  const t0 = (net.requests.find((r) => r.type === 'Document') ?? { startWall: raw.timeOrigin }).startWall;
  const usableEpoch = raw.usable?.epoch ?? null;
  if (usableRequired && usableEpoch == null) throw new Error(`the page never became usable (still at ${raw.url})`);
  const counters = net.summarize(t0, usableEpoch);

  const fcp = raw.vitals.FCP?.value ?? null;
  // TBT proxy: the part of every long task over 50 ms that started after first paint, up to the end of the measurement. (Lighthouse's TBT stops at
  // Time To Interactive; with no TTI here the window is "until the network was quiet", so read it as a proxy and compare it only with itself.)
  const tasks = raw.longTasks.filter((t) => fcp != null && t.s >= fcp);
  const tbtProxy = tasks.reduce((n, t) => n + Math.max(0, t.d - 50), 0);
  const cdpMetrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const lcp = raw.vitals.LCP;

  const metrics = {
    usableMs: usableEpoch == null ? null : round(usableEpoch - t0),
    ttfbMs: round(raw.nav?.responseStart),
    fcp: round(fcp),
    lcp: round(lcp?.value),
    lcpTtfb: round(lcp?.ttfb),
    lcpLoadDelay: round(lcp?.loadDelay),
    lcpLoadDuration: round(lcp?.loadDuration),
    lcpRenderDelay: round(lcp?.renderDelay),
    cls: round(raw.vitals.CLS?.value ?? 0, 4),
    inp: raw.vitals.INP?.value ?? null,
    tbtProxy: round(tbtProxy),
    longTaskCount: raw.longTasks.length,
    longTaskMaxMs: round(Math.max(0, ...raw.longTasks.map((t) => t.d))),
    domContentLoadedMs: round(raw.nav?.domContentLoaded),
    loadEventMs: round(raw.nav?.load),
    documents: documents.length,
    requests: counters.requests,
    transferKb: counters.transferKb,
    jsTransferBytes: counters.jsTransferBytes,
    jsRequests: counters.jsRequests,
    jsDecodedBytes: counters.jsDecodedBytes,
    cachedResponses: counters.cachedResponses,
    bytes: counters.bytes,
    requestsByType: counters.requestsByType,
    supabase: { ...counters.supabase, calls: undefined, byName: undefined },
    firsts: Object.fromEntries(Object.entries(raw.firsts ?? {}).map(([name, v]) => [`${name}Ms`, round(v.epoch - t0)])),
    cdp: { scriptMs: round((cdpMetrics.ScriptDuration ?? 0) * 1000), layoutMs: round((cdpMetrics.LayoutDuration ?? 0) * 1000), styleMs: round((cdpMetrics.RecalcStyleDuration ?? 0) * 1000), taskMs: round((cdpMetrics.TaskDuration ?? 0) * 1000), heapMb: round((cdpMetrics.JSHeapUsedSize ?? 0) / 1048576), nodes: cdpMetrics.Nodes },
  };
  const info = {
    finalUrl: raw.url.replace(/([?&]t=)[^&]+/, '$1<token>'),
    lcpTarget: lcp?.target,
    lcpUrl: typeof lcp?.url === 'string' && lcp.url.startsWith('data:') ? `${lcp.url.slice(0, 24)}... (inline, ${lcp.url.length} chars)` : lcp?.url,
    lcpTag: lcp?.tag,
    document: counters.document,
    supabaseByName: counters.supabase.byName,
    calls: counters.supabase.calls,
    pageErrors: raw.errors,
  };
  return { metrics, info, longTasks: raw.longTasks, nowInPage: raw.now };
}

/** One navigation sample of a cell. */
async function runSample(browser, cell, profile, cache, opts) {
  const base = baseUrl();
  const path = typeof cell.path === 'function' ? await cell.path() : cell.path;
  const url = `${base}${path}`;
  const state = cell.role ? await signInState(browser, cell.role) : undefined;
  if (cell.prepare) await cell.prepare();
  const context = await browser.newContext({ ...DEVICE, storageState: state, serviceWorkers: 'block' });
  const started = Date.now();
  try {
    await context.addInitScript(initScript({ usable: cell.usable, marks: cell.marks }));
    let page = await context.newPage();
    await page.goto('about:blank');
    const benchMs = await cpuBench(page);

    if (cache === 'warm') {
      // One unthrottled visit fills the HTTP cache (and whatever the app keeps in storage); the measured visit is a new page of the same context.
      await page.goto(url, { waitUntil: 'commit', timeout: 60_000 });
      await waitUsable(page, 60_000).catch(() => {});
      await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
      await page.close();
      page = await context.newPage();
    }

    const cdp = await applyProfile(context, page, profile, { cacheDisabled: cache === 'cold' });
    await cdp.send('Performance.enable');
    const net = watchNetwork(cdp, { supabaseHost: hostOf(loadEnv().NEXT_PUBLIC_SUPABASE_URL) });

    await page.goto(url, { waitUntil: 'commit', timeout: 120_000 });
    await waitUsable(page);
    await page.waitForLoadState('load', { timeout: 60_000 }).catch(() => {});
    await settle(net);

    let scenario;
    if (cell.scenario) {
      scenario = await cell.scenario(page, { net, profile });
      await settle(net, { maxMs: 15_000 });
    }

    // Idle cost (the kitchen is left open all shift): long tasks and CPU over a window with no input.
    let idle;
    if (cell.idleMs) {
      const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
      const startAt = await page.evaluate(() => performance.now());
      await sleep(cell.idleMs);
      const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
      const tasks = (await page.evaluate(() => window.__perf.longTasks)).filter((t) => t.s >= startAt);
      idle = {
        windowMs: cell.idleMs,
        longTaskCount: tasks.length,
        longTaskMs: round(tasks.reduce((n, t) => n + t.d, 0)),
        taskMs: round(((after.TaskDuration ?? 0) - (before.TaskDuration ?? 0)) * 1000),
        scriptMs: round(((after.ScriptDuration ?? 0) - (before.ScriptDuration ?? 0)) * 1000),
        layoutMs: round(((after.LayoutDuration ?? 0) - (before.LayoutDuration ?? 0)) * 1000),
        styleMs: round(((after.RecalcStyleDuration ?? 0) - (before.RecalcStyleDuration ?? 0)) * 1000),
      };
    }

    const got = await collect(page, net, cdp);
    if (scenario) {
      const { interactions, note, ...numbers } = scenario;
      got.metrics.scenario = numbers;
      got.info.scenarioInteractions = interactions;
      got.info.scenarioNote = note;
    }
    if (idle) got.metrics.idle = idle;
    return { ok: true, benchMs, wallMs: Date.now() - started, metrics: got.metrics, info: { ...got.info, path: redact(path, cell) } };
  } catch (error) {
    return { ok: false, benchMs: null, wallMs: Date.now() - started, error: String(error.message ?? error).split('\n')[0], metrics: null };
  } finally {
    await context.close();
  }
}

/** Staff sign-in: from pressing the button to the first screen of the back office. The login page load is part of the sample but not of the number. */
async function runSignIn(browser, cell, profile, cache, opts) {
  const base = baseUrl();
  const password = loadEnv().E2E_PASSWORD;
  const context = await browser.newContext({ ...DEVICE, serviceWorkers: 'block' });
  const started = Date.now();
  try {
    await context.addInitScript(initScript({ usable: cell.usable }));
    const page = await context.newPage();
    await page.goto('about:blank');
    const benchMs = await cpuBench(page);
    const cdp = await applyProfile(context, page, profile, { cacheDisabled: true });
    await cdp.send('Performance.enable');
    const net = watchNetwork(cdp, { supabaseHost: hostOf(loadEnv().NEXT_PUBLIC_SUPABASE_URL) });
    await page.goto(`${base}${cell.path}`, { waitUntil: 'commit', timeout: 120_000 });
    await waitUsable(page);
    await settle(net);
    await page.getByLabel(/^email/i).fill(ACCOUNTS.owner.email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    const clickAt = Date.now();
    await page.getByTestId('sign-in-submit').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="admin-shell"]'), null, { timeout: 120_000, polling: 'raf' });
    const shellAt = Date.now();
    await page.waitForFunction(() => document.querySelector('[data-testid="stat-orders-value"]'), null, { timeout: 120_000, polling: 'raf' }).catch(() => {});
    const contentAt = Date.now();
    await settle(net, { maxMs: 20_000 });
    const calls = net.requests.filter((r) => r.startWall >= clickAt - 5 && /\.supabase\.co/.test(r.url) && r.type !== 'Preflight');
    const chain = calls.map((r) => ({ startMs: r.startWall - clickAt, endMs: r.endMono == null ? null : r.startWall - clickAt + (r.endMono - r.startMono) * 1000 }));
    const metrics = {
      signInToShellMs: shellAt - clickAt,
      signInToOverviewMs: contentAt - clickAt,
      supabaseRequests: calls.length,
      supabaseSerialDepth: serialDepth(chain),
      supabaseResponseBytes: calls.reduce((n, r) => n + r.encoded, 0),
      requestsAfterClick: net.requests.filter((r) => r.startWall >= clickAt - 5).length,
    };
    return {
      ok: true,
      benchMs,
      wallMs: Date.now() - started,
      metrics,
      info: { path: cell.path, supabaseCalls: calls.map((r) => `${r.method} ${r.url.replace(/^https:\/\/[^/]+/, '').replace(/\?.*/, '')}`) },
    };
  } catch (error) {
    return { ok: false, benchMs: null, wallMs: Date.now() - started, error: String(error.message ?? error).split('\n')[0], metrics: null };
  } finally {
    await context.close();
  }
}

/** The build the local server runs (NEXT_DIST_DIR/BUILD_ID), so a result says which build it measured. */
function readBuildId() {
  try {
    return fs.readFileSync(path.join(ROOT, process.env.NEXT_DIST_DIR || '.next', 'BUILD_ID'), 'utf8').trim();
  } catch {
    return null;
  }
}

const hostOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return undefined;
  }
};

const sampleOnce = (browser, cell, profile, cache, opts) => (cell.kind === 'signin' ? runSignIn(browser, cell, profile, cache, opts) : runSample(browser, cell, profile, cache, opts));

function logSample(profile, cell, cache, n, s) {
  if (s.discarded) return console.log(`  [${profile.name}] ${cell.id} ${cache} #${n} set aside, taken again: ${s.discarded}`);
  if (!s.ok) return console.log(`  [${profile.name}] ${cell.id} ${cache} #${n} FAILED: ${s.error}`);
  const m = s.metrics;
  const bits = cell.kind === 'signin'
    ? [`signIn->shell ${m.signInToShellMs}ms`, `->overview ${m.signInToOverviewMs}ms`, `sb ${m.supabaseRequests} req depth ${m.supabaseSerialDepth}`]
    : [`usable ${m.usableMs}ms`, `LCP ${m.lcp ?? '-'}ms`, `FCP ${m.fcp ?? '-'}ms`, `TBTp ${m.tbtProxy}ms`, `JS ${Math.round(m.jsTransferBytes / 1024)}KB`, `req ${m.requests}`, `sb ${m.supabase.beforeUsable}/${m.supabase.requests} depth ${m.supabase.serialDepthBeforeUsable}`];
  if (m.scenario) bits.push(`scn ${JSON.stringify(m.scenario).slice(0, 110)}`);
  console.log(`  [${profile.name}] ${cell.id} ${cache} #${n} bench ${s.benchMs}ms  ${bits.join('  ')}  (${Math.round(s.wallMs / 1000)}s)`);
}

async function runCell(browser, cell, profile, cache, { n, maxN, extend, opts }) {
  const samples = [];
  let noisy = 0;
  const wanted = (count) => {
    let failures = 0;
    return (async () => {
      while (samples.filter((s) => s.ok).length < count && failures < 3) {
        const sample = await sampleOnce(browser, cell, profile, cache, opts);
        samples.push(sample);
        if (sample.ok) {
          quiet.best = Math.min(quiet.best, sample.benchMs);
          if (sample.benchMs > quiet.best * NOISE_FACTOR) {
            if (noisy < NOISY_RETRIES) {
              noisy++;
              sample.ok = false;
              sample.discarded = `CPU benchmark ${sample.benchMs} ms vs ${quiet.best} ms at best: the machine was busy`;
              logSample(profile, cell, cache, samples.length, sample);
              await sleep(10_000);
              continue;
            }
            sample.noisy = true;
          }
        }
        logSample(profile, cell, cache, samples.length, sample);
        if (!sample.ok && !sample.discarded) failures++;
        await sleep(800);
      }
    })();
  };
  await wanted(n);
  const primary = cell.kind === 'signin' ? ['signInToShellMs'] : PRIMARY_METRICS;
  const wide = () => {
    const rows = samples.filter((s) => s.ok).map((s) => s.metrics);
    return primary.some((key) => {
      const v = spread(rows.map((r) => r[key]).filter((x) => typeof x === 'number'));
      return v != null && v > SPREAD_LIMIT;
    });
  };
  let extended = false;
  if (extend && samples.some((s) => s.ok) && wide() && n < maxN) {
    console.log(`  [${profile.name}] ${cell.id} ${cache}: spread over ${SPREAD_LIMIT * 100}%, taking samples up to ${maxN}`);
    extended = true;
    await wanted(maxN);
  }
  return { id: cell.id, title: cell.title, route: typeof cell.path === 'string' ? cell.path : redact(samples.find((s) => s.ok)?.info?.path ?? '', cell), cache, extended, samples, ...summarizeCell(samples) };
}

async function main() {
  const args = parseArgs();
  const profiles = (args.profiles ? String(args.profiles).split(',') : PROFILE_NAMES).map((p) => {
    if (!PROFILES[p]) throw new Error(`unknown profile "${p}" (gate, floor, typical)`);
    return PROFILES[p];
  });
  const wantedCells = args.cells ? String(args.cells).split(',') : null;
  const scenarioProfiles = String(args['scenario-profiles'] ?? 'gate').split(',');
  const n = Number(args.n ?? 5);
  const maxN = Number(args['max-n'] ?? 9);
  const extend = !args['no-extend'];
  const cacheArg = args.caches ?? 'default';

  const cells = CELLS.filter((c) => !wantedCells || wantedCells.includes(c.id)).filter((c) => !(c.id.startsWith('scn-') && args['no-scenarios']));
  if (wantedCells) for (const id of wantedCells) if (!CELLS.some((c) => c.id === id)) throw new Error(`unknown cell "${id}". Cells: ${CELLS.map((c) => c.id).join(', ')}`);

  const target = baseUrl();
  console.log(`Target ${target} (${isRemote() ? 'deployed site' : 'local production server'}), profiles ${profiles.map((p) => p.name).join(', ')}, N=${n}${extend ? ` (up to ${maxN} when the spread is wide)` : ''}`);
  const probe = await fetch(target, { redirect: 'manual' }).catch((e) => ({ error: e }));
  if (probe.error) throw new Error(`Cannot reach ${target}: start it with \`NEXT_DIST_DIR=.next-perf next start -p ${new URL(target).port}\` (production build) first.`);

  if (cells.some((c) => c.role === 'owner' || c.role === 'kitchen' || c.kind === 'signin')) await ensurePerfTenant();
  const browser = await launchBrowser();
  const git = gitInfo();
  const machine = {
    os: `${os.type()} ${os.release()}`,
    cpu: os.cpus()[0]?.model,
    cores: os.cpus().length,
    ramGb: Math.round(os.totalmem() / 2 ** 30),
    node: process.version,
    browser: `${browser.browserType().name()} ${browser.version()}`,
    playwright: createRequire(import.meta.url)('playwright-core/package.json').version,
    channel: process.env.PW_CHANNEL ?? 'bundled-or-chrome',
    note: process.env.PERF_NOTE ?? null,
  };
  console.log(`${machine.browser} on ${machine.cpu} (${machine.cores} threads), commit ${git.shortSha}${git.dirty.length ? ` with ${git.dirty.length} changed app file(s): ${git.dirty.slice(0, 5).join(' | ')}` : ''}${git.configChanged.length ? ` (config/package changes: ${git.configChanged.length})` : ''}`);

  const written = [];
  try {
    for (const profile of profiles) {
      const resumeFile = args.resume ? path.resolve(String(args.resume)) : null;
      const file = resumeFile ?? resultPath(profile.name, args.label, git);
      const result = resumeFile ? JSON.parse(fs.readFileSync(resumeFile, 'utf8')) : {
        schema: 1,
        createdAt: new Date().toISOString(),
        git,
        target: { baseUrl: target, remote: isRemote(), distDir: process.env.NEXT_DIST_DIR ?? null, buildId: readBuildId(), buildNote: process.env.PERF_BUILD_NOTE ?? null },
        machine,
        device: DEVICE,
        profile: { name: profile.name, cpuRate: profile.cpuRate, network: profile.network },
        settings: { n, maxN, extend },
        bench: null,
        cells: {},
      };
      // --resume <file>: continue an interrupted run; cells that already have good samples are kept and skipped.
      for (const [key, done] of Object.entries(result.cells)) if (!(done.n > 0)) delete result.cells[key];
      console.log(`\n== profile ${profile.name}: ${profile.cpuRate}x CPU, ${profile.network.label}`);
      for (const cell of cells) {
        if (cell.id.startsWith('scn-') && !scenarioProfiles.includes(profile.name) && !args['scenarios-all']) continue;
        const path = typeof cell.path === 'function' ? '(link read from the database)' : cell.path;
        if (cell.prepareOnce) await cell.prepareOnce();
        const caches = cacheArg === 'default' ? cell.caches : cacheArg === 'both' ? ['cold', 'warm'].filter((c) => cell.caches.includes(c) || cell.role) : [cacheArg];
        for (const cache of caches) {
          if (cache === 'warm' && !cell.role) continue;
          if (result.cells[`${cell.id}|${cache}`]) {
            console.log(`- ${cell.id} ${cache}: kept from the resumed file`);
            continue;
          }
          console.log(`- ${cell.id} (${path}) ${cache}`);
          if (cell.kind !== 'signin') await warmServer(browser, cell, `${target}${typeof cell.path === 'function' ? await cell.path() : cell.path}`).catch((e) => console.log(`  warm-up failed: ${e.message}`));
          const out = await runCell(browser, cell, profile, cache, { n, maxN, extend, opts: {} });
          result.cells[`${cell.id}|${cache}`] = out;
          result.bench = benchOf(Object.values(result.cells).flatMap((c) => c.samples));
          writeJson(file, result);
        }
      }
      written.push(file);
      printResult(result);
      console.log(`\nSaved ${file}`);
    }
  } finally {
    await browser.close();
  }
  return written;
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(`\nperf run failed: ${error.message}`);
    process.exit(1);
  },
);
