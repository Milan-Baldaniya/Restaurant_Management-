// People and accounts on the real Supabase project, in the isolated e2e-team restaurant (and e2e-team2, for the person who works for
// both): inviting staff and handing over the link, choosing a password from it, signing back in, the rules a manager and the last
// owner run into, the settings the database supports, the dashboard and table codes on live data, and the restaurant switcher.
//
// Set up once by hand before running (the file never resets a restaurant itself, it would race with its own other projects):
//   node scripts/tenants.mjs e2e-setup team
//   node scripts/tenants.mjs e2e-setup team2
//   node scripts/tenants.mjs grant e2e-team owner@e2e-team2.test manager
// The tests that change data run at one window size (laptop) and in order; the ones that only look run at every size.
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { createClient } from '@supabase/supabase-js';
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { LANGUAGES, expectNoHorizontalOverflow, settle, setTheme, smallTouchTargets, waitForMode, watchErrors } from './helpers/app';
import { LIVE_READY, LIVE_SKIP_REASON, dishCard, openGuestMenu, signInLive, tenantEmail, tenantId, type LiveRole, type Tenant } from './helpers/live';
import { chooseOption, closeSelect, openSelect } from './helpers/select';

const TEAM2 = 'team2' as Tenant;
const SLOW = { timeout: 150_000 };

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

/** Removes an account an invite test made, so the test restaurant is left as it was found. */
async function deleteAccount(email: string) {
  const env = readEnv();
  const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  for (let page = 1; page < 20; page++) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const hit = data?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return void (await admin.auth.admin.deleteUser(hit.id));
    if (!data || data.users.length < 200) return;
  }
}

/** axe at WCAG 2.2 AA, critical and serious only. The admin frame's own navigation is not part of what these screens are tested for. */
async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('nav, [role="navigation"]').analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 120), data: n.any[0]?.data })) }));
}

/** A fresh browser with nobody signed in, signed in the way a person does it, as one role of one test restaurant. */
async function person(browser: Browser, tenant: Tenant, role: LiveRole, options: { permissions?: string[] } = {}) {
  const context = await browser.newContext({ permissions: options.permissions as any });
  const page = await context.newPage();
  await signInLive(page, tenant, role);
  return { context, page };
}

/** A link made on a restaurant's own address, opened on this server whatever address it was made for. */
const local = (link: string) => {
  const url = new URL(link);
  return url.pathname + url.search;
};

/**
 * Calls a staff route the way the app does: from a page of this site, so the browser sends its own Origin and cookies. The routes turn
 * away cross-site requests, so a script posting from outside (the test runner's request client) would be refused for the wrong reason.
 */
async function callRoute(page: Page, route: string, body: Record<string, unknown>) {
  return page.evaluate(
    async ({ route, body }) => {
      const response = await fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return { status: response.status, json: await response.json().catch(() => null) };
    },
    { route, body },
  );
}

const memberRows = (page: Page) => page.locator('[data-testid^="staff-"]:is(tr, li)');
const memberRow = (page: Page, email: string) => memberRows(page).filter({ hasText: email });
const guestLinkOf = (page: Page) => page.getByTestId('guest-link');
const whole = (text: string) => Number(text.replace(/[^\d]/g, ''));

test.describe('live team: staff, passwords, settings and restaurants', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.setTimeout(240_000);

  // ── Data-changing tests: one window size, in order ───────────────────────────────────────────────────────────────────
  test.describe('the people and settings of a restaurant', () => {
    test.describe.configure({ mode: 'serial' });
    test.beforeEach(({}, info) => {
      test.skip(info.project.name !== 'laptop', 'changes live data, so it runs once, at 1280px');
    });

    test('the owner invites someone as kitchen, hands over an ID and password, and they sign in and choose their own', async ({ browser }) => {
      // Six pages, five browsers and a real round trip to the auth server at each step: slow on a development server that compiles as it goes.
      test.setTimeout(600_000);
      const stamp = Date.now().toString(36);
      const email = `cook-${stamp}@e2e-team.test`;
      const mobile = `98${String(Date.now()).slice(-8)}`;
      const name = `Test Cook ${stamp}`;
      const owner = await person(browser, 'team', 'owner');
      const page = owner.page;
      const contexts: BrowserContext[] = [owner.context];
      try {
        await page.goto('/admin/staff');
        await expect(page.getByTestId('invite')).toBeVisible(SLOW);

        // The invite says what will happen: there is no email, an ID and a temporary password come back.
        await page.getByTestId('invite').click();
        const dialog = page.getByRole('dialog');
        await expect(dialog).toContainText(/We can.t send email yet/);
        await dialog.getByLabel('Name').fill(name);
        await dialog.getByLabel(/Mobile number/i).fill(mobile);
        await dialog.getByLabel(/Email/i).fill(email);
        await chooseOption(dialog, 'invite-role', 'kitchen');
        await dialog.getByTestId('invite-submit').click();

        // The login to hand over: the ID, secondary mobile hint, a random temporary password, and WhatsApp in the recipient's language.
        const share = page.getByTestId('credentials-dialog');
        await expect(share).toBeVisible(SLOW);
        await expect(share).toContainText('Login for ' + name);
        await expect(page.getByTestId('credentials-id')).toHaveText(email);
        await expect(page.getByTestId('credentials-mobile')).toContainText(mobile);
        const secret = page.getByTestId('credentials-password');
        await expect(secret).toHaveAttribute('data-visible', 'false');
        await page.getByTestId('credentials-toggle').click();
        await expect(secret).toHaveAttribute('data-visible', 'true');
        const temporary = (await secret.innerText()).trim();
        // Random, never built from the name or the mobile number (anyone who knows those must not be able to sign in first).
        expect(temporary).toHaveLength(12);
        expect(temporary.toLowerCase()).not.toContain(stamp);
        await expect(page.getByTestId('credentials-note')).toContainText('Shown only once');

        // WhatsApp opens from the click (nothing in the page's markup carries the password), with the ID and password in the message.
        await page.evaluate(() => {
          const w = window as unknown as { __opened: string[] };
          w.__opened = [];
          window.open = (url?: string | URL) => {
            w.__opened.push(String(url));
            return null;
          };
        });
        const opened = async () => decodeURIComponent(((await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened.at(-1) ?? '')).split('text=')[1]) ?? '');
        await page.getByTestId('credentials-whatsapp').click();
        const english = await opened();
        expect(english).toContain('Hello ' + name);
        expect(english).toContain('E2E Team');
        expect(english).toContain('ID: ' + email);
        expect(english).toContain('Password: ' + temporary);
        await chooseOption(page, 'credentials-language', 'gu');
        await page.getByTestId('credentials-whatsapp').click();
        const gujarati = await opened();
        expect(gujarati).toContain('નમસ્તે ' + name);
        expect(gujarati).toContain(temporary);
        expect(gujarati).not.toContain('Hello');

        await page.getByTestId('credentials-done').click();
        await expect(share).toBeHidden();
        const row = memberRow(page, email);
        await expect(row).toContainText(name);
        await expect(row).toContainText(mobile);
        await expect(row.getByTestId('staff-role')).toHaveAttribute('data-value', 'kitchen');

        // They can sign in with their 10-digit mobile number and the temporary password.
        const mobileCtx = await browser.newContext();
        contexts.push(mobileCtx);
        const mobileCook = await mobileCtx.newPage();
        await mobileCook.goto('/admin/login');
        await mobileCook.getByLabel(/^email/i).fill(mobile);
        await mobileCook.getByLabel('Password', { exact: true }).fill(temporary);
        await mobileCook.getByTestId('sign-in-submit').click();
        await mobileCook.waitForURL(/\/admin\/set-password\?first=1/, SLOW);

        // And on their own phone they sign in with email and choose their own password.
        const phone = await browser.newContext();
        contexts.push(phone);
        const cook = await phone.newPage();
        await cook.goto('/admin/login');
        await cook.getByLabel(/^email/i).fill(email);
        await cook.getByLabel('Password', { exact: true }).fill(temporary);
        await cook.getByTestId('sign-in-submit').click();
        await cook.waitForURL(/\/admin\/set-password\?first=1/, SLOW);
        await expect(cook.getByTestId('set-password-form')).toBeVisible();

        // Inline checks say what is missing, and a short or mismatched password is not sent.
        const first = cook.getByLabel('New password', { exact: true });
        const again = cook.getByLabel('Confirm password', { exact: true });
        await first.fill('short');
        await expect(cook.getByTestId('check-length')).toContainText('5 more to go');
        await expect(cook.getByTestId('check-length')).toHaveAttribute('data-met', 'false');
        await cook.getByTestId('set-password-submit').click();
        await expect(cook.getByText('Use at least 10 characters.')).toBeVisible();
        await first.fill('A-long-enough-1');
        await again.fill('A-long-enough-2');
        await expect(cook.getByTestId('check-length')).toHaveAttribute('data-met', 'true');
        await expect(cook.getByTestId('check-match')).toHaveAttribute('data-met', 'false');
        await cook.getByTestId('set-password-submit').click();
        await expect(cook.getByText("The two passwords don't match.")).toBeVisible();

        const password = `Chef-${stamp}-Pw9!`;
        await first.fill(password);
        await again.fill(password);
        await expect(cook.getByTestId('check-match')).toHaveAttribute('data-met', 'true');
        await cook.getByTestId('set-password-submit').click();
        await cook.waitForURL('**/kitchen', SLOW);

        // Sign out and back in with both mobile and email using the new password: no second prompt, the temporary one is dead.
        await cook.getByTestId('sign-out').click();
        await cook.waitForURL('**/admin/login', SLOW);
        await cook.getByLabel(/^email/i).fill(mobile);
        await cook.getByLabel('Password', { exact: true }).fill(password);
        await cook.getByTestId('sign-in-submit').click();
        await cook.waitForURL('**/kitchen', SLOW);
        await cook.getByTestId('sign-out').click();
        await cook.waitForURL('**/admin/login', SLOW);
        await cook.getByLabel(/^email/i).fill(email);
        await cook.getByLabel('Password', { exact: true }).fill(password);
        await cook.getByTestId('sign-in-submit').click();
        await cook.waitForURL('**/kitchen', SLOW);

        const stale = await (await browser.newContext()).newPage();
        contexts.push(stale.context());
        await stale.goto('/admin/login');
        await stale.getByLabel(/^email/i).fill(email);
        await stale.getByLabel('Password', { exact: true }).fill(temporary);
        await stale.getByTestId('sign-in-submit').click();
        await expect(stale.getByTestId('sign-in-error')).toBeVisible(SLOW);

        // They forgot the password: the owner resets it from the team list, after a confirmation, and hands over a new temporary one.
        await row.getByTestId('staff-reset').click();
        await expect(page.getByTestId('reset-dialog')).toContainText('old password stops working');
        await page.getByTestId('reset-confirm').click();
        await expect(page.getByTestId('credentials-dialog')).toContainText('New password for ' + name, SLOW);
        await page.getByTestId('credentials-toggle').click();
        const reissued = (await page.getByTestId('credentials-password').innerText()).trim();
        expect(reissued).toHaveLength(12);
        expect(reissued).not.toBe(temporary);
        await page.getByTestId('credentials-done').click();

        const reset = await (await browser.newContext()).newPage();
        contexts.push(reset.context());
        await reset.goto('/admin/login');
        await reset.getByLabel(/^email/i).fill(email);
        await reset.getByLabel('Password', { exact: true }).fill(password);
        await reset.getByTestId('sign-in-submit').click();
        await expect(reset.getByTestId('sign-in-error')).toBeVisible(SLOW);
        await reset.getByLabel('Password', { exact: true }).fill(reissued);
        await reset.getByTestId('sign-in-submit').click();
        await reset.waitForURL(/\/admin\/set-password\?first=1/, SLOW);
        const next = `Chef-${stamp}-New8?`;
        await reset.getByLabel('New password', { exact: true }).fill(next);
        await reset.getByLabel('Confirm password', { exact: true }).fill(next);
        await reset.getByTestId('set-password-submit').click();
        await reset.waitForURL('**/kitchen', SLOW);

        // Switching them off: their next page load fails over to sign-in, and a fresh sign-in is refused.
        await row.getByRole('switch', { name: 'Active' }).click();
        await expect(page.getByTestId('venue-toast')).toContainText(name + ' deactivated');
        await expect(row.getByTestId('staff-reset')).toHaveCount(0);
        await cook.reload();
        await cook.waitForURL(/\/admin\/login/, SLOW);
        await cook.getByLabel(/^email/i).fill(email);
        await cook.getByLabel('Password', { exact: true }).fill(next);
        await cook.getByTestId('sign-in-submit').click();
        await expect(cook.getByTestId('sign-in-error')).toContainText('no staff access', SLOW);
      } finally {
        for (const context of contexts) await context.close().catch(() => undefined);
        await deleteAccount(email);
      }
    });

    test('inviting mobile-only staff with a Gujarati name gives a random 12-character password, signs in with mobile, and hides synthetic email', async ({ browser }) => {
      test.setTimeout(600_000);
      const mobile = `97${String(Date.now()).slice(-8)}`;
      // A name may be written in any script: only an empty one is refused.
      const name = 'અલી';
      const synthEmail = `mobile-${mobile}@phone.restaurant.local`;
      const owner = await person(browser, 'team', 'owner');
      const page = owner.page;
      const contexts: BrowserContext[] = [owner.context];
      try {
        await page.goto('/admin/staff');
        await expect(page.getByTestId('invite')).toBeVisible(SLOW);
        await page.getByTestId('invite').click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Name').fill(name);
        await dialog.getByLabel(/Mobile number/i).fill(mobile);
        await chooseOption(dialog, 'invite-role', 'kitchen');
        await dialog.getByTestId('invite-submit').click();

        const share = page.getByTestId('credentials-dialog');
        await expect(share).toBeVisible(SLOW);
        await expect(page.getByTestId('credentials-id')).toHaveText(mobile);
        await expect(page.getByTestId('credentials-mobile')).toHaveCount(0);
        await page.getByTestId('credentials-toggle').click();
        await expect(page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'true');
        const expectedTemp = (await page.getByTestId('credentials-password').innerText()).trim();
        expect(expectedTemp).toHaveLength(12);
        await page.getByTestId('credentials-done').click();
        await expect(share).toBeHidden();

        const staffCtx = await browser.newContext();
        contexts.push(staffCtx);
        const staffPage = await staffCtx.newPage();
        await staffPage.goto('/admin/login');
        await staffPage.getByLabel(/^email/i).fill(mobile);
        await staffPage.getByLabel('Password', { exact: true }).fill(expectedTemp);
        await staffPage.getByTestId('sign-in-submit').click();
        await staffPage.waitForURL(/\/admin\/set-password\?first=1/, SLOW);

        const leadText = await staffPage.getByTestId('set-password-lead').innerText();
        expect(leadText).toContain(mobile);
        expect(leadText).not.toContain('phone.restaurant.local');

        const newPassword = `Staff-${mobile.slice(-4)}-Pw9!`;
        await staffPage.getByLabel('New password', { exact: true }).fill(newPassword);
        await staffPage.getByLabel('Confirm password', { exact: true }).fill(newPassword);
        await staffPage.getByTestId('set-password-submit').click();
        await staffPage.waitForURL('**/kitchen', SLOW);

        await staffPage.reload();
        await staffPage.waitForURL('**/kitchen', SLOW);
        await expect(staffPage.getByTestId('sign-out')).toBeVisible(SLOW);
        await staffPage.getByTestId('sign-out').click();
        await staffPage.waitForURL('**/admin/login', SLOW);
        await staffPage.getByLabel(/^email/i).fill(mobile);
        await staffPage.getByLabel('Password', { exact: true }).fill(newPassword);
        await staffPage.getByTestId('sign-in-submit').click();
        await staffPage.waitForURL('**/kitchen', SLOW);

        // Owner resets mobile-only staff password and verifies mobile sign-in with the reissued password.
        const row = memberRow(page, mobile);
        await expect(row).toContainText(name);
        await row.getByTestId('staff-reset').click();
        await page.getByTestId('reset-confirm').click();
        await expect(page.getByTestId('credentials-dialog')).toContainText('New password for ' + name, SLOW);
        await expect(page.getByTestId('credentials-id')).toHaveText(mobile);
        await page.getByTestId('credentials-toggle').click();
        const resetMobilePw = (await page.getByTestId('credentials-password').innerText()).trim();
        expect(resetMobilePw).toHaveLength(12);
        await page.getByTestId('credentials-done').click();

        const resetCtx = await browser.newContext();
        contexts.push(resetCtx);
        const resetPage = await resetCtx.newPage();
        await resetPage.goto('/admin/login');
        await resetPage.getByLabel(/^email/i).fill(mobile);
        await resetPage.getByLabel('Password', { exact: true }).fill(resetMobilePw);
        await resetPage.getByTestId('sign-in-submit').click();
        await resetPage.waitForURL(/\/admin\/set-password\?first=1/, SLOW);
      } finally {
        for (const context of contexts) await context.close().catch(() => undefined);
        await deleteAccount(synthEmail);
      }
    });

    test('a person another restaurant added who has not yet chosen a password cannot be added to a second restaurant, until they have', async ({ browser }) => {
      // The mobile number is only typed in by whoever adds the person, never verified. Restaurant B (team) knows the temporary password until
      // the person has signed in and chosen their own, so restaurant C (team2) is refused: it would otherwise share an account with B.
      test.setTimeout(600_000);
      const mobile = `94${String(Date.now()).slice(-8)}`;
      const name = `Claim Probe ${Date.now().toString(36)}`;
      const synthEmail = `mobile-${mobile}@phone.restaurant.local`;
      const restaurantB = await person(browser, 'team', 'owner');
      const restaurantC = await person(browser, TEAM2, 'owner');
      const contexts: BrowserContext[] = [restaurantB.context, restaurantC.context];
      /** Invites the person from one restaurant's team screen and returns the invite dialog and the server's answer. */
      const inviteFrom = async (page: Page) => {
        await page.goto('/admin/staff');
        await expect(page.getByTestId('invite')).toBeVisible(SLOW);
        await page.getByTestId('invite').click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Name').fill(name);
        await dialog.getByLabel(/Mobile number/i).fill(mobile);
        await chooseOption(dialog, 'invite-role', 'kitchen');
        const answer = page.waitForResponse((response) => response.url().includes('/api/admin/staff/invite'));
        await dialog.getByTestId('invite-submit').click();
        return { dialog, response: await answer };
      };
      try {
        // B invites a new number: an ID and a random temporary password come back.
        const first = await inviteFrom(restaurantB.page);
        expect(first.response.status()).toBe(200);
        await expect(restaurantB.page.getByTestId('credentials-dialog')).toBeVisible(SLOW);
        await expect(restaurantB.page.getByTestId('credentials-id')).toHaveText(mobile);
        await restaurantB.page.getByTestId('credentials-toggle').click();
        await expect(restaurantB.page.getByTestId('credentials-password')).toHaveAttribute('data-visible', 'true');
        const temporary = (await restaurantB.page.getByTestId('credentials-password').innerText()).trim();
        expect(temporary).toHaveLength(12);
        await restaurantB.page.getByTestId('credentials-done').click();

        // C invites the SAME number: refused with the friendly sentence, and no password is shown.
        const refused = await inviteFrom(restaurantC.page);
        expect(refused.response.status()).toBe(409);
        expect(await refused.response.json()).toEqual({ error: 'account-pending' });
        await expect(refused.dialog.getByRole('alert')).toContainText(/already added by another restaurant/i, SLOW);
        await expect(restaurantC.page.getByTestId('credentials-dialog')).toHaveCount(0);
        await restaurantC.page.keyboard.press('Escape');
        await expect(refused.dialog).toBeHidden();

        // The person signs in with B's temporary password and chooses their own.
        const phoneCtx = await browser.newContext();
        contexts.push(phoneCtx);
        const phone = await phoneCtx.newPage();
        await phone.goto('/admin/login');
        await phone.getByLabel(/^email/i).fill(mobile);
        await phone.getByLabel('Password', { exact: true }).fill(temporary);
        await phone.getByTestId('sign-in-submit').click();
        await phone.waitForURL(/\/admin\/set-password\?first=1/, SLOW);
        const chosen = `Claim-${mobile.slice(-4)}-Pw9!`;
        await phone.getByLabel('New password', { exact: true }).fill(chosen);
        await phone.getByLabel('Confirm password', { exact: true }).fill(chosen);
        await phone.getByTestId('set-password-submit').click();
        await phone.waitForURL('**/kitchen', SLOW);

        // Now C can add them: they have a password of their own, so nothing is handed over, only the "already has an account" note.
        const second = await inviteFrom(restaurantC.page);
        expect(second.response.status()).toBe(200);
        const share = restaurantC.page.getByTestId('credentials-dialog');
        await expect(share).toBeVisible(SLOW);
        await expect(share.getByTestId('existing-account-note')).toContainText(/already has an account/i);
        await expect(share.getByTestId('credentials-password')).toHaveCount(0);
        await restaurantC.page.getByTestId('credentials-done').click();
        await expect(memberRow(restaurantC.page, mobile)).toContainText(name);
      } finally {
        for (const context of contexts) await context.close().catch(() => undefined);
        // Deleting the account takes its membership of both restaurants with it.
        await deleteAccount(synthEmail);
      }
    });

    test('a manager cannot invite an owner or reset an owner’s password, and the server holds the line', async ({ browser }) => {
      const manager = await person(browser, 'team', 'manager');
      const page = manager.page;
      try {
        await page.goto('/admin/staff');
        await expect(page.getByTestId('invite')).toBeVisible(SLOW);

        // The role list has no Owner, and the owner's row explains why it cannot be touched.
        await page.getByTestId('invite').click();
        await expect((await openSelect(page.getByRole('dialog'), 'invite-role')).getByRole('option')).toHaveText([/^Manager/, /^Kitchen/, /^Waiter/]);
        await closeSelect(page);
        await page.keyboard.press('Escape');
        const owner = memberRow(page, tenantEmail('team', 'owner'));
        await expect(owner.getByTestId('staff-note')).toContainText("Only an owner can change an owner's role or status");
        await expect(owner.getByTestId('staff-role')).toBeDisabled();
        await expect(owner.getByRole('switch', { name: 'Active' })).toBeDisabled();
        await expect(owner.getByTestId('staff-reset')).toHaveCount(0);
        // Someone else on the team can have their password reset; the manager's own row cannot.
        await expect(memberRow(page, tenantEmail('team', 'kitchen')).getByTestId('staff-reset')).toBeVisible();
        await expect(memberRow(page, tenantEmail('team', 'manager')).getByTestId('staff-reset')).toHaveCount(0);

        // Even a request made by hand is refused, with the stable code the screens translate.
        const ownerId = (await owner.getAttribute('data-testid'))!.replace('staff-', '');
        const restaurantId = tenantId('team');
        const reset = await callRoute(page, '/api/admin/staff/reset-password', { restaurantId, memberId: ownerId });
        expect(reset).toEqual({ status: 403, json: { error: 'manager-cannot-change-owner' } });
        const invite = await callRoute(page, '/api/admin/staff/invite', {
          restaurantId,
          name: 'Not allowed',
          mobile: '9876543291',
          email: `owner-try-${Date.now().toString(36)}@e2e-team.test`,
          role: 'owner',
        });
        expect(invite).toEqual({ status: 403, json: { error: 'manager-cannot-change-owner' } });
      } finally {
        await manager.context.close();
      }

      // Nobody signed in gets nothing; a cook, who is signed in, is refused too.
      const visitor = await (await browser.newContext()).newPage();
      try {
        await visitor.goto('/admin/login');
        const stranger = await callRoute(visitor, '/api/admin/staff/invite', { restaurantId: tenantId('team'), name: 'No one', mobile: '9876543292', email: 'no-one@e2e-team.test', role: 'waiter' });
        expect(stranger).toEqual({ status: 401, json: { error: 'unauthorized' } });
      } finally {
        await visitor.context().close();
      }
      const cook = await person(browser, 'team', 'kitchen');
      try {
        await cook.page.goto('/kitchen');
        const refused = await callRoute(cook.page, '/api/admin/staff/invite', { restaurantId: tenantId('team'), name: 'Not a manager', mobile: '9876543293', email: 'cook-try@e2e-team.test', role: 'waiter' });
        expect(refused).toEqual({ status: 403, json: { error: 'forbidden' } });
      } finally {
        await cook.context.close();
      }
    });

    test('the last owner cannot be demoted, even when the screen is out of date', async ({ browser }) => {
      const owner = await person(browser, 'team', 'owner');
      // A second browser of the same owner: it makes this screen out of date, the way another person's change would.
      const elsewhere = await person(browser, 'team', 'owner');
      const page = owner.page;
      try {
        await page.goto('/admin/staff');
        const row = memberRow(page, tenantEmail('team', 'owner'));
        await expect(row).toBeVisible(SLOW);
        await expect(row.getByTestId('staff-note')).toContainText('last active owner');
        await expect(row.getByTestId('staff-role')).toBeDisabled();
        await expect(row.getByRole('switch', { name: 'Active' })).toBeDisabled();
        // No link for yourself either.
        await expect(row.getByTestId('staff-reset')).toHaveCount(0);

        // The role list is a dropdown the page keeps shut while it is disabled, so it cannot be forced open from outside. Instead,
        // a second owner turns the control on (the rule steps aside for roles while another owner remains)...
        const manager = memberRow(page, tenantEmail('team', 'manager'));
        await chooseOption(manager, 'staff-role', 'owner');
        await expect(manager.getByTestId('staff-role')).toHaveAttribute('data-value', 'owner', SLOW);
        await expect(row.getByTestId('staff-role')).toBeEnabled(SLOW);

        // ...and behind this screen's back that second owner is demoted again (this restores the restaurant as it was found).
        await elsewhere.page.goto('/admin/staff');
        const managerElsewhere = memberRow(elsewhere.page, tenantEmail('team', 'manager'));
        await expect(managerElsewhere.getByTestId('staff-role')).toHaveAttribute('data-value', 'owner', SLOW);
        await chooseOption(managerElsewhere, 'staff-role', 'manager');
        await expect(managerElsewhere.getByTestId('staff-role')).toHaveAttribute('data-value', 'manager', SLOW);

        // The screen still shows the control on: the database still says no, and says why.
        await expect(row.getByTestId('staff-role')).toBeEnabled();
        await chooseOption(row, 'staff-role', 'manager');
        await expect(page.getByTestId('staff-error')).toContainText('last active owner', SLOW);
        await page.reload();
        await expect(memberRow(page, tenantEmail('team', 'owner')).getByTestId('staff-role')).toHaveAttribute('data-value', 'owner', SLOW);
      } finally {
        await elsewhere.context.close().catch(() => undefined);
        await owner.context.close().catch(() => undefined);
      }
    });

    test('the dashboard is exact: a guest order moves today\'s orders and revenue by that order, and it shows in recent orders', async ({ browser }) => {
      const owner = await person(browser, 'team', 'owner');
      const page = owner.page;
      const guestContext = await browser.newContext();
      try {
        await page.goto('/admin');
        await expect(page.getByTestId('stat-orders-value')).toBeVisible(SLOW);
        const before = { orders: whole(await page.getByTestId('stat-orders-value').innerText()), revenue: whole(await page.getByTestId('stat-revenue-value').innerText()) };

        const guest = await guestContext.newPage();
        await openGuestMenu(guest, 'team', 2);
        await dishCard(guest, 'Paneer Tikka').getByTestId('add').click();
        await guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).first().click();
        await guest.waitForURL('**/cart');
        const total = whole((await guest.getByTestId('total').innerText()).split('.')[0]);
        await guest.getByTestId('place-order').click();
        await guest.waitForURL('**/success?order=*', { timeout: 60_000 });
        const number = (((await guest.getByTestId('order-number').textContent()) ?? '').match(/\d+/) ?? [''])[0];

        await page.reload();
        await expect(page.getByTestId('stat-orders-value')).toHaveText(String(before.orders + 1), SLOW);
        const revenue = whole(await page.getByTestId('stat-revenue-value').innerText());
        // Each side is rounded to whole rupees, so the difference may be off by one rupee and no more.
        expect(Math.abs(revenue - before.revenue - total)).toBeLessThanOrEqual(1);
        const recent = page.getByTestId('recent-orders').getByTestId('order-' + number);
        await expect(recent).toBeVisible();
        await expect(recent.getByTestId('status-chip')).toHaveAttribute('data-status', 'pending');
        await expect(recent).toContainText('Paneer Tikka');
        await expect(recent).toContainText(/Today, /);
        await expect(page.getByTestId('stat-active-value')).not.toHaveText('0');
        // Seven bars, the last one today.
        await expect(page.getByTestId('revenue-chart').locator('[data-testid^="bar-"]')).toHaveCount(7);
      } finally {
        await guestContext.close();
        await owner.context.close();
      }
    });

    test('a changed time zone and the table-secret switch are saved, and guests are held to them; rotating a code retires the old printout', async ({ browser }) => {
      const owner = await person(browser, 'team', 'owner');
      const page = owner.page;
      const guestContext = await browser.newContext();
      const guest = await guestContext.newPage();
      const switchName = 'Require the secret in table QR links';
      const openedMenu = async (url: string) => {
        await guest.goto(url);
        await guest.waitForURL('**/r/e2e-team/menu', { timeout: 60_000 });
      };
      try {
        await page.goto('/admin/tables');
        await expect(page.getByTestId('table-card-3').getByTestId('qr').locator('svg')).toBeVisible(SLOW);
        const printed = await page.getByTestId('table-card-3').getByTestId('qr-url').innerText();
        expect(printed).toMatch(/\/r\/e2e-team\?menu=v2&table=3&t=[a-z0-9]{6,}$/);
        const printedPath = local(printed);
        const token = printedPath.split('&t=')[1];

        // 1. The switch is off to begin with: the plain number opens the table.
        await page.goto('/admin/settings?section=security');
        await expect(page.getByTestId('timezone')).toBeVisible(SLOW);
        await expect(page.getByRole('switch', { name: switchName })).not.toBeChecked();
        const original = (await page.getByTestId('timezone').getAttribute('data-value')) ?? '';
        await openedMenu('/r/e2e-team?table=3');

        // 2. Turn it on, and move the clock to London.
        await chooseOption(page, 'timezone', 'Europe/London');
        await page.getByRole('switch', { name: switchName }).click();
        await page.getByTestId('save-settings').click();
        await expect(page.getByTestId('venue-toast')).toContainText('Settings saved', SLOW);
        await page.reload();
        await expect(page.getByTestId('timezone')).toHaveAttribute('data-value', 'Europe/London', SLOW);
        await expect(page.getByRole('switch', { name: switchName })).toBeChecked();

        // 3. A guest who types the number is turned away; the printed code, with its secret, still works.
        await guest.goto('/r/e2e-team?table=3');
        await expect(guest.getByTestId('not-found-ticket')).toBeVisible({ timeout: 60_000 });
        await openedMenu(printedPath);
        // The dashboard still loads for the new zone.
        await page.goto('/admin');
        await expect(page.getByTestId('stat-orders-value')).toBeVisible(SLOW);

        // 4. Rotate the code: the old printout is turned away at once, the new one opens the table.
        await page.goto('/admin/tables');
        const card = page.getByTestId('table-card-3');
        await expect(card.getByTestId('qr').locator('svg')).toBeVisible(SLOW);
        await card.getByRole('button', { name: 'Rotate code for Table 3' }).click();
        await page.getByTestId('rotate-confirm').click();
        await expect(page.getByTestId('venue-toast')).toContainText('New code made for Table 3', SLOW);
        await expect.poll(() => card.getByTestId('qr-url').innerText()).not.toContain('t=' + token);
        const fresh = local(await card.getByTestId('qr-url').innerText());
        expect(fresh).toContain('?menu=v2&table=3&t=');
        await guest.goto(printedPath);
        await expect(guest.getByTestId('not-found-ticket')).toBeVisible({ timeout: 60_000 });
        await openedMenu(fresh);

        // 5. Put the restaurant back: the plain number works again, and the zone is the one it started with.
        await page.goto('/admin/settings?section=security');
        await expect(page.getByTestId('timezone')).toHaveAttribute('data-value', 'Europe/London', SLOW);
        await chooseOption(page, 'timezone', original);
        await page.getByRole('switch', { name: switchName }).click();
        await page.getByTestId('save-settings').click();
        await expect(page.getByTestId('venue-toast')).toContainText('Settings saved', SLOW);
        await openedMenu('/r/e2e-team?table=3');
      } finally {
        await guestContext.close();
        await owner.context.close();
      }
    });

    test('adding and deleting a live table removes its card and invalidates its QR code', async ({ browser }) => {
      const owner = await person(browser, 'team', 'owner');
      const page = owner.page;
      const guestContext = await browser.newContext();
      const guest = await guestContext.newPage();
      try {
        await page.goto('/admin/tables');
        await expect(page.getByTestId('add-table')).toBeVisible(SLOW);
        await expect(page.getByTestId('table-card-0').getByTestId('delete-table')).toHaveCount(0);

        const existingNumbers = await page
          .locator('[data-testid^="table-card-"]')
          .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-testid')?.replace('table-card-', '') ?? 0)));
        const nextNumber = Math.max(...existingNumbers) + 1;

        await page.getByTestId('add-table').click();
        const addedCard = page.getByTestId(`table-card-${nextNumber}`);
        await expect(addedCard).toBeVisible(SLOW);
        await expect(addedCard.getByTestId('qr').locator('svg')).toBeVisible(SLOW);
        const qrPath = local(await addedCard.getByTestId('qr-url').innerText());

        await guest.goto(qrPath);
        await guest.waitForURL('**/r/e2e-team/menu', { timeout: 60_000 });

        await addedCard.getByTestId('delete-table').click();
        await expect(page.getByTestId('delete-dialog')).toBeVisible();
        await page.getByTestId('delete-confirm').click();
        await expect(page.getByTestId('venue-toast')).toContainText(`Table ${nextNumber} deleted`, SLOW);
        await expect(addedCard).toHaveCount(0);

        await page.reload();
        await expect(page.getByTestId(`table-card-${nextNumber}`)).toHaveCount(0);

        await guest.goto(qrPath);
        await expect(guest.getByTestId('not-found-ticket')).toBeVisible({ timeout: 60_000 });
      } finally {
        await guestContext.close();
        await owner.context.close();
      }
    });
  });

  // ── Looking only: every window size ──────────────────────────────────────────────────────────────────────────────────

  test('a restaurant with no orders says so; a failed load can be retried', async ({ browser }) => {
    // owner@e2e-team2.test works for e2e-team2 (as owner) and e2e-team (as manager); the owner role is the default, and team2 has no orders.
    const chain = await person(browser, TEAM2, 'owner');
    const page = chain.page;
    try {
      await page.goto('/admin');
      await expect(page.getByTestId('stat-orders-value')).toHaveText('0', SLOW);
      await expect(page.getByTestId('stat-revenue-value')).toHaveText('₹0');
      await expect(page.getByTestId('stat-average-value')).toHaveText('₹0');
      await expect(page.getByTestId('stat-orders-note')).toHaveText('Nothing yesterday to compare');
      await expect(page.getByTestId('revenue-chart')).toContainText('No sales in the last 7 days');
      await expect(page.getByTestId('orders-empty')).toContainText('No orders yet');

      // The dashboard asks the database; when that fails the page says so and offers a retry that works.
      await page.route('**/rest/v1/rpc/admin_overview', (route) => route.abort());
      await page.reload();
      await expect(page.getByTestId('load-failed')).toBeVisible(SLOW);
      await expect(page.getByTestId('load-failed')).toContainText("We couldn't load this page");
      await page.unroute('**/rest/v1/rpc/admin_overview');
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(page.getByTestId('stat-orders-value')).toHaveText('0', SLOW);
    } finally {
      await chain.context.close();
    }
  });

  test('a person with two restaurants can switch between them, from the keyboard, and the choice is kept', async ({ browser }, testInfo) => {
    const chain = await person(browser, TEAM2, 'owner');
    const page = chain.page;
    try {
      await page.goto('/admin/settings');
      await expect(guestLinkOf(page)).toHaveValue(/\/r\/e2e-team2$/, SLOW);

      const switcher = page.getByTestId('restaurant-switcher');
      await expect(switcher).toBeVisible();
      await expect(switcher).toHaveAccessibleName('E2E Team2, Owner. Switch restaurant');
      const box = (await switcher.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      await expectNoHorizontalOverflow(page);

      // Open it with the keyboard: the restaurants, the current one marked in words and by shape.
      await switcher.focus();
      await page.keyboard.press('Enter');
      const menu = page.getByRole('menu', { name: 'Your restaurants' });
      await expect(menu).toBeVisible();
      const items = menu.getByRole('menuitem');
      await expect(items).toHaveCount(2);
      await expect(items.nth(0)).toContainText('E2E Team2 · Owner (current)');
      await expect(items.nth(1)).toContainText('E2E Team · Manager');
      await expect(switcher).toHaveAttribute('aria-expanded', 'true');
      // The menu grows in as it opens; measure once it has settled.
      await expect.poll(async () => (await items.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await settle(page);
      expect(await smallTouchTargets(page)).toEqual([]);
      expect(await seriousViolations(page), 'axe with the menu open').toEqual([]);
      const menuBox = (await menu.boundingBox())!;
      const viewport = page.viewportSize()!;
      expect(menuBox.x).toBeGreaterThanOrEqual(0);
      expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width);

      // Escape closes it and gives focus back to the button.
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(switcher).toBeFocused();
      await expect(switcher).toHaveAttribute('aria-expanded', 'false');

      // Open it again and pick the other restaurant with the arrow keys.
      await page.keyboard.press('Enter');
      await expect(menu).toBeVisible();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(guestLinkOf(page)).toHaveValue(/\/r\/e2e-team$/, SLOW);
      await expect(page.getByTestId('restaurant-switcher')).toHaveAccessibleName('E2E Team, Manager. Switch restaurant');

      // It is remembered across a reload, and the role is the manager's there: no Owner among the roles to invite.
      await page.reload();
      await expect(guestLinkOf(page)).toHaveValue(/\/r\/e2e-team$/, SLOW);
      await page.goto('/admin/staff');
      await page.getByTestId('invite').click();
      await expect((await openSelect(page.getByRole('dialog'), 'invite-role')).getByRole('option')).toHaveText([/^Manager/, /^Kitchen/, /^Waiter/]);
      await closeSelect(page);
      await page.keyboard.press('Escape');

      // And back again, by pointer.
      await page.getByTestId('restaurant-switcher').click();
      await page.getByRole('menuitem', { name: /E2E Team2/ }).click();
      await page.goto('/admin/settings');
      await expect(guestLinkOf(page)).toHaveValue(/\/r\/e2e-team2$/, SLOW);
      if (process.env.PW_SHOTS) {
        await settle(page);
        await page.getByTestId('restaurant-switcher').click();
        await page.screenshot({ path: `test-results-team/shots/switcher-${testInfo.project.name}.png` });
      }
    } finally {
      await chain.context.close();
    }
  });

  test('a person with one restaurant sees no switcher', async ({ browser }) => {
    const solo = await person(browser, 'team', 'manager');
    try {
      await solo.page.goto('/admin');
      await expect(solo.page.getByTestId('admin-shell')).toBeVisible(SLOW);
      await expect(solo.page.getByTestId('admin-shell')).toBeVisible();
      await expect(solo.page.getByTestId('restaurant-switcher')).toHaveCount(0);
    } finally {
      await solo.context.close();
    }
  });

  // Every live screen of this area, in each language and both themes. One sign-in per window size is reused by all of them.
  test.describe('the screens hold up on live data', () => {
    const state = (projectName: string) => path.join('test-results-team', `state-team-owner-${projectName}.json`);

    test.beforeAll(async ({ browser }, info) => {
      fs.mkdirSync('test-results-team', { recursive: true });
      const owner = await person(browser, 'team', 'owner');
      await owner.context.storageState({ path: state(info.project.name) });
      await owner.context.close();
    });

    const SCREENS = [
      { name: 'overview', path: '/admin', ready: (page: Page) => expect(page.getByTestId('stat-orders-value')).toBeVisible(SLOW) },
      { name: 'tables', path: '/admin/tables', ready: (page: Page) => expect(page.getByTestId('table-card-5').getByTestId('qr').locator('svg')).toBeVisible(SLOW) },
      { name: 'staff', path: '/admin/staff', ready: (page: Page) => expect(memberRow(page, tenantEmail('team', 'waiter'))).toBeVisible(SLOW) },
      { name: 'settings', path: '/admin/settings', ready: (page: Page) => expect(page.getByTestId('settings-nav')).toBeVisible(SLOW) },
    ];

    for (const screen of SCREENS) {
      for (const lang of LANGUAGES) {
        test(`${screen.name} in ${lang}: no overflow, 44px targets, no errors, accessible in light and dark`, async ({ browser }, info) => {
          const context = await browser.newContext({ storageState: state(info.project.name) });
          const page = await context.newPage();
          const errors = watchErrors(page);
          try {
            for (const appearance of ['light', 'dark'] as const) {
              await setTheme(page, { appearance });
              await page.goto(`${screen.path}?lang=${lang}`);
              await expect(page.locator('html')).toHaveAttribute('lang', lang);
              await expect(page.getByTestId('admin-shell')).toBeVisible(SLOW);
              await screen.ready(page);
              await waitForMode(page, appearance);
              await settle(page);

              await expectNoHorizontalOverflow(page);
              const small = (await smallTouchTargets(page)).filter((c) => !(screen.name === 'settings' && c.tag === 'input' && c.w === 1 && c.h === 1));
              expect(small, `controls under 44px (${appearance})`).toEqual([]);
              expect(await seriousViolations(page), `axe serious or critical (${appearance})`).toEqual([]);
            }
            expect(errors).toEqual([]);
          } finally {
            await context.close();
          }
        });
      }
    }

    test('the password page looks right for a signed-in person, in every language and both themes', async ({ browser }, info) => {
      const context = await browser.newContext({ storageState: state(info.project.name) });
      const page = await context.newPage();
      const errors = watchErrors(page);
      try {
        for (const lang of LANGUAGES) {
          for (const appearance of ['light', 'dark'] as const) {
            await setTheme(page, { appearance });
            await page.goto(`/admin/set-password?lang=${lang}`);
            await expect(page.locator('html')).toHaveAttribute('lang', lang);
            await expect(page.getByTestId('set-password-form')).toBeVisible(SLOW);
            await waitForMode(page, appearance);
            await settle(page);
            // The form is the page: nothing from the admin frame is around it.
            await expect(page.getByTestId('admin-shell')).toHaveCount(0);
            // Nothing typed yet: the checks say what is still needed, and a wrong attempt shows the field errors.
            await expect(page.getByTestId('check-length')).toHaveAttribute('data-met', 'false');
            await page.getByTestId('set-password-submit').click();
            await expect(page.getByTestId('password-checks')).toBeVisible();
            await expectNoHorizontalOverflow(page);
            expect(await smallTouchTargets(page), `controls under 44px (${lang}, ${appearance})`).toEqual([]);
            expect(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze().then((r) => r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)), `axe (${lang}, ${appearance})`).toEqual([]);
          }
        }
        expect(errors).toEqual([]);
        if (process.env.PW_SHOTS) {
          fs.mkdirSync('test-results-team/shots', { recursive: true });
          await page.screenshot({ path: `test-results-team/shots/set-password-${info.project.name}.png` });
        }
      } finally {
        await context.close();
      }
    });

    test('the password page sends a visitor with no session to sign in', async ({ browser }) => {
      // A page with no cookies: the route guard turns it away before the page is served.
      const context = await browser.newContext();
      const page = await context.newPage();
      try {
        await page.goto('/admin/set-password');
        await page.waitForURL(/\/admin\/login\?next=%2Fadmin%2Fset-password/, SLOW);
      } finally {
        await context.close();
      }
    });
  });
});
