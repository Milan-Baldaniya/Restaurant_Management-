// Helpers for tests that run against the REAL Supabase project, using the isolated e2e-* test restaurants made by
// `node scripts/tenants.mjs e2e-setup` (never a real restaurant). They skip themselves when that has not been run.
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const env = readEnv();

export type Tenant = 'live' | 'menu' | 'orders' | 'team' | 'i18n';
export type LiveRole = 'owner' | 'manager' | 'kitchen' | 'waiter';

/** True when the test restaurants exist (node scripts/tenants.mjs e2e-setup). */
export const LIVE_READY = Boolean(env.E2E_PASSWORD && env.E2E_LIVE_ID && env.SUPABASE_SERVICE_ROLE_KEY);
export const LIVE_SKIP_REASON = 'live tests need the e2e restaurants: node scripts/tenants.mjs e2e-setup';

export const tenantSlug = (tenant: Tenant) => `e2e-${tenant}`;
export const tenantId = (tenant: Tenant) => env[`E2E_${tenant.toUpperCase()}_ID`];
export const tenantEmail = (tenant: Tenant, role: LiveRole) => `${role}@e2e-${tenant}.test`;
export const livePassword = () => env.E2E_PASSWORD;

/** Signs in through the real form, so the browser ends up with the same cookies a person would have. */
export async function signInLive(page: Page, tenant: Tenant, role: LiveRole) {
  await page.goto('/admin/login');
  await page.getByLabel(/^email/i).fill(tenantEmail(tenant, role));
  await page.getByLabel('Password', { exact: true }).fill(livePassword());
  await page.getByTestId('sign-in-submit').click();
  // Signed in once the page has left the sign-in page (an owner lands in /admin, a cook in /kitchen).
  await page.waitForURL((url) => !url.pathname.startsWith('/admin/login'), { timeout: 45_000 });
}

/** Opens the guest portal of a test restaurant at a table and waits for the menu. */
export async function openGuestMenu(page: Page, tenant: Tenant, table = 2) {
  await page.goto(`/r/${tenantSlug(tenant)}?table=${table}`);
  await page.waitForURL(`**/r/${tenantSlug(tenant)}/menu`, { timeout: 45_000 });
  await page.locator('[data-testid^="dish-"]').first().waitFor({ timeout: 45_000 });
}

/** The card of a dish on the guest menu, found by its name (live dishes have generated ids). */
export const dishCard = (page: Page, name: string) => page.locator('[data-testid^="dish-"]').filter({ hasText: name }).first();
