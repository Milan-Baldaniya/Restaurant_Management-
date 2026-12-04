// The home page "/": Restonu's own site for restaurant owners. Layout at every project viewport, all three languages, the language and
// theme controls, axe, the ways into the product (their links and test ids are the contract the rest of the suite and the QR flow rely
// on), and the parts that must work without a script (the words, the links, the questions, the structured data).
// Set PW_SHOTS=1 to also save screenshots to test-results/app-shots for review.
import { test, expect } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, seriousViolations, settle, setTheme, smallTouchTargets, watchErrors, waitForMode } from './helpers/app';

const shot = (page: import('@playwright/test').Page, name: string, testInfo: import('@playwright/test').TestInfo) =>
  process.env.PW_SHOTS ? page.screenshot({ path: `test-results/app-shots/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve();

const SECTIONS = ['how', 'owners', 'plans', 'live', 'faq'];

test.describe('Home /', () => {
  for (const lang of LANGUAGES) {
    test(`renders cleanly in ${lang}`, async ({ page }, testInfo) => {
      const errors = watchErrors(page);
      await page.goto(`/?lang=${lang}`);
      await settle(page);
      await shot(page, `home-${lang}`, testInfo);

      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByTestId('kitchen-ticket').first()).toBeVisible();
      for (const id of SECTIONS) await expect(page.locator(`#${id}`), `section #${id}`).toBeAttached();
      for (const id of ['free', 'pro']) await expect(page.getByTestId(`plan-${id}`)).toBeVisible();

      await expectNoHorizontalOverflow(page);
      // 43: the phone on the stage is turned eight degrees, which shows a 44px control 43.6px wide; every control is 44px or more in the page.
      expect(await smallTouchTargets(page, 43), 'controls under 44px').toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('has no serious accessibility violations (light and dark)', async ({ page }) => {
    // Reduced motion collapses theme transitions, so axe never samples a colour mid-fade.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const appearance of ['light', 'dark'] as const) {
      await setTheme(page, { appearance });
      await page.goto('/');
      await settle(page);
      await waitForMode(page, appearance);
      expect(await seriousViolations(page), appearance).toEqual([]);
    }
  });

  test('the headings go down one level at a time, so a screen reader lists them without gaps', async ({ page }) => {
    await page.goto('/?lang=en');
    await settle(page);
    // Shown headings only, in page order (axe's `heading-order` is "moderate", so the serious-only check above does not see it).
    const levels = await page.locator('h1, h2, h3, h4, h5, h6, [role="heading"]').evaluateAll((els) =>
      els.filter((el) => el.getClientRects().length > 0).map((el) => (el.matches('[role="heading"]') ? Number(el.getAttribute('aria-level') ?? 2) : Number(el.tagName.slice(1)))),
    );
    expect(levels[0], 'the page opens with its h1').toBe(1);
    levels.forEach((level, i) => {
      if (i > 0) expect(level, `heading ${i + 1} follows level ${levels[i - 1]}`).toBeLessThanOrEqual(levels[i - 1] + 1);
    });
  });

  test('language choice switches the page and is remembered', async ({ page }) => {
    await page.goto('/?lang=en');
    await settle(page);
    const switcher = page.getByTestId('language-switcher').filter({ visible: true });
    await switcher.getByRole('button', { name: 'हिन्दी' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('हर टेबल पर एक QR');

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  });

  test('the Hinglish line is marked as Hindi in Roman letters, and only in the English page', async ({ page }) => {
    await page.goto('/?lang=en');
    await settle(page);
    await expect(page.locator('[lang="hi-Latn"]')).toContainText('Har table pe ek QR');
    await page.goto('/?lang=hi');
    await settle(page);
    await expect(page.locator('[lang="hi-Latn"]')).toHaveCount(0);
  });

  test('theme toggle cycles through the schemes', async ({ page }) => {
    await setTheme(page, { appearance: 'light' });
    await page.goto('/');
    await settle(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('every way into the product leads where it says', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('hub-primary')).toHaveAttribute('href', '/r/demo/menu?table=5');
    await expect(page.getByTestId('hub-primary')).toHaveAccessibleName('Open the demo menu');
    await expect(page.getByTestId('hub-secondary')).toHaveAttribute('href', '/kitchen');
    await expect(page.getByTestId('site-sign-in')).toHaveAttribute('href', '/admin/login');
    await expect(page.getByTestId('entry-guests')).toHaveAttribute('href', '/r/demo/menu?table=5');
    await expect(page.getByTestId('entry-menu-only')).toHaveAttribute('href', '/r/demo-menu?table=5');
    await expect(page.getByTestId('entry-kitchen')).toHaveAttribute('href', '/kitchen');
    await expect(page.getByTestId('entry-back-office')).toHaveAttribute('href', '/admin/login');
  });

  test('the design system is not linked from anywhere on the page', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    await expect(page.locator('a[href^="/design-system"]')).toHaveCount(0);
    await expect(page.getByText('Design system')).toHaveCount(0);
  });

  test('the demo QR code is a real, labelled code that points at the demo restaurant', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    const qr = page.getByTestId('live-qr').locator('[role="img"]');
    await expect(qr).toBeVisible();
    await expect(qr).toHaveAccessibleName(/demo menu at table 5/);
    expect(await qr.locator('svg path').count(), 'the code is drawn').toBeGreaterThan(0);
  });
});

// Search engines, link previews and slow phones read the server's HTML first.
test.describe('Home / without a script', () => {
  test.use({ javaScriptEnabled: false });

  test('the words, the links and the questions are all there and the questions open', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('One QR on every table');
    await expect(page.getByTestId('hub-primary')).toHaveAttribute('href', '/r/demo/menu?table=5');
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeAttached();
    const first = page.getByTestId('faq-1');
    await expect(first).not.toHaveAttribute('open', '');
    await first.getByRole('group').or(first.locator('summary')).first().click();
    await expect(first).toHaveAttribute('open', '');
  });

  test('structured data parses and the questions in it are the questions on the page', async ({ page }) => {
    await page.goto('/');
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const graph = JSON.parse(raw ?? '{}')['@graph'] as { '@type': string; mainEntity?: { name: string }[] }[];
    const types = graph.map((node) => node['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']));
    const faq = graph.find((node) => node['@type'] === 'FAQPage')!;
    for (const q of faq.mainEntity!) await expect(page.getByText(q.name, { exact: true })).toBeVisible();
  });
});
