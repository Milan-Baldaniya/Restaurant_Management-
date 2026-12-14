import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The server-drawn guest menu (docs/perf G5): `next start` with RM_GUEST_SSR=on, and a stand-in for the database's guest functions that the SERVER (not the browser) asks
// (tests/e2e/helpers/stub-supabase.mjs). Run after a build:  NEXT_DIST_DIR=.next-g5 npx next build, then
//   PW_PORT=3112 SSR_STUB_PORT=3213 NEXT_DIST_DIR=.next-g5 npx playwright test -c playwright.ssr.config.ts --project=mobile --project=laptop
// The stub address is read by the server only because GUEST_E2E_STUB=1 is set here; it is not set anywhere else.
const PORT = Number(process.env.PW_PORT ?? 3112);
const STUB_PORT = Number(process.env.SSR_STUB_PORT ?? 3213);

export default defineConfig({
  ...base,
  testMatch: /guest-ssr\.spec\.ts/,
  use: { ...base.use, baseURL: `http://localhost:${PORT}` },
  webServer: [
    { command: `node tests/e2e/helpers/stub-supabase.mjs ${STUB_PORT}`, url: `http://127.0.0.1:${STUB_PORT}/__log`, reuseExistingServer: true, timeout: 30000 },
    {
      command: `npx next start -p ${PORT}`,
      env: {
        TRANSLATE_ENABLED: 'false',
        RM_GUEST_SSR: 'on',
        GUEST_E2E_STUB: '1',
        SUPABASE_SERVER_URL: `http://127.0.0.1:${STUB_PORT}`,
      },
      port: PORT,
      // Always a fresh server: a leftover one could be running with the flag off.
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});
