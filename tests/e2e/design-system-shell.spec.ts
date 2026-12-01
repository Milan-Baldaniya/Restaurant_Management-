import { test, expect, type Page } from '@playwright/test';
import { DS_CARDS, DS_COUNTS, DS_TEMPLATES } from '../../src/design-system/docs/ds-inventory.generated';
import { NAV_ITEMS, NAV_SECTIONS } from '../../src/design-system/docs/nav';
import { generateTheme, SEED_PRESETS } from '../../src/design-system/theme';
import { contrastRatio } from '../../src/lib/contrast';

const url = (item: string, extra = '') => `/design-system?item=${encodeURIComponent(item)}${extra}`;

async function ready(page: Page, mode = 'light', seed = '#6750A4') {
  await page.waitForFunction(([m, s]) => document.documentElement.getAttribute('data-ds-ready') === `${m}:${s}`, [mode, seed], { timeout: 30000 });
}

/** Collects everything that would surface as a runtime error for a page. */
function watch(page: Page, ignore?: RegExp) {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/Failed to load resource/.test(m.text()) && !(ignore && ignore.test(m.text()))) problems.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url().slice(0, 160)}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url().slice(0, 160)}`); });
  return problems;
}

test.describe('Inventory — the sidebar is the source manifest', () => {
  test('counts match the manifest the nav was generated from', () => {
    expect(DS_COUNTS.cards).toBe(79);
    expect(DS_COUNTS.templates).toBe(8);
    expect(DS_CARDS).toHaveLength(79);
    expect(DS_TEMPLATES).toHaveLength(8);
  });

  test('every source card and template has exactly one sidebar item', () => {
    const ids = NAV_ITEMS.map((i) => i.id);
    expect(new Set(ids).size, 'nav ids are unique').toBe(ids.length);
    for (const c of DS_CARDS) {
      const expected = c.group === 'Enterprise Console' ? 'kit/app' : `card/${c.id}`;
      expect(ids.filter((i) => i === expected), `card ${c.id}`).toHaveLength(1);
    }
    for (const t of DS_TEMPLATES) expect(ids, `template ${t.slug}`).toContain(`template/${t.slug}`);
    const cardItems = NAV_ITEMS.filter((i) => i.kind === 'card').length;
    expect(cardItems).toBe(DS_CARDS.length - 1); // the Enterprise Console card is the kit's 'Full application' item
  });

  // The canonical 8-tier Enterprise M3 hierarchy
  const CANONICAL_8_TIER_SECTIONS = [
    'Readme',
    '1. Foundations',
    '2. Actions',
    '3. Inputs & Forms',
    '4. Navigation',
    '5. Containment & Surfaces',
    '6. Feedback & Status',
    '7. Data Display',
    '8. Templates',
  ];

  test('sidebar matches the canonical 8-tier M3 hierarchy: sections, order and all items', () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual(CANONICAL_8_TIER_SECTIONS);
    expect(NAV_SECTIONS.flatMap((s) => s.items).filter((i) => !i.extra && i.id !== 'readme').length).toBe(87);
    expect(NAV_SECTIONS.flatMap((s) => s.items).length).toBe(93);
    for (const label of CANONICAL_8_TIER_SECTIONS) {
      const section = NAV_SECTIONS.find((s) => s.label === label)!;
      expect(section, `section ${label} exists`).toBeDefined();
      expect(section.items.length).toBeGreaterThan(0);
    }
  });
});

// Warnings the SOURCE page emits too (preserved defects, listed in PORT-LEDGER.md), so a port that stays quiet would be less faithful.
const KNOWN_SOURCE_WARNINGS: Record<string, RegExp> = {
  // The source demo asks for a glyph "Label" that is not in its own 412-glyph map; the source logs the same warning and draws nothing.
  'card/library/src/navigation/navdrawer': /M3Icon: no glyph named "Label"/,
};

test.describe('Every sidebar item renders without runtime errors', () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'full sweep runs once, at 1440x900'); });
  for (const item of NAV_ITEMS) {
    test(`renders: ${item.id}`, async ({ page }) => {
      const problems = watch(page, KNOWN_SOURCE_WARNINGS[item.id]);
      await page.goto(url(item.id), { waitUntil: 'load' });
      await ready(page);
      const canvas = page.locator('#ds-canvas');
      await expect(canvas).toBeVisible();
      if (item.kind === 'readme') await expect(page.getByTestId('readme')).toBeVisible();
      if (item.kind === 'template') await expect(page.getByTestId('ds-template')).toBeVisible();
      if (item.kind === 'kit') await expect(page.getByTestId('ds-kit')).toBeVisible();
      if (item.kind === 'card' && item.card) {
        // The card's OWN port renders (a static card body or its live card module), not the generic specimen fallback.
        await expect(page.locator(`[data-card="${item.card.id}"]`), `card body for ${item.card.id}`).toBeVisible();
        if (item.card.kind === 'live') await expect(page.locator('[data-card-ready]'), 'live card signalled ready').toHaveCount(1);
      }
      const box = await canvas.boundingBox();
      expect(box && box.width > 200 && box.height > 100, 'canvas has real size').toBeTruthy();
      expect((await canvas.innerText()).trim().length, 'canvas has text content').toBeGreaterThan(10);
      expect(problems, `runtime problems on ${item.id}`).toEqual([]);
    });
  }
});

test.describe('Readme', () => {
  test('renders the source readme with its tables, headings and autolinks', async ({ page }) => {
    await page.goto(url('readme'), { waitUntil: 'load' });
    await ready(page);
    const r = page.getByTestId('readme');
    await expect(r.locator('h1')).toHaveCount(1);
    await expect(r.locator('h2')).toHaveCount(14);
    await expect(r.locator('h3')).toHaveCount(26);
    await expect(r.locator('table')).toHaveCount(6);
    await expect(r.locator('a[href^="https://"]')).toHaveCount(2);
    // Line 60 puts a raw <br> in a table cell: it must be a real element. The only literal "<br>" left is line 179's prose.
    await expect(r.locator('td br')).toHaveCount(1);
    expect((await r.innerText()).split('<br>').length - 1, 'only the documented prose mention of <br> remains').toBe(1);
  });
});

test.describe('Header controls', () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'interaction checks run at 1440x900'); });

  // M3Button animates its background; poll until two reads agree so a mid-transition colour is never recorded.
  const bg = async (page: Page, name: string) => {
    const read = () => page.getByRole('button', { name }).evaluate((el) => getComputedStyle(el).backgroundColor);
    let prev = await read();
    for (let i = 0; i < 20; i++) { await page.waitForTimeout(150); const cur = await read(); if (cur === prev) return cur; prev = cur; }
    return prev;
  };
  const token = (page: Page, v: string) => page.evaluate((x) => getComputedStyle(document.documentElement).getPropertyValue(x).trim(), v);

  test('four modes switch BOTH colour systems (token CSS and the M3* components)', async ({ page }) => {
    await page.goto(url('template/error-page'), { waitUntil: 'load' });
    await ready(page);
    const seen: Record<string, { surface: string; primaryTok: string; primaryBtn: string }> = {};
    const modes: [string, string, boolean, boolean][] = [['light', 'light', false, false], ['dark', 'dark', true, false], ['lightHc', 'light-high-contrast', false, true], ['darkHc', 'dark-high-contrast', true, true]];
    for (const [mode, attr, dark, hc] of modes) {
      await page.getByRole('radio', { name: dark ? 'Dark' : 'Light', exact: true }).click();
      const sw = page.getByRole('switch', { name: 'High contrast' });
      if ((await sw.getAttribute('aria-checked')) !== String(hc)) await sw.click();
      await ready(page, mode);
      await expect(page.locator('html')).toHaveAttribute('data-theme', attr);
      await expect(page.locator('html')).toHaveAttribute('data-mui-color-scheme', dark ? 'dark' : 'light');
      seen[mode] = { surface: await token(page, '--md-sys-color-surface'), primaryTok: await token(page, '--md-sys-color-primary'), primaryBtn: await bg(page, 'Go to home') };
    }
    expect(new Set(Object.values(seen).map((s) => s.primaryTok)).size, 'token primary differs in all 4 modes').toBe(4);
    expect(seen.light.surface, 'token surface follows dark').not.toBe(seen.dark.surface);
    expect(seen.light.primaryBtn, 'M3Button background follows dark').not.toBe(seen.dark.primaryBtn);
    expect(seen.light.primaryBtn, 'M3Button background follows high contrast').not.toBe(seen.lightHc.primaryBtn);
    expect(seen.dark.primaryBtn).not.toBe(seen.darkHc.primaryBtn);
  });

  test('brand seed recolours tokens and M3* components, and the default seed restores them', async ({ page }) => {
    await page.goto(url('template/error-page'), { waitUntil: 'load' });
    await ready(page);
    const before = { tok: await token(page, '--md-sys-color-primary'), btn: await bg(page, 'Go to home') };
    await page.getByRole('radio', { name: /Deep crimson/ }).click();
    await ready(page, 'light', '#C62828');
    const after = { tok: await token(page, '--md-sys-color-primary'), btn: await bg(page, 'Go to home') };
    expect(after.tok).not.toBe(before.tok);
    expect(after.btn).not.toBe(before.btn);
    await page.getByRole('radio', { name: /M3 purple/ }).click();
    await ready(page);
    expect({ tok: await token(page, '--md-sys-color-primary'), btn: await bg(page, 'Go to home') }).toEqual(before);
  });

  test('viewport simulator loads the same item in an iframe at the chosen width', async ({ page }) => {
    await page.goto(url('template/error-page'), { waitUntil: 'load' });
    await ready(page);
    await page.getByRole('radio', { name: '375', exact: true }).click();
    const frame = page.getByTestId('ds-viewport-frame');
    await expect(frame).toBeVisible();
    // clientWidth excludes the frame border: it is the width media queries inside the page see.
    expect(await frame.evaluate((f: HTMLIFrameElement) => f.clientWidth)).toBe(375);
    const inner = page.frameLocator('[data-testid="ds-viewport-frame"]');
    await expect(inner.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    expect(await frame.evaluate((f: HTMLIFrameElement) => f.contentWindow!.innerWidth)).toBe(375);
  });

  test('sidebar search filters and expands matches; selecting an item updates the URL', async ({ page }) => {
    await page.goto('/design-system', { waitUntil: 'load' });
    await ready(page);
    await page.getByRole('searchbox', { name: 'Search the design system' }).fill('wizard');
    const link = page.getByRole('link', { name: 'Wizard' });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/item=template%2Fwizard/);
    await expect(link).toHaveAttribute('aria-current', 'page');
  });
});

test.describe('Library regressions', () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'pointer check runs at 1440x900'); });

  // M3Icon used to hand React a fresh { __html } object on every render, so hovering or pressing an icon button replaced
  // the glyph's <path> between pointerdown and pointerup and Chrome dropped the click (0 of 5 registered).
  test('a real mouse press on the glyph of an M3IconButton / M3Fab produces a click', async ({ page }) => {
    await page.goto(url('template/record-detail'), { waitUntil: 'load' });
    await ready(page);
    const targets: [string, string][] = [
      ['M3IconButton "Menu"', 'button[data-m3-iconbutton][aria-label="Menu"]'],
      ['M3Fab "Edit"', 'button[data-m3-fab][aria-label="Edit"]'],
      ['M3IconButton "More actions"', 'button[data-m3-iconbutton][aria-label="More actions"]'],
    ];
    for (const [label, selector] of targets) {
      const btn = page.locator(selector);
      await btn.evaluate((el) => { (el as HTMLElement & { __clicks?: number }).__clicks = 0; el.addEventListener('click', () => { (el as HTMLElement & { __clicks: number }).__clicks++; }); });
      const box = (await btn.boundingBox())!;
      for (let i = 0; i < 5; i++) { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(100); }
      expect(await btn.evaluate((el) => (el as HTMLElement & { __clicks: number }).__clicks), `clicks received by ${label}`).toBe(5);
    }
  });
});

test.describe('Brand seeds meet WCAG AA in every mode', () => {
  for (const seed of SEED_PRESETS) {
    test(`seed ${seed.hex} (${seed.name})`, () => {
      const r = generateTheme({ brandPrimaryHex: seed.hex });
      for (const [mode, set] of Object.entries({ light: r.light, dark: r.dark, lightHc: r.lightHighContrast, darkHc: r.darkHighContrast })) {
        for (const role of ['primary', 'secondary', 'tertiary', 'error']) {
          const ratio = contrastRatio(set.hex[role], set.hex[`on-${role}`]);
          expect(ratio, `${seed.hex} ${mode}: on-${role} on ${role}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});
