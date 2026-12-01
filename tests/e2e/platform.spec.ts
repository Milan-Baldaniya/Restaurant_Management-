// The company portal in a real browser, against the real Supabase project: company sign-in (and a restaurant owner being turned away), the
// customer list, and adding a customer through the stepper. The customer it creates has a slug starting e2e-crm- and its owner's account
// is removed afterwards. Needs the company test account: node scripts/tenants.mjs e2e-setup platform
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, signInLive } from './helpers/live';

const OPS = 'ops@e2e-platform.test';

function env(): Record<string, string> {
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

/** Signs in through the real company form (it posts nothing until the page has loaded, so wait for the form's own handler). */
async function signInPortal(page: Page, email: string) {
  await page.goto('/platform/login', { waitUntil: 'networkidle' });
  await page.getByLabel(/^email/i).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(livePassword());
  await page.getByTestId('platform-sign-in-submit').click();
}

test.describe('company portal', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });
  test.setTimeout(180_000);

  test('a restaurant owner is turned away, company staff get in and see the customer list', async ({ browser }) => {
    const owner = await (await browser.newContext()).newPage();
    await signInPortal(owner, 'owner@e2e-live.test');
    await expect(owner.getByTestId('platform-sign-in-error')).toContainText(/company team/i, { timeout: 45_000 });
    await expect(owner).toHaveURL(/\/platform\/login/);

    const ops = await (await browser.newContext()).newPage();
    await signInPortal(ops, OPS);
    await ops.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });
    await expect(ops.getByTestId('stat-customers-value')).toBeVisible({ timeout: 45_000 });

    // The list keeps its filters in the address, and an unknown search says so plainly.
    await ops.goto('/platform/customers?plan=free&q=e2e-free');
    const row = ops.getByTestId('customer-e2e-free');
    await expect(row).toBeVisible({ timeout: 45_000 });
    await expect(row.getByTestId('plan-chip')).toHaveAttribute('data-plan', 'free');
    await ops.goto('/platform/customers?q=zzzz-no-such-customer');
    await expect(ops.getByTestId('customers-no-match')).toBeVisible({ timeout: 45_000 });
  });

  test('an owner of a restaurant cannot use the portal API', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await signInLive(page, 'live', 'owner');
    const response = await page.request.post('/api/platform/customers', { data: { name: 'x', slug: 'e2e-crm-nope', plan: 'free', owner: { name: 'a', email: 'a@b.co' } } });
    expect(response.status()).toBe(403);
    // A page on another site cannot drive it either.
    const cross = await page.request.post('/api/platform/customers', { headers: { origin: 'https://evil.example' }, data: {} });
    expect(cross.status()).toBe(403);
  });

  test('adding a customer through the stepper makes the restaurant, its owner login and a guest QR code', async ({ browser }) => {
    const slug = `e2e-crm-${Date.now().toString(36).slice(-6)}`;
    const email = `owner@${slug}.test`;
    const page = await (await browser.newContext()).newPage();
    try {
      await signInPortal(page, OPS);
      await page.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });
      await page.goto('/platform/customers/new', { waitUntil: 'networkidle' });

      // 1 business: the link name follows the name until the person types their own, and shows the address as it will be.
      await page.getByTestId('name').fill(`E2E CRM ${slug.slice(-6)}`);
      await expect(page.getByTestId('slug')).toHaveValue(/^e2e-crm-[a-z0-9]+$/);
      await page.getByTestId('slug').fill(slug);
      await expect(page.getByTestId('guest-link-preview')).toContainText(`/r/${slug}`);
      await page.getByTestId('new-next').click();
      // 2 owner
      await page.getByTestId('owner-name').fill('Test Owner');
      await page.getByTestId('owner-email').fill(email);
      await page.getByTestId('new-next').click();
      // 3 package: Free is already chosen and lists what it includes
      await expect(page.getByTestId('package-free-input')).toBeChecked();
      await expect(page.getByTestId('package-free')).toContainText('Tables with QR codes');
      await page.getByTestId('new-next').click();
      // 4 review, then create
      await expect(page.getByTestId('review')).toContainText(email);
      await page.getByTestId('new-create').click();

      await expect(page.getByTestId('created')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByTestId('guest-qr').locator('svg')).toBeVisible();
      await expect(page.getByTestId('guest-link-field')).toHaveValue(new RegExp(`/r/${slug}$`));
      // The owner's login to hand over: the ID (their email), a password that stays hidden until asked for, and WhatsApp.
      await expect(page.getByTestId('credentials-id')).toHaveText(email);
      await expect(page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'false');
      await expect(page.getByTestId('credentials-whatsapp')).toBeVisible();
    } finally {
      // The restaurant (and with it every row that belongs to it) and the owner's account made for this run.
      const e = env();
      const db = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      await db.from('restaurants').delete().eq('slug', slug);
      for (let pageNo = 1; pageNo < 20; pageNo++) {
        const { data } = await db.auth.admin.listUsers({ page: pageNo, perPage: 200 });
        const found = data?.users.find((u) => u.email?.toLowerCase() === email);
        if (found) {
          await db.auth.admin.deleteUser(found.id);
          break;
        }
        if (!data || data.users.length < 200) break;
      }
    }
  });
});
