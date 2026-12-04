// The design system is the product's own tooling, not something to show anyone: its three public pages are gone and answer 404,
// and every page is still protected from being framed by another site (the old exception for the embed went with it).
import { test, expect } from '@playwright/test';

const REMOVED = ['/design-system', '/design-system/embed', '/design-system/showcase-app', '/design-system/embed?item=readme&mode=light'];

for (const path of REMOVED) {
  test(`${path} is gone`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
  });
}

test('the product screens are marked noindex and the home page is not', async ({ request }) => {
  for (const path of ['/admin/login', '/kitchen', '/r/demo/menu', '/platform/login']) {
    const response = await request.get(path);
    expect(response.headers()['x-robots-tag'], path).toContain('noindex');
  }
  const home = await request.get('/');
  expect(home.headers()['x-robots-tag'], '/').toBeUndefined();
});

test('every page refuses to be framed by another site', async ({ request }) => {
  for (const path of ['/', '/admin/login', '/r/demo/menu']) {
    const response = await request.get(path);
    expect(response.headers()['x-frame-options'], path).toBe('SAMEORIGIN');
  }
});
