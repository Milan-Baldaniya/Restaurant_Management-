// What the harness runs INSIDE the page, before the app's own code: the web-vitals attribution build plus a small collector. The app
// itself is untouched (no marks, no overlay): "page usable" is defined per route with DOM selectors (routes.mjs) and found by the
// collector, so the same measurement works on the baseline and on every later commit.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.mjs';

const VITALS = fs.readFileSync(path.join(ROOT, 'node_modules', 'web-vitals', 'dist', 'web-vitals.attribution.iife.js'), 'utf8');

const COLLECTOR = String.raw`
(() => {
  const cfg = window.__PERF_CFG || {};
  const P = (window.__perf = { vitals: {}, longTasks: [], events: [], usable: null, marks: {}, errors: [] });
  const round = (n) => (typeof n === 'number' ? Math.round(n * 100) / 100 : n);
  const safe = (fn) => { try { return fn(); } catch (e) { P.errors.push(String(e && e.message || e)); } };

  // Long tasks (main-thread tasks over 50 ms) feed the TBT proxy and the idle measurement.
  safe(() => new PerformanceObserver((list) => { for (const e of list.getEntries()) P.longTasks.push({ s: round(e.startTime), d: round(e.duration) }); }).observe({ type: 'longtask', buffered: true }));

  // Event timing: one entry per input event handled slower than 16 ms; interactionId groups the events of one tap or key press.
  safe(() => new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      const t = e.target;
      P.events.push({ n: e.name, s: round(e.startTime), d: round(e.duration), ps: round(e.processingStart), pe: round(e.processingEnd), id: e.interactionId || 0, t: t && t.getAttribute ? (t.getAttribute('data-testid') || t.tagName) : null });
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 }));

  // Core Web Vitals with attribution; the last report of each wins (LCP and CLS change until the page is left or touched).
  const keep = (name) => (m) => {
    const a = m.attribution || {};
    const v = { value: round(m.value), rating: m.rating, navigationType: m.navigationType };
    if (name === 'LCP') {
      v.target = a.target; v.url = a.url; v.ttfb = round(a.timeToFirstByte); v.loadDelay = round(a.resourceLoadDelay); v.loadDuration = round(a.resourceLoadDuration); v.renderDelay = round(a.elementRenderDelay);
      const e = a.lcpEntry; if (e) { v.size = e.size; v.tag = e.element && e.element.tagName; v.startTime = round(e.startTime); }
    } else if (name === 'FCP') { v.ttfb = round(a.timeToFirstByte); v.firstByteToFcp = round(a.firstByteToFCP); v.loadState = a.loadState; }
    else if (name === 'CLS') { v.target = a.largestShiftTarget; v.largestShift = round(a.largestShiftValue); v.loadState = a.loadState; }
    else if (name === 'INP') { v.target = a.interactionTarget; v.type = a.interactionType; v.inputDelay = round(a.inputDelay); v.processing = round(a.processingDuration); v.presentation = round(a.presentationDelay); v.loadState = a.loadState; }
    else if (name === 'TTFB') { v.waiting = round(a.waitingDuration); v.dns = round(a.dnsDuration); v.connection = round(a.connectionDuration); v.request = round(a.requestDuration); v.cache = round(a.cacheDuration); }
    P.vitals[name] = v;
  };
  const opt = { reportAllChanges: true };
  safe(() => webVitals.onLCP(keep('LCP'), opt));
  safe(() => webVitals.onFCP(keep('FCP'), opt));
  safe(() => webVitals.onCLS(keep('CLS'), opt));
  safe(() => webVitals.onINP(keep('INP'), Object.assign({ durationThreshold: 16 }, opt)));
  safe(() => webVitals.onTTFB(keep('TTFB'), opt));

  // "Page usable": every rule in cfg.usable matches (at least "min" elements that are rendered). Checked once per frame after any DOM change.
  const rules = cfg.usable || [];
  const shown = (el) => (el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : el.offsetParent !== null);
  const done = () => rules.length > 0 && rules.every((r) => { let n = 0; for (const el of document.querySelectorAll(r.selector)) if (shown(el) && ++n >= (r.min || 1)) return true; return false; });
  const exists = (selector) => { for (const el of document.querySelectorAll(selector)) if (shown(el)) return true; return false; };
  P.firsts = {};
  const check = () => {
    for (const m of cfg.marks || []) if (P.firsts[m.name] == null && exists(m.selector)) P.firsts[m.name] = { t: round(performance.now()), epoch: performance.timeOrigin + performance.now() };
    if (P.usable || !done()) return;
    P.usable = { t: round(performance.now()), epoch: performance.timeOrigin + performance.now(), url: location.pathname + location.search };
  };
  let scheduled = false;
  const later = () => { if (scheduled || P.usable) return; scheduled = true; requestAnimationFrame(() => { scheduled = false; check(); }); };
  const watch = () => { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, attributes: true }); later(); };
  if (document.documentElement) watch(); else document.addEventListener('readystatechange', () => { if (document.documentElement && !P.__w) { P.__w = 1; watch(); } });
  setInterval(later, 250);

  P.mark = (name) => { P.marks[name] = round(performance.now()); P.marks[name + 'Epoch'] = performance.timeOrigin + performance.now(); };

  // Scripted interactions: the time of the last trusted press, and "until": when a selector appears (or disappears) after it was armed.
  safe(() => {
    addEventListener('pointerdown', (e) => { if (e.isTrusted) P.lastDown = e.timeStamp; }, true);
    addEventListener('keydown', (e) => { if (e.isTrusted) P.lastKey = e.timeStamp; }, true);
  });
  P.until = (selector, gone) => {
    P.untilAt = null;
    const tick = () => { if (!!document.querySelector(selector) !== !!gone) P.untilAt = performance.now(); else requestAnimationFrame(tick); };
    tick();
  };
})();
`;

/** The init script for one sample: config first, then web-vitals, then the collector. */
export function initScript(cfg) {
  return `window.__PERF_CFG = ${JSON.stringify(cfg)};\n${VITALS}\n${COLLECTOR}`;
}
