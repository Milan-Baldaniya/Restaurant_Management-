#!/usr/bin/env node
// Runs Lighthouse N times against Chrome on a real Android phone (USB debugging, see docs/perf/REAL-DEVICE.md), each time starting COLD:
// before every run it clears everything the site has stored in that Chrome (HTTP cache, cookies, local storage, service workers...) through the same
// debugging port, then lets Lighthouse measure with no imitation at all (--screenEmulation.disabled --throttling-method=provided).
//
//   adb forward tcp:9222 localabstract:chrome_devtools_remote
//   node scripts/perf/real-device.mjs "<url>" --name guest --out docs/perf/results/real-device-a15-2026-12-15
//   options: --runs 5   --port 9222   --rest 30 (seconds between runs, so the phone cools)   --keep-storage (do not clear cookies: for signed-in pages)
//
// The port can also be a desktop Chrome started with --remote-debugging-port, which is how this script was tested (no phone was available then).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, ensureDir, parseArgs, writeJson } from './lib/env.mjs';

const args = parseArgs();
const url = args._[0];
if (!url || !args.out) {
  console.error('usage: real-device.mjs "<url>" --out <folder> [--name guest] [--runs 5] [--port 9222] [--rest 30] [--keep-storage]');
  process.exit(2);
}
const port = Number(args.port ?? 9222);
const runs = Number(args.runs ?? 5);
const rest = Number(args.rest ?? 30);
const name = String(args.name ?? 'page');
const out = path.resolve(String(args.out));
ensureDir(out);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lighthouse = path.join(ROOT, 'node_modules', 'lighthouse', 'cli', 'index.js');

const { chromium } = await import('playwright-core');
const adb = (...a) => {
  const r = spawnSync('adb', a, { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};

async function clearSiteData() {
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  try {
    const context = browser.contexts()[0];
    const page = context.pages()[0] ?? (await context.newPage());
    const cdp = await context.newCDPSession(page);
    await cdp.send('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: args['keep-storage'] ? 'local_storage,indexeddb,cache_storage,service_workers' : 'all' });
    await cdp.send('Network.clearBrowserCache');
    return browser.version();
  } finally {
    await browser.close();
  }
}

const summary = [];
let chrome = null;
for (let run = 1; run <= runs; run++) {
  chrome = await clearSiteData();
  const file = path.join(out, `${name}-run${run}.json`);
  const result = spawnSync(process.execPath, [lighthouse, url, `--port=${port}`, '--screenEmulation.disabled', '--throttling-method=provided', '--only-categories=performance', '--output=json', `--output-path=${file}`, '--quiet'], { stdio: 'inherit' });
  if (result.status !== 0 || !fs.existsSync(file)) {
    console.error(`Run ${run} failed (Lighthouse exit ${result.status}). Is the phone connected and Chrome open? adb forward tcp:${port} localabstract:chrome_devtools_remote`);
    process.exit(1);
  }
  const audits = JSON.parse(fs.readFileSync(file, 'utf8')).audits;
  const row = { run, lcpMs: Math.round(audits['largest-contentful-paint'].numericValue), fcpMs: Math.round(audits['first-contentful-paint'].numericValue), tbtMs: Math.round(audits['total-blocking-time'].numericValue), cls: Number(audits['cumulative-layout-shift'].numericValue.toFixed(3)), ttfbMs: Math.round(audits['server-response-time'].numericValue) };
  summary.push(row);
  console.log(`run ${run}/${runs}: LCP ${row.lcpMs} ms, FCP ${row.fcpMs} ms, TBT ${row.tbtMs} ms, CLS ${row.cls}, server response ${row.ttfbMs} ms`);
  if (run < runs) await sleep(rest * 1000);
}
writeJson(path.join(out, `${name}-summary.json`), { url: url.replace(/([?&]t=)[^&]+/, '$1<token>'), takenAt: new Date().toISOString(), chrome, phone: { model: adb('shell', 'getprop', 'ro.product.model'), android: adb('shell', 'getprop', 'ro.build.version.release') }, runs: summary });
console.log(`Saved ${runs} runs and ${name}-summary.json in ${out}`);
