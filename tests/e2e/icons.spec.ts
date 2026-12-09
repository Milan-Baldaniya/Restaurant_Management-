// Icons come from a ~80 KB self-hosted subset (public/fonts), plus a ~13 KB thin companion (weight 300) for the new guest menu's line icons. These tests fail if
// the 5 MB Google font comes back, if a subset stops loading, or if any icon renders as its raw name because a glyph is missing from a subset.
// After adding an icon anywhere in src/, run `npm run icons`.
import { test, expect } from '@playwright/test';
import { settle } from './helpers/app';

const PAGES = ['/admin/login'];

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

// The thin companion: the new guest menu draws its category band, search, cart and more button with it (EntIcon `light`). It is requested only where a thin icon is
// drawn, it stays small, and every thin icon on the page shows its glyph (a name missing from the thin subset would draw as raw text in the thin family).
test('thin icons render from the local thin subset on the new guest menu', async ({ page }) => {
  const thinRequests: { url: string; bytes: number }[] = [];
  page.on('response', async (r) => {
    if (r.url().includes('/fonts/material-symbols-rounded-light.woff2')) thinRequests.push({ url: r.url(), bytes: (await r.body().catch(() => Buffer.alloc(0))).length });
  });

  await page.goto('/r/demo/menu?menu=v2');
  await expect(page.getByTestId('menu-v2')).toBeVisible();
  await settle(page);
  await page.evaluate(() => document.fonts.load('24px "Material Symbols Rounded Light"'));

  expect(thinRequests.length, 'the thin subset is requested').toBeGreaterThan(0);
  for (const f of thinRequests) expect(f.bytes, 'the thin subset stays small').toBeLessThan(40 * 1024);
  const thin = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.material-symbols-rounded-light')).map((el) => ({ name: el.textContent?.trim(), broken: el.scrollWidth > el.clientWidth + 1 })),
  );
  expect(thin.length, 'the menu draws thin icons').toBeGreaterThan(3);
  expect(thin.filter((i) => i.broken).map((i) => i.name), 'thin icons showing as text (run npm run icons)').toEqual([]);
});
