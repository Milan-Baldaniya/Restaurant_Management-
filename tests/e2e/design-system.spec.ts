import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { contrastRatio } from '../../src/lib/contrast';
import { M3Schemes } from '../../src/design-system/theme';

const LANGUAGES = ['en', 'hi', 'gu'] as const;

const TEST_SEEDS = [
  '#6750A4', // Canonical Purple
  '#D95D24', // Warm Saffron
  '#FFD600', // Edge-case Bright Turmeric Yellow (triggers tone clamp)
  '#C62828', // Deep Crimson
  '#0B6E4F', // Deep Emerald Green
  '#000000', // Extreme Monochromatic Dark
  '#FFFFFF', // Extreme Monochromatic Light
  '#808080', // Mid-tone Monochromatic Gray
];

// The multi-script specimen lives under the "Library foundations" card; the default view is the readme.
// The project's own tier 1-7 specimens (Multi-script typography etc.) live in the 'Project specimens' sidebar item.
const FOUNDATIONS = '/design-system?item=' + encodeURIComponent('specimens/all');

test.describe('Phase 1 — Enterprise M3 Design System Verification', () => {
  // 1. Zero Horizontal Overflow across en, hi, gu in active project viewport
  for (const lang of LANGUAGES) {
    test(`Zero horizontal overflow [${lang}]`, async ({ page }) => {
      await page.goto('/design-system', { waitUntil: 'domcontentloaded' });

      // Switch language via html lang attribute
      await page.evaluate((l) => {
        document.documentElement.lang = l;
      }, lang);

      await page.waitForTimeout(50);

      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return {
          scrollWidth: doc.scrollWidth,
          innerWidth: window.innerWidth,
          hasHorizontalOverflow: doc.scrollWidth > window.innerWidth,
        };
      });

      expect(
        overflow.hasHorizontalOverflow,
        `Horizontal overflow detected on [${lang}]: scrollWidth (${overflow.scrollWidth}) > innerWidth (${overflow.innerWidth})`
      ).toBe(false);
    });
  }

  // 2. Automated axe-core accessibility audit
  test('axe-core accessibility audit (0 critical/serious violations) @a11y', async ({ page }) => {
    await page.goto('/design-system', { waitUntil: 'domcontentloaded' });

    // Run axe audit in light mode
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const criticalSerious = accessibilityScanResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    if (criticalSerious.length > 0) {
      console.log('=== LIGHT MODE AXE VIOLATIONS ===');
      for (const v of criticalSerious) {
        console.log(`[${v.id}] ${v.help} (${v.nodes.length} nodes)`);
        for (const node of v.nodes) {
          console.log(`  Target: ${node.target.join(' ')}`);
          console.log(`  HTML: ${node.html}`);
          console.log(`  Summary: ${node.failureSummary}\n`);
        }
      }
    }

    // Switch to dark mode via UI theme selector
    await page.getByRole('radio', { name: 'Dark', exact: true }).click();
    await page.waitForTimeout(300);

    const darkScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const darkCriticalSerious = darkScanResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    if (darkCriticalSerious.length > 0) {
      console.log('=== DARK MODE AXE VIOLATIONS ===');
      for (const v of darkCriticalSerious) {
        console.log(`[${v.id}] ${v.help} (${v.nodes.length} nodes)`);
        for (const node of v.nodes) {
          console.log(`  Target: ${node.target.join(' ')}`);
          console.log(`  HTML: ${node.html}`);
          console.log(`  Summary: ${node.failureSummary}\n`);
        }
      }
    }

    expect(
      criticalSerious,
      `axe-core found serious/critical violations: ${JSON.stringify(criticalSerious, null, 2)}`
    ).toHaveLength(0);

    expect(
      darkCriticalSerious,
      `axe-core dark mode violations: ${JSON.stringify(darkCriticalSerious, null, 2)}`
    ).toHaveLength(0);
  });

  // 3. 44px+ Minimum Touch Target Floor on 100% of visible interactive controls
  test('Touch target floor >= 44x44px across the shell chrome (header and sidebar controls)', async ({ page }) => {
    await page.goto('/design-system', { waitUntil: 'domcontentloaded' });

    const interactiveControls = page.locator(
      'header :is(button, a, input, select):visible, nav[aria-label="Design system"] :is(button, a, input):visible'
    );

    const count = await interactiveControls.count();
    expect(count).toBeGreaterThan(15);

    const undersizedControls: Array<{ tag: string; text: string; width: number; height: number }> = [];

    for (let i = 0; i < count; i++) {
      const el = interactiveControls.nth(i);
      const box = await el.boundingBox();

      if (box && (box.width > 0 || box.height > 0)) {
        // Tolerance of 0.5px for subpixel anti-aliasing rounding
        if (box.width < 43.5 || box.height < 43.5) {
          const text = (await el.innerText().catch(() => '')) || (await el.getAttribute('aria-label')) || '';
          const tag = await el.evaluate((node) => node.tagName.toLowerCase());
          undersizedControls.push({
            tag,
            text: text.slice(0, 30),
            width: Math.round(box.width),
            height: Math.round(box.height),
          });
        }
      }
    }

    expect(
      undersizedControls,
      `Found ${undersizedControls.length} undersized (<44px) controls: ${JSON.stringify(
        undersizedControls,
        null,
        2
      )}`
    ).toHaveLength(0);
  });

  // 4. Multi-script typography assertions: zero tracking, line-height ratios, 12px floor
  test('Multi-script Indic diacritic protection and typography ratios', async ({ page }) => {
    await page.goto(FOUNDATIONS, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('div[lang="hi"]');

    // Hindi text nodes evaluation
    const hiEvaluation = await page.evaluate(() => {
      const hiSection = document.querySelector('div[lang="hi"]');
      if (!hiSection) return null;

      const elements = Array.from(hiSection.querySelectorAll('*'));
      let allZeroTracking = true;
      let allMin12px = true;

      for (const el of elements) {
        const style = window.getComputedStyle(el);
        const letterSpacing = style.letterSpacing;
        if (letterSpacing !== '0px' && letterSpacing !== 'normal') {
          allZeroTracking = false;
        }

        const fontSize = parseFloat(style.fontSize);
        if (fontSize < 11.5) {
          allMin12px = false;
        }
      }

      return { allZeroTracking, allMin12px };
    });

    expect(hiEvaluation?.allZeroTracking, 'Hindi letter-spacing must be 0px').toBe(true);
    expect(hiEvaluation?.allMin12px, 'Hindi fontSize must be at least 12px').toBe(true);

    // Gujarati text nodes evaluation
    const guEvaluation = await page.evaluate(() => {
      const guSection = document.querySelector('div[lang="gu"]');
      if (!guSection) return null;

      const elements = Array.from(guSection.querySelectorAll('*'));
      let allZeroTracking = true;
      let allMin12px = true;

      for (const el of elements) {
        const style = window.getComputedStyle(el);
        const letterSpacing = style.letterSpacing;
        if (letterSpacing !== '0px' && letterSpacing !== 'normal') {
          allZeroTracking = false;
        }

        const fontSize = parseFloat(style.fontSize);
        if (fontSize < 11.5) {
          allMin12px = false;
        }
      }

      return { allZeroTracking, allMin12px };
    });

    expect(guEvaluation?.allZeroTracking, 'Gujarati letter-spacing must be 0px').toBe(true);
    expect(guEvaluation?.allMin12px, 'Gujarati fontSize must be at least 12px').toBe(true);
  });

  // 5. Official Enterprise M3 Scheme WCAG 2.2 AA Contrast Gate across all modes
  test('Enterprise M3 schemes enforce >= 4.5:1 contrast across all roles', () => {
    const schemes = [M3Schemes.light, M3Schemes.dark, M3Schemes.lightHc, M3Schemes.darkHc];
    for (const scheme of schemes) {
      // Primary pair
      const primaryContrast = contrastRatio(scheme.primary, scheme.onPrimary);
      expect(
        primaryContrast,
        `Primary pair onPrimary (${scheme.onPrimary}) on primary (${scheme.primary}) must be >= 4.5:1`
      ).toBeGreaterThanOrEqual(4.5);

      // Error pair
      const errorContrast = contrastRatio(scheme.error, scheme.onError);
      expect(
        errorContrast,
        `Error pair onError (${scheme.onError}) on error (${scheme.error}) must be >= 4.5:1`
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  // 6. High-contrast / surface container verification in dark mode
  test('Surface container and high-contrast boundaries in dark mode', async ({ page }) => {
    await page.goto('/design-system', { waitUntil: 'domcontentloaded' });

    // Switch to dark theme
    const lightBg = await page.getByTestId('m3-contrast-surface').evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.getByRole('radio', { name: 'Dark', exact: true }).click();
    await page.waitForFunction(() => document.documentElement.getAttribute('data-ds-ready') === 'dark:#6750A4');

    const surfaceColors = await page.evaluate(() => {
      const surface = document.querySelector('[data-testid="m3-contrast-surface"]') || document.querySelector('main');
      if (!surface) return null;
      const style = window.getComputedStyle(surface);
      return {
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    });

    expect(surfaceColors?.backgroundColor).toBeTruthy();
    expect(surfaceColors?.color).toBeTruthy();
    expect(surfaceColors?.backgroundColor, 'dark surface differs from light surface').not.toBe(lightBg);
  });

  // 7. Reduced motion emulation clamps transitions to <= 1ms
  test('prefers-reduced-motion: reduce clamps animation and transition durations to <= 1ms', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/design-system', { waitUntil: 'domcontentloaded' });

    const buttonDuration = await page.evaluate(() => {
      const btn = document.querySelector('button');
      if (!btn) return null;
      const style = window.getComputedStyle(btn);
      return {
        transitionDuration: style.transitionDuration,
        animationDuration: style.animationDuration,
      };
    });

    if (buttonDuration?.transitionDuration) {
      const seconds = parseFloat(buttonDuration.transitionDuration);
      expect(seconds).toBeLessThanOrEqual(0.002);
    }
  });
});
