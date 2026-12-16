import { defineConfig, devices } from '@playwright/test';

// A stale `next start` on :3000 (from an earlier build) silently served old code to this suite, so the suite owns
// its own port and always starts a fresh server from the current .next build (run `npm run build` first).
const PORT = Number(process.env.PW_PORT ?? 3100);

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Playwright's bundled browsers are not installed on every machine; PW_CHANNEL=chrome uses the installed Chrome.
    channel: process.env.PW_CHANNEL || undefined,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'tablet',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 768, height: 1024 },
      },
    },
    {
      name: 'laptop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    // The tests must never reach a real translation engine (they would spend the free allowance and teach the shared memory their test
    // text): a key in .env.local does not switch translation on for them. The one test that exercises translation starts its own server
    // against a fake engine (tests/e2e/live-translation.spec.ts).
    // The server-drawn guest menu (RM_GUEST_SSR, on by default in src/lib/flags.ts) is off here: the older guest specs stub the BROWSER's guest_* calls, which a server-side fetch
    // would bypass, so they keep guarding the client path (the fallback for demo slugs, ?menu=v1 and ?ssr=0). The server-drawn menu has its own spec and config: playwright.ssr.config.ts.
    env: { TRANSLATE_ENABLED: 'false', RM_GUEST_SSR: 'off' },
    port: PORT,
    reuseExistingServer: true,
    timeout: 120000,
  },
});
