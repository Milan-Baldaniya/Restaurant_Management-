#!/usr/bin/env node
// The "no page looks different" gate: pixel baseline and pixel compare, for the design freeze of the speed program.
//
//   node scripts/perf/visual.mjs --capture docs/perf/visual            screenshot every page at 3 viewports into that folder (the baseline)
//   node scripts/perf/visual.mjs --compare perf-baseline               capture the CURRENT build and diff it against docs/perf/visual
//   node scripts/perf/visual.mjs --compare docs/perf/visual --out tmp  same, with another baseline folder / output folder
//   options: --pages demo-menu,admin   only these page ids     --viewports mobile,laptop   only these viewports
//            --tolerance 0.0005        share of pixels allowed to differ per image (default 0.05 percent: anti-aliasing noise)
//            --report-only             exit 0 even when pages differ
//
// What makes it repeatable: a real production server (PERF_PORT, default 3190, or PERF_BASE_URL), reducedMotion, animations and transitions switched
// off, the clock frozen at one instant (Date.now() never moves, so demo orders and "5 min ago" labels do not change), fixed locale and time zone, fonts
// loaded and images decoded before the picture is taken, and volatile regions (kitchen timers) masked with a flat colour. The demo pages (mock data)
// are fully deterministic; `raju` is the live read-only restaurant (its menu is not edited during the program).
//
// PHOTOS (owner rule: the photos on the dish cards stay exactly as they are). A picture is taken only after every rendered <img> has loaded (complete and
// naturalWidth > 0), and each guest page also gets photos-<page>.json next to the PNGs: for every <img> its source (host + path, no query), box (x, y, width,
// height, whole pixels), natural size, object-fit, object-position and computed size, at each viewport. `--compare` checks the CURRENT photos against it and
// reports mismatches separately from the pixel diff: same number of photos, same boxes (1 px tolerance), same crop (object-fit, object-position), same
// computed size. A later step may swap the file behind an <img> (a thumbnail): source and natural size are listed as info, never as a mismatch, and pixel
// noise inside a photo's box is expected, but its position, size and crop must not move.
//
// `--compare` writes <out>/current/*.png, <out>/diff/*.png (changed pixels in red over a faded copy) and <out>/report.json + report.md.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { rajuEntryPath } from './setup.mjs';
import { PERF_DIR, ROOT, baseUrl, ensureDir, gitInfo, launchBrowser, parseArgs, writeJson } from './lib/env.mjs';

const FROZEN_TIME = new Date('2026-12-14T10:00:00+05:30');
export const VIEWPORTS = {
  mobile: { width: 375, height: 812, isMobile: true, hasTouch: true },
  tablet: { width: 768, height: 1024 },
  laptop: { width: 1280, height: 800 },
};
const MAX_HEIGHT = 7000;

// The demo back office is a browser-only mock: the `rm-demo` cookie lets the route guard through (src/middleware.ts) and the session sits in localStorage
// (tests/e2e/helpers/staff.ts does the same). Nothing here touches live data.
const demoSession = (role) => ({ userId: `demo-${role}`, email: { owner: 'owner@demo.test', kitchen: 'kitchen@demo.test' }[role], role, restaurantId: 'demo-restaurant', isDemo: true });

const MENU_READY = '[data-testid^="dish-"]';
export const PAGES = [
  { id: 'demo-menu', path: '/r/demo/menu', ready: MENU_READY, scroll: true, guest: true },
  { id: 'demo-menu-v1', path: '/r/demo/menu?menu=v1', ready: '[data-testid^="dish-"]', scroll: true, guest: true },
  { id: 'demo-free-menu', path: '/r/demo-menu/menu', ready: MENU_READY, scroll: true, guest: true },
  { id: 'raju-menu', path: '/r/raju/menu', ready: MENU_READY, scroll: true, live: true, guest: true },
  // The QR entry ends on the same screen as /r/raju/menu, so it is compared with that picture and has none of its own (saves 2 MB of baseline).
  { id: 'raju-entry', path: () => rajuEntryPath(2), ready: MENU_READY, scroll: true, live: true, guest: true, sameAs: 'raju-menu' },
  { id: 'admin-login', path: '/admin/login', ready: '[data-testid="sign-in-submit"]' },
  { id: 'platform-login', path: '/platform/login', ready: '[data-testid="platform-sign-in-submit"]' },
  { id: 'admin-overview', path: '/admin', demo: 'owner', ready: '[data-testid="stat-orders-value"]' },
  { id: 'admin-menu', path: '/admin/menu', demo: 'owner', ready: '[data-testid^="dish-row-"]' },
  { id: 'admin-orders', path: '/admin/orders', demo: 'owner', ready: '[data-testid^="order-row-"], [data-testid^="order-card-"]' },
  { id: 'kitchen', path: '/kitchen', demo: 'kitchen', ready: '[data-testid="kds-ticket"]', mask: ['[data-testid="kds-timer"]', '[data-testid="kds-age"]'] },
];

const NO_MOTION = `*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; caret-color: transparent !important; }`;

async function preparePage(browser, def, viewportName) {
  const context = await browser.newContext({
    viewport: { width: VIEWPORTS[viewportName].width, height: VIEWPORTS[viewportName].height },
    isMobile: VIEWPORTS[viewportName].isMobile,
    hasTouch: VIEWPORTS[viewportName].hasTouch,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: 'light',
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(FROZEN_TIME);
  if (def.demo) {
    const host = new URL(baseUrl()).hostname;
    await context.addCookies([{ name: 'rm-demo', value: '1', domain: host, path: '/' }]);
    await page.addInitScript((s) => window.localStorage.setItem('rm:v1:demo-session', JSON.stringify(s)), demoSession(def.demo));
  }
  return { context, page };
}

async function settleForShot(page, def) {
  await page.addStyleTag({ content: NO_MOTION });
  if (def.scroll) {
    // Lazy images below the fold load only when scrolled to; do that so the full-page picture is complete, then return to the top.
    await page.evaluate(async () => {
      const step = Math.max(200, Math.floor(window.innerHeight * 0.8));
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // Every rendered picture must really have loaded (a broken or still-loading photo would make the baseline lie): complete AND decoded to a size.
  const allLoaded = () =>
    [...document.images]
      .filter((img) => {
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(img).visibility !== 'hidden';
      })
      .every((img) => img.complete && img.naturalWidth > 0);
  const loaded = await page.waitForFunction(allLoaded, null, { timeout: 45_000 }).then(() => true, () => false);
  if (!loaded) {
    const pending = await page.evaluate(() =>
      [...document.images]
        .filter((img) => {
          const r = img.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && !(img.complete && img.naturalWidth > 0);
        })
        .map((img) => img.currentSrc || img.src),
    );
    throw new Error(`${pending.length} picture(s) did not load: ${pending.slice(0, 3).join(' | ')}`);
  }
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await page.waitForTimeout(500);
}

/** Every rendered <img> of the page, in document order: where it is, how it is cropped, and which file is behind it (host + path only). */
async function collectPhotos(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  return page.evaluate(() => {
    const strip = (url) => {
      try {
        const u = new URL(url, location.href);
        return `${u.host}${u.pathname}`;
      } catch {
        return String(url).slice(0, 120);
      }
    };
    const out = [];
    for (const img of document.images) {
      const r = img.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const cs = getComputedStyle(img);
      const src = img.currentSrc || img.src;
      let via = null;
      try {
        const u = new URL(src, location.href);
        if (u.pathname === '/_next/image') via = strip(u.searchParams.get('url') ?? '');
      } catch {
        /* not a URL */
      }
      const owner = img.closest('[data-testid]');
      out.push({
        owner: owner ? owner.getAttribute('data-testid') : null,
        src: strip(src),
        ...(via ? { via } : {}),
        x: Math.round(r.left + window.scrollX),
        y: Math.round(r.top + window.scrollY),
        width: Math.round(r.width),
        height: Math.round(r.height),
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        objectFit: cs.objectFit,
        objectPosition: cs.objectPosition,
        computedWidth: cs.width,
        computedHeight: cs.height,
      });
    }
    return out;
  });
}

const BOX_TOLERANCE = 1;

/** Baseline photos vs current photos of one page at one viewport: mismatches only in count, box, crop and computed size. Source and natural size are info. */
function comparePhotos(before, after) {
  const problems = [];
  if (before.length !== after.length) problems.push(`photo count ${before.length} -> ${after.length}`);
  const common = Math.min(before.length, after.length);
  for (let i = 0; i < common; i++) {
    const a = before[i];
    const b = after[i];
    const label = `#${i} (${a.owner ?? 'img'})`;
    if (a.owner !== b.owner) problems.push(`${label}: owner ${a.owner} -> ${b.owner}`);
    for (const key of ['x', 'y', 'width', 'height']) if (Math.abs(a[key] - b[key]) > BOX_TOLERANCE) problems.push(`${label}: ${key} ${a[key]} -> ${b[key]}`);
    if (a.objectFit !== b.objectFit) problems.push(`${label}: object-fit ${a.objectFit} -> ${b.objectFit}`);
    if (a.objectPosition !== b.objectPosition) problems.push(`${label}: object-position ${a.objectPosition} -> ${b.objectPosition}`);
    for (const key of ['computedWidth', 'computedHeight']) if (Math.abs(parseFloat(a[key]) - parseFloat(b[key])) > BOX_TOLERANCE) problems.push(`${label}: ${key} ${a[key]} -> ${b[key]}`);
  }
  const swapped = [];
  for (let i = 0; i < common; i++) if (before[i].src !== after[i].src || before[i].naturalWidth !== after[i].naturalWidth) swapped.push(i);
  return { problems, filesSwapped: swapped.length };
}

async function shoot(browser, def, viewportName, outDir) {
  const { context, page } = await preparePage(browser, def, viewportName);
  try {
    const target = typeof def.path === 'function' ? await def.path() : def.path;
    await page.goto(`${baseUrl()}${target}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.locator(def.ready).first().waitFor({ state: 'visible', timeout: 60_000 });
    await settleForShot(page, def);
    const photos = def.guest ? await collectPhotos(page) : undefined;
    const full = await page.screenshot({ fullPage: true, type: 'png', animations: 'disabled', caret: 'hide', mask: (def.mask ?? []).map((sel) => page.locator(sel)), maskColor: '#ff00ff' });
    // Re-encode with maximum compression (the baseline lives in the repo) and cap the height so one very long page cannot dominate.
    const png = PNG.sync.read(full);
    let image = png;
    if (png.height > MAX_HEIGHT) {
      image = new PNG({ width: png.width, height: MAX_HEIGHT });
      PNG.bitblt(png, image, 0, 0, png.width, MAX_HEIGHT, 0, 0);
    }
    const file = path.join(outDir, `${def.id}-${viewportName}.png`);
    fs.writeFileSync(file, PNG.sync.write(image, { deflateLevel: 9, filterType: 4 }));
    // The v2 menu shows ONE category at a time: walk the other tabs of the category band too, so every dish photo of the menu is in the manifest (no extra pictures).
    const extraPhotos = {};
    if (def.guest) {
      const tabs = page.locator('[data-testid="category-band"] [data-testid^="category-"]');
      const count = await tabs.count();
      for (let i = 1; i < count; i++) {
        await tabs.nth(i).click();
        await settleForShot(page, def);
        extraPhotos[`${viewportName}/tab-${i}`] = await collectPhotos(page);
      }
    }
    return { id: def.id, viewport: viewportName, file: path.basename(file), width: image.width, height: image.height, bytes: fs.statSync(file).size, photos, extraPhotos };
  } finally {
    await context.close();
  }
}

async function captureAll(outDir, args) {
  ensureDir(outDir);
  const ids = args.pages ? String(args.pages).split(',') : null;
  const vps = args.viewports ? String(args.viewports).split(',') : Object.keys(VIEWPORTS);
  const browser = await launchBrowser();
  const shots = [];
  const failures = [];
  const photosByPage = {};
  try {
    for (const def of PAGES.filter((p) => (!ids || ids.includes(p.id)) && !(args.capture && p.sameAs))) {
      for (const vp of vps) {
        try {
          const { photos, extraPhotos, ...shot } = await shoot(browser, def, vp, outDir);
          shots.push(shot);
          if (photos) (photosByPage[def.id] ??= {})[vp] = photos;
          if (extraPhotos) Object.assign((photosByPage[def.id] ??= {}), extraPhotos);
          console.log(`  ${def.id.padEnd(16)} ${vp.padEnd(7)} ${shot.width}x${shot.height}  ${(shot.bytes / 1024).toFixed(0)} KB${photos ? `  ${photos.length} photos (+${Object.values(extraPhotos ?? {}).reduce((n, list) => n + list.length, 0)} on the other category tabs)` : ''}`);
        } catch (error) {
          failures.push({ id: def.id, viewport: vp, error: String(error.message).split('\n')[0] });
          console.log(`  ${def.id.padEnd(16)} ${vp.padEnd(7)} FAILED: ${String(error.message).split('\n')[0]}`);
        }
      }
    }
    for (const [id, viewports] of Object.entries(photosByPage)) writeJson(path.join(outDir, `photos-${id}.json`), { page: id, createdAt: new Date().toISOString(), note: 'every rendered <img>, in document order; boxes are page coordinates in whole pixels', viewports });
    const version = browser.version();
    const git = gitInfo();
    writeJson(path.join(outDir, 'manifest.json'), { createdAt: new Date().toISOString(), git: { sha: git.sha, shortSha: git.shortSha, dirty: git.dirty }, browser: version, frozenTime: FROZEN_TIME.toISOString(), baseUrl: baseUrl().replace(/localhost:\d+/, 'localhost'), shots, failures });
  } finally {
    await browser.close();
  }
  const total = shots.reduce((n, s) => n + s.bytes, 0);
  console.log(`\n${shots.length} pictures, ${(total / 1024 / 1024).toFixed(2)} MB total in ${path.relative(ROOT, outDir) || outDir}${failures.length ? `; ${failures.length} FAILED` : ''}`);
  return { shots, failures };
}

function compareImages(baselineFile, currentFile, diffFile, tolerance) {
  const a = PNG.sync.read(fs.readFileSync(baselineFile));
  const b = PNG.sync.read(fs.readFileSync(currentFile));
  if (a.width !== b.width || a.height !== b.height) {
    return { ok: false, reason: `size changed ${a.width}x${a.height} -> ${b.width}x${b.height}`, diffPixels: null, percent: null };
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const diffPixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1, includeAA: false, alpha: 0.25, diffColor: [255, 0, 0] });
  const percent = diffPixels / (a.width * a.height);
  if (diffPixels > 0) fs.writeFileSync(diffFile, PNG.sync.write(diff, { deflateLevel: 9 }));
  return { ok: percent <= tolerance, diffPixels, percent, width: a.width, height: a.height };
}

async function compareAll(baselineArg, args) {
  const baseline = ['perf-baseline', 'baseline'].includes(baselineArg) ? path.join(PERF_DIR, 'visual') : path.resolve(baselineArg);
  if (!fs.existsSync(path.join(baseline, 'manifest.json'))) throw new Error(`No visual baseline in ${baseline}: capture one first (--capture docs/perf/visual).`);
  const out = path.resolve(args.out ?? path.join(PERF_DIR, 'visual-diff'));
  const currentDir = path.join(out, 'current');
  const diffDir = path.join(out, 'diff');
  fs.rmSync(out, { recursive: true, force: true });
  ensureDir(diffDir);
  const tolerance = Number(args.tolerance ?? 0.0005);
  console.log(`Capturing the current build into ${path.relative(ROOT, currentDir)} ...`);
  const { shots, failures } = await captureAll(currentDir, args);
  const base = JSON.parse(fs.readFileSync(path.join(baseline, 'manifest.json'), 'utf8'));
  const rows = [];
  for (const shot of shots) {
    const alias = PAGES.find((p) => p.id === shot.id)?.sameAs;
    const baseFile = path.join(baseline, alias ? `${alias}-${shot.viewport}.png` : shot.file);
    if (!fs.existsSync(baseFile)) {
      rows.push({ ...shot, ok: false, reason: 'no baseline picture' });
      continue;
    }
    const result = compareImages(baseFile, path.join(currentDir, shot.file), path.join(diffDir, shot.file), tolerance);
    rows.push({ id: shot.id, viewport: shot.viewport, file: shot.file, ...result });
  }
  for (const f of failures) rows.push({ id: f.id, viewport: f.viewport, ok: false, reason: `capture failed: ${f.error}` });
  const failed = rows.filter((r) => !r.ok);

  // The photos manifest: same number, same boxes (1 px), same crop. Reported apart from the pixel diff.
  const photoRows = [];
  for (const def of PAGES.filter((p) => p.guest)) {
    const baseFile = path.join(baseline, `photos-${def.sameAs ?? def.id}.json`);
    const nowFile = path.join(currentDir, `photos-${def.id}.json`);
    if (!fs.existsSync(nowFile)) continue; // that page was not captured (--pages) or failed (already a failed row)
    if (!fs.existsSync(baseFile)) {
      photoRows.push({ id: def.id, viewport: '*', ok: false, problems: ['no photos manifest in the baseline (capture it again)'], photos: null, filesSwapped: 0 });
      continue;
    }
    const before = JSON.parse(fs.readFileSync(baseFile, 'utf8')).viewports;
    const after = JSON.parse(fs.readFileSync(nowFile, 'utf8')).viewports;
    for (const vp of Object.keys(after)) {
      if (!before[vp]) {
        photoRows.push({ id: def.id, viewport: vp, ok: false, problems: ['viewport missing from the baseline photos manifest'], photos: after[vp].length, filesSwapped: 0 });
        continue;
      }
      const { problems, filesSwapped } = comparePhotos(before[vp], after[vp]);
      photoRows.push({ id: def.id, viewport: vp, ok: problems.length === 0, problems, photos: after[vp].length, filesSwapped });
    }
  }
  const photoFailed = photoRows.filter((r) => !r.ok);
  const report = { createdAt: new Date().toISOString(), baseline: path.relative(ROOT, baseline), baselineCommit: base.git?.shortSha, current: gitInfo().shortSha, tolerance, pictures: rows.length, failed: failed.length, photoPages: photoRows.length, photoFailed: photoFailed.length, rows, photoRows };
  writeJson(path.join(out, 'report.json'), report);
  const md = [
    `# Visual compare: ${report.baselineCommit ?? '?'} (baseline) vs ${report.current}`,
    '',
    `${rows.length} pictures, ${failed.length} differ beyond the ${(tolerance * 100).toFixed(3)} percent tolerance.`,
    '',
    '| page | viewport | result | differing pixels | share |',
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.id} | ${r.viewport} | ${r.ok ? 'same' : 'DIFFERENT'}${r.reason ? ` (${r.reason})` : ''} | ${r.diffPixels ?? '-'} | ${r.percent == null ? '-' : `${(r.percent * 100).toFixed(4)}%`} |`),
    '',
    '## Photos (count, boxes within 1 px, object-fit and object-position, computed size)',
    '',
    `${photoRows.length} page/viewport sets checked, ${photoFailed.length} with a mismatch. A file swapped behind an <img> is only counted, never a mismatch.`,
    '',
    '| page | viewport | photos | result | files swapped | mismatches |',
    '|---|---|---|---|---|---|',
    ...photoRows.map((r) => `| ${r.id} | ${r.viewport} | ${r.photos ?? '-'} | ${r.ok ? 'same' : 'MISMATCH'} | ${r.filesSwapped} | ${r.problems.slice(0, 6).join('; ')}${r.problems.length > 6 ? ` (+${r.problems.length - 6} more)` : ''} |`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(out, 'report.md'), md);
  console.log(`\n${md}\nReport: ${path.relative(ROOT, path.join(out, 'report.md'))}; diff pictures in ${path.relative(ROOT, diffDir)}`);
  return failed.length + photoFailed.length;
}

const args = parseArgs();
try {
  if (args.capture) {
    const { failures } = await captureAll(path.resolve(String(args.capture)), args);
    process.exit(failures.length ? 1 : 0);
  } else if (args.compare) {
    const failed = await compareAll(String(args.compare), args);
    process.exit(failed && !args['report-only'] ? 1 : 0);
  } else {
    console.log('usage: visual.mjs --capture <dir>  |  --compare <baseline-dir|perf-baseline> [--out dir] [--pages a,b] [--viewports mobile,tablet,laptop] [--tolerance 0.0005] [--report-only]');
  }
} catch (error) {
  console.error(`visual failed: ${error.message}`);
  process.exit(1);
}
