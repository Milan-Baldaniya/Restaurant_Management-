import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const LANGUAGES = ['en', 'hi', 'gu'] as const;
export type Lang = (typeof LANGUAGES)[number];

/** Console errors and uncaught exceptions raised while the callback's page activity runs. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    // "Failed to load resource" carries no URL; the response listener below reports it with one.
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(`console: ${m.text()}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
  });
  return errors;
}

/** Waits for fonts and two painted frames so measurements and screenshots are stable. */
export async function settle(page: Page) {
  await page.evaluate(
    () =>
      document.fonts.ready.then(
        () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      ),
  );
}

export async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, 'document scrollWidth must not exceed the viewport').toBeLessThanOrEqual(innerWidth);
}

const INTERACTIVE = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="switch"], [role="menuitem"]';

/** Visible interactive controls smaller than `min` px in either direction. Empty means the 44px floor holds. */
export async function smallTouchTargets(page: Page, min = 44) {
  return page.evaluate(
    ({ selector, floor }) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector))
        .filter((el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && !el.closest('[aria-hidden="true"]');
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { tag: el.tagName.toLowerCase(), label: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((c) => c.w < floor || c.h < floor),
    { selector: INTERACTIVE, floor: min },
  );
}

/** axe-core at WCAG 2.2 AA; returns only critical and serious violations. */
export async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      help: v.help,
      // For colour-contrast: the measured foreground, background and ratio of each node.
      details: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 100), data: n.any[0]?.data })),
    }));
}

/** Seeds the persisted theme before the app boots. */
export async function setTheme(page: Page, prefs: { appearance?: 'system' | 'light' | 'dark'; highContrast?: boolean }) {
  await page.addInitScript((p) => window.localStorage.setItem('rm:v1:theme', JSON.stringify(p)), prefs);
}

/**
 * Waits until the theme provider has applied the given mode and painted. The provider sets `data-ds-ready` ("dark:#seed")
 * after fonts and two frames, so measuring colours (axe contrast) before this can sample a half-switched page.
 */
export async function waitForMode(page: Page, mode: 'light' | 'dark') {
  await page.waitForFunction((m) => document.documentElement.getAttribute('data-ds-ready')?.startsWith(`${m}:`) === true, mode);
}
