// Live capture: record what a visitor SEES on a real page while it is scrolled (or while a scripted interaction runs), frame by frame,
// with CDP screencast (website v2, docs/website/PLAN.md section 4). Output goes to git-ignored docs/website/references/_frames/<id>/
// in the same layout as `framelab.mjs prepare`, so `framelab.mjs window|zoom <id> ...` works on it afterwards.
//
//   node scripts/framelab/livecapture.mjs <id> <url> [--mobile] [--seconds 24] [--speed 650] [--max-y 14000] [--wait 4000] [--interact <module.mjs>]
//
//   --mobile        390x844, touch, dpr 2 (default 1440x900, dpr 1)
//   --seconds       maximum recording length (default 24)
//   --speed         scroll speed in px/s (default 650: a slow reader); 0 = do not scroll (use with --interact)
//   --max-y         stop scrolling after this many px (default 14000)
//   --mode          wheel (default) or scrollto (sets window.scrollTo each step; for scrubbed/Lenis pages)
//   --wait          ms to wait after load before recording (default 4000)
//   --interact      path to a module exporting `async function run(page, { sleep })` that moves the mouse / clicks while recording
//
// Also writes site.json: libraries detected on window, script/font/video/canvas counts, transfer size by type, document.getAnimations().
// One Chrome at a time on purpose: this machine has little free RAM. Needs system Chrome (channel 'chrome') and `sharp`.
import { chromium } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ROOT = 'docs/website/references/_frames';
const args = process.argv.slice(2);
const [id, url] = args;
if (!id || !url) {
  console.error('usage: livecapture.mjs <id> <url> [--mobile] [--seconds N] [--speed pxPerSec] [--max-y px] [--wait ms] [--interact module.mjs]');
  process.exit(1);
}
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? def : args[i + 1];
};
const mobile = args.includes('--mobile');
const seconds = Number(opt('seconds', 24));
const speed = Number(opt('speed', 650));
const maxY = Number(opt('max-y', 14000));
const waitMs = Number(opt('wait', 4000));
const interact = opt('interact', null);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = join(ROOT, id);
rmSync(join(dir, 'f'), { recursive: true, force: true });
mkdirSync(join(dir, 'f'), { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext(
  mobile
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-IN', userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' }
    : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-IN' },
);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);

const transfer = {};
const reqType = new Map();
await cdp.send('Network.enable');
cdp.on('Network.responseReceived', (e) => reqType.set(e.requestId, e.type));
cdp.on('Network.loadingFinished', (e) => {
  const t = reqType.get(e.requestId) ?? 'Other';
  transfer[t] = (transfer[t] ?? 0) + e.encodedDataLength;
});

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
} catch (e) {
  console.error('goto failed:', String(e.message).split('\n')[0]);
}
await sleep(waitMs);

// What the page is made of (before any scrolling changes things).
const site = await page.evaluate(() => {
  const w = window;
  const libs = {
    gsap: !!w.gsap, ScrollTrigger: !!w.ScrollTrigger, Lenis: !!(w.Lenis || w.lenis), THREE: !!w.THREE, lottie: !!(w.lottie || w.bodymovin),
    Rive: !!w.rive, Swiper: !!w.Swiper, jQuery: !!w.jQuery, LocomotiveScroll: !!w.LocomotiveScroll, PIXI: !!w.PIXI, Barba: !!w.barba, Webflow: !!w.Webflow, framer: !!w.__framer_importFromPackage,
  };
  const scripts = [...document.scripts].map((s) => s.src).filter(Boolean).map((u) => u.replace(/^https?:\/\//, '').slice(0, 110));
  const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight}`).slice(0, 12);
  const body = getComputedStyle(document.body);
  return {
    title: document.title, libs, scriptCount: scripts.length, scripts: scripts.slice(0, 14), fonts,
    videos: [...document.querySelectorAll('video')].map((v) => ({ src: (v.currentSrc || v.src || '').slice(0, 100), w: v.videoWidth, h: v.videoHeight, d: Math.round(v.duration || 0), loop: v.loop, muted: v.muted })).slice(0, 8),
    canvases: [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`).slice(0, 8), imgs: document.images.length,
    animations: document.getAnimations().map((a) => ({ name: a.animationName || a.transitionProperty || a.constructor.name, dur: Math.round(a.effect?.getTiming?.().duration ?? 0), ease: a.effect?.getTiming?.().easing })).slice(0, 12),
    docHeight: document.documentElement.scrollHeight, bodyFont: body.fontFamily.slice(0, 80), bodyBg: body.backgroundColor,
    cssScrollDriven: [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => /animation-timeline/.test(r.cssText)); } catch { return false; } }),
  };
});

// Record with CDP screencast; write each frame to disk as it arrives (keep only metadata in memory).
const frames = [];
let t0 = null;
let writing = Promise.resolve();
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 72, everyNthFrame: 1 });
cdp.on('Page.screencastFrame', (e) => {
  const ts = e.metadata.timestamp * 1000;
  if (t0 === null) t0 = ts;
  const n = frames.length + 1;
  const file = `${String(n).padStart(4, '0')}.jpg`;
  frames.push({ n, file, ms: Math.round(ts - t0), scrollY: e.metadata.scrollOffsetY ?? null });
  const buf = Buffer.from(e.data, 'base64');
  writing = writing.then(() => sharp(buf).resize({ width: 480 }).jpeg({ quality: 82 }).toFile(join(dir, 'f', file)));
  cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {});
});

const started = Date.now();
if (interact) {
  const mod = await import(pathToFileURL(resolve(interact)).href);
  await mod.run(page, { sleep });
} else if (speed > 0) {
  // Scrolling like a person: small steps every ~16 ms. `--mode wheel` sends wheel events (pages with smooth-scroll libraries such as Lenis
  // may swallow tiny deltas); `--mode scrollto` sets window.scrollTo each step (works for scrubbed pages; use a higher --speed).
  let y = 0;
  const step = (speed * 16) / 1000;
  const mode = opt('mode', 'wheel');
  if (mode === 'wheel') await page.mouse.move(mobile ? 195 : 720, mobile ? 420 : 450);
  while (Date.now() - started < seconds * 1000 && y < maxY) {
    y += step;
    if (mode === 'scrollto') await page.evaluate((yy) => window.scrollTo(0, yy), Math.round(y));
    else await page.mouse.wheel(0, step);
    await sleep(16);
  }
  await sleep(600);
}
await cdp.send('Page.stopScreencast');
await writing;
await sleep(200);

// Motion energy + sheets (same outputs as `framelab.mjs prepare`).
const files = frames.map((f) => f.file);
const grey = [];
for (const f of files) grey.push(await sharp(join(dir, 'f', f)).resize({ width: 96 }).greyscale().raw().toBuffer());
const rows = frames.map((f, i) => {
  let diff = 0;
  if (i) for (let p = 0; p < grey[i].length; p++) diff += Math.abs(grey[i][p] - grey[i - 1][p]);
  return { ...f, diff: i ? +(diff / grey[i].length).toFixed(2) : 0 };
});
const durMs = rows.length ? rows[rows.length - 1].ms : 0;
const fps = rows.length > 1 ? +((rows.length - 1) / (durMs / 1000)).toFixed(1) : 0;
writeFileSync(join(dir, 'energy.csv'), 'frame,ms,diff,scrollY\n' + rows.map((r) => `${r.n},${r.ms},${r.diff},${r.scrollY ?? ''}`).join('\n'));
writeFileSync(join(dir, 'meta.json'), JSON.stringify({ id, source: url, kind: 'livecapture', mobile, width: mobile ? 390 : 1440, height: mobile ? 844 : 900, fps, durationSec: +(durMs / 1000).toFixed(2), extractedFrames: rows.length, scrollSpeedPxPerSec: speed, note: 'screencast frames have irregular timing: ms and fps are measured from CDP timestamps; ffmpeg-based zoom is not available for this id' }, null, 2));
writeFileSync(join(dir, 'site.json'), JSON.stringify({ ...site, transferBytesByType: transfer, transferTotalKB: Math.round(Object.values(transfer).reduce((a, b) => a + b, 0) / 1024) }, null, 2));

// Overview sheets: about 36 evenly spaced frames, 4 x 3 per sheet, labelled with frame #, ms, scrollY, diff.
const first = await sharp(join(dir, 'f', files[0])).metadata();
const step = Math.max(1, Math.ceil(rows.length / 36));
const picks = rows.filter((_, i) => i % step === 0);
const tileW = first.height > first.width ? 300 : 440;
const tileH = Math.round((tileW * first.height) / first.width);
const cols = 4, nrows = 3, gap = 6;
const esc = (s) => s.replace(/[<>&]/g, '');
for (let s = 0; s * cols * nrows < picks.length; s++) {
  const chunk = picks.slice(s * cols * nrows, (s + 1) * cols * nrows);
  const layers = [];
  for (const [i, fr] of chunk.entries()) {
    const x = gap + (i % cols) * (tileW + gap);
    const y = gap + Math.floor(i / cols) * (tileH + 22 + gap);
    layers.push({ input: await sharp(join(dir, 'f', fr.file)).resize({ width: tileW }).jpeg({ quality: 86 }).toBuffer(), left: x, top: y });
    layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${tileW}" height="22"><rect width="100%" height="100%" fill="#000"/><text x="6" y="16" font-family="Arial" font-size="13" fill="#fff">${esc(`#${fr.n}  ${fr.ms} ms  y=${fr.scrollY === null ? '?' : Math.round(fr.scrollY)}  d=${fr.diff}`)}</text></svg>`), left: x, top: y + tileH });
  }
  await sharp({ create: { width: cols * tileW + (cols + 1) * gap, height: nrows * (tileH + 22) + (nrows + 1) * gap, channels: 3, background: '#161616' } }).composite(layers).jpeg({ quality: 88 }).toFile(join(dir, `overview-${String(s + 1).padStart(2, '0')}.jpg`));
}
await browser.close();
console.log(JSON.stringify({ id, dir, frames: rows.length, fps, durationSec: +(durMs / 1000).toFixed(1), libs: Object.entries(site.libs).filter(([, v]) => v).map(([k]) => k), videos: site.videos.length, canvases: site.canvases.length, transferKB: Math.round(Object.values(transfer).reduce((a, b) => a + b, 0) / 1024), overviewEveryNth: step }, null, 1));
