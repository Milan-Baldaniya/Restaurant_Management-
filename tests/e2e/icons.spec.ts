// Icons come from a ~50 KB self-hosted subset (public/fonts). These tests fail if the 5 MB Google font comes back, if
// the subset stops loading, or if any icon renders as its raw name because a glyph is missing from the subset.
// After adding an icon anywhere in src/, run `npm run icons`.
import { test, expect } from '@playwright/test';
import { settle } from './helpers/app';

const PAGES = ['/', '/admin/login', '/design-system'];

for (const path of PAGES) {
  test(`icons render from the local subset on ${path}`, async ({ page }) => {
    const fontRequests: { url: string; bytes: number }[] = [];
    const googleIconRequests: string[] = [];
    page.on('request', (r) => {
      if (/fonts\.googleapis\.com\/css2.*Material\+Symbols/i.test(r.url())) googleIconRequests.push(r.url());
    });
    page.on('response', async (r) => {
      if (r.url().includes('/fonts/material-symbols-rounded.woff2')) {
        fontRequests.push({ url: r.url(), bytes: (await r.body().catch(() => Buffer.alloc(0))).length });
      }
    });

    await page.goto(path);
    await settle(page);
    await page.evaluate(() => document.fonts.load('24px "Material Symbols Rounded"'));

    expect(googleIconRequests, 'the full Google icon font must not be requested').toEqual([]);
    expect(fontRequests.length, 'the local subset is requested').toBeGreaterThan(0);
    for (const f of fontRequests) expect(f.bytes, 'subset stays small').toBeLessThan(150 * 1024);

    // Every icon is clipped to a fixed box. If a glyph is missing the browser draws the raw name instead, which is
    // wider than the box.
    const broken = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.material-symbols-rounded, .material-symbols-outlined'))
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.textContent?.trim()),
    );
    expect(broken, 'icons showing as text (run npm run icons)').toEqual([]);
  });
}
