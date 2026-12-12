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
    const loginValidation = await (await browser.newContext()).newPage();
    await loginValidation.goto('/platform/login', { waitUntil: 'networkidle' });
    for (const bad of ['not-an-email', '12345', '98765432101']) {
      await loginValidation.getByLabel(/^email/i).fill(bad);
      await loginValidation.getByLabel('Password', { exact: true }).fill('whatever');
      await loginValidation.getByTestId('platform-sign-in-submit').click();
      await expect(loginValidation.getByText('Enter a valid email or 10-digit mobile number')).toBeVisible();
    }
    await loginValidation.context().close();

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
    await owner.context().close();
    await ops.context().close();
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

  test('adding a customer through the stepper makes the restaurant, its owner login (a random 12-character password) and a guest QR code', async ({ browser }) => {
    const slug = `e2e-crm-${Date.now().toString(36).slice(-6)}`;
    const email = `owner@${slug}.test`;
    const mobile = `96${String(Date.now()).slice(-8)}`;
    // An owner's name may be written in any script: only an empty name is refused.
    const ownerName = 'રાહુલ શર્મા';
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
      // 2 owner: mobile is required, email is optional
      await page.getByTestId('owner-name').fill(ownerName);
      await page.getByTestId('new-next').click();
      await expect(page.getByText('Enter a 10-digit mobile number.')).toBeVisible();
      await page.getByTestId('phone').fill(mobile);
      await page.getByTestId('owner-email').fill(email);
      await page.getByTestId('new-next').click();
      // 3 package: Free is already chosen and lists what it includes
      await expect(page.getByTestId('package-free-input')).toBeChecked();
      await expect(page.getByTestId('package-free')).toContainText('Tables with QR codes');
      await page.getByTestId('new-next').click();
      // 4 review, then create
      await expect(page.getByTestId('review')).toContainText(email);
      await expect(page.getByTestId('review')).toContainText(mobile);
      await page.getByTestId('new-create').click();

      await expect(page.getByTestId('created')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByTestId('guest-qr').locator('svg')).toBeVisible();
      await expect(page.getByTestId('guest-link-field')).toHaveValue(new RegExp(`/r/${slug}\\?menu=v2$`));
      // The owner's login to hand over: ID (email), mobile hint, and a random 12-character temporary password (never built from the name or mobile).
      await expect(page.getByTestId('credentials-id')).toHaveText(email);
      await expect(page.getByTestId('credentials-mobile')).toContainText(mobile);
      await expect(page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'false');
      await page.getByTestId('credentials-toggle').click();
      await expect(page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'true');
      const expectedPassword = (await page.getByTestId('credentials-password').innerText()).trim();
      expect(expectedPassword).toHaveLength(12);
      await expect(page.getByTestId('credentials-whatsapp')).toBeVisible();

      // The new owner can sign in at /admin/login using BOTH their 10-digit mobile and their email ID.
      const mobileLogin = await (await browser.newContext()).newPage();
      await mobileLogin.goto('/admin/login');
      await mobileLogin.getByLabel(/^email/i).fill(mobile);
      await mobileLogin.getByLabel('Password', { exact: true }).fill(expectedPassword);
      await mobileLogin.getByTestId('sign-in-submit').click();
      await mobileLogin.waitForURL(/\/admin\/set-password\?first=1/, { timeout: 45_000 });
      await mobileLogin.context().close();

      const emailLogin = await (await browser.newContext()).newPage();
      await emailLogin.goto('/admin/login');
      await emailLogin.getByLabel(/^email/i).fill(email);
      await emailLogin.getByLabel('Password', { exact: true }).fill(expectedPassword);
      await emailLogin.getByTestId('sign-in-submit').click();
      await emailLogin.waitForURL(/\/admin\/set-password\?first=1/, { timeout: 45_000 });
      await emailLogin.context().close();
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

  test('adding a customer with mobile only (no email) gives a random 12-character mobile login and prevents orphan restaurants on 409', async ({ browser }) => {
    const slug = `e2e-crm-m-${Date.now().toString(36).slice(-5)}`;
    const mobile = `95${String(Date.now()).slice(-8)}`;
    const synthEmail = `mobile-${mobile}@phone.restaurant.local`;
    const page = await (await browser.newContext()).newPage();
    try {
      await signInPortal(page, OPS);
      await page.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });

      // Company-staff email conflict returns 409 without creating an orphan restaurant.
      const orphanSlug = `${slug}-orphan`;
      const conflictRes = await page.request.post('/api/platform/customers', {
        data: {
          name: 'Orphan Check',
          slug: orphanSlug,
          plan: 'free',
          owner: { name: 'Conflict Owner', mobile: '9511112222', email: OPS },
        },
      });
      expect(conflictRes.status()).toBe(409);
      const e = env();
      const dbCheck = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: orphanRow } = await dbCheck.from('restaurants').select('id').eq('slug', orphanSlug).maybeSingle();
      expect(orphanRow).toBeNull();

      await page.goto('/platform/customers/new', { waitUntil: 'networkidle' });
      await page.getByTestId('name').fill(`E2E Mobile ${slug.slice(-5)}`);
      await page.getByTestId('slug').fill(slug);
      await page.getByTestId('new-next').click();

      await page.getByTestId('owner-name').fill('Priya Nair');
      await page.getByTestId('phone').fill(mobile);
      // Leave owner-email blank.
      await page.getByTestId('new-next').click();
      await page.getByTestId('new-next').click();
      await expect(page.getByTestId('review')).toContainText(mobile);
      await page.getByTestId('new-create').click();

      await expect(page.getByTestId('created')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByTestId('credentials-id')).toHaveText(mobile);
      await expect(page.getByTestId('credentials-mobile')).toHaveCount(0);
      await page.getByTestId('credentials-toggle').click();
      await expect(page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'true');
      const expectedPassword = (await page.getByTestId('credentials-password').innerText()).trim();
      expect(expectedPassword).toHaveLength(12);

      // New mobile-only owner signs in at /admin/login with their 10-digit mobile, sets password, and changes password in Settings (ChangePasswordCard).
      const ownerLogin = await (await browser.newContext()).newPage();
      await ownerLogin.goto('/admin/login');
      await ownerLogin.getByLabel(/^email/i).fill(mobile);
      await ownerLogin.getByLabel('Password', { exact: true }).fill(expectedPassword);
      await ownerLogin.getByTestId('sign-in-submit').click();
      await ownerLogin.waitForURL(/\/admin\/set-password\?first=1/, { timeout: 45_000 });
      expect(await ownerLogin.getByTestId('set-password-lead').innerText()).toContain(mobile);

      const firstPw = `Priya-Init-${mobile.slice(-4)}!`;
      await ownerLogin.getByLabel('New password', { exact: true }).fill(firstPw);
      await ownerLogin.getByLabel('Confirm password', { exact: true }).fill(firstPw);
      await ownerLogin.getByTestId('set-password-submit').click();
      await ownerLogin.waitForURL((url) => url.pathname === '/admin' || url.pathname === '/admin/menu', { timeout: 45_000 });

      await ownerLogin.goto('/admin/settings?section=account');
      await expect(ownerLogin.getByTestId('account-email')).toHaveText(mobile, { timeout: 45_000 });
      const changedPw = `Priya-Next-${mobile.slice(-4)}!`;
      await ownerLogin.locator('#change-current-password').fill(firstPw);
      await ownerLogin.locator('#change-new-password').fill(changedPw);
      await ownerLogin.locator('#change-confirm-new-password').fill(changedPw);
      await ownerLogin.getByTestId('change-password-submit').click();
      await expect(ownerLogin.getByTestId('change-password-success')).toBeVisible({ timeout: 45_000 });

      await ownerLogin.getByTestId('account-menu').click();
      await expect(ownerLogin.getByTestId('account-menu-list')).toContainText(mobile);
      await ownerLogin.getByRole('menuitem', { name: 'Sign out' }).click();
      await ownerLogin.waitForURL(/\/admin\/login/, { timeout: 45_000 });
      await ownerLogin.getByLabel(/^email/i).fill(mobile);
      await ownerLogin.getByLabel('Password', { exact: true }).fill(changedPw);
      await ownerLogin.getByTestId('sign-in-submit').click();
      await ownerLogin.waitForURL((url) => url.pathname === '/admin' || url.pathname === '/admin/menu', { timeout: 45_000 });
      await ownerLogin.context().close();

      // Open customer detail Team section and test OwnerLoginDialog with mobile-only reset (blank optional name keeps real name).
      await page.getByTestId('open-customer').click();
      await page.waitForURL(/\/platform\/customers\/[0-9a-f-]+/, { timeout: 45_000 });
      await page.goto(`${new URL(page.url()).pathname}?section=team`, { waitUntil: 'networkidle' });
      await expect(page.getByTestId(`member-${mobile}`)).toContainText('Priya Nair', { timeout: 45_000 });
      await page.getByTestId('create-owner-login').click();
      await expect(page.getByTestId('owner-login-dialog')).toBeVisible();
      await page.locator('#login-mobile').fill(mobile);
      await page.getByTestId('owner-login-create').click();
      await expect(page.getByTestId('credentials-dialog')).toContainText('Login for Priya Nair', { timeout: 45_000 });
      await expect(page.getByTestId('credentials-id')).toHaveText(mobile);
      await page.getByTestId('credentials-toggle').click();
      const reissuedPw = (await page.getByTestId('credentials-password').innerText()).trim();
      expect(reissuedPw).toHaveLength(12);
      await page.getByTestId('credentials-done').click();

      const reissuedLogin = await (await browser.newContext()).newPage();
      await reissuedLogin.goto('/admin/login');
      await reissuedLogin.getByLabel(/^email/i).fill(mobile);
      await reissuedLogin.getByLabel('Password', { exact: true }).fill(reissuedPw);
      await reissuedLogin.getByTestId('sign-in-submit').click();
      await reissuedLogin.waitForURL(/\/admin\/set-password\?first=1/, { timeout: 45_000 });
      await reissuedLogin.context().close();
    } finally {
      const e = env();
      const db = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      await db.from('restaurants').delete().eq('slug', slug);
      for (let pageNo = 1; pageNo < 20; pageNo++) {
        const { data } = await db.auth.admin.listUsers({ page: pageNo, perPage: 200 });
        const found = data?.users.find((u) => u.email?.toLowerCase() === synthEmail);
        if (found) {
          await db.auth.admin.deleteUser(found.id);
          break;
        }
        if (!data || data.users.length < 200) break;
      }
    }
  });
});
