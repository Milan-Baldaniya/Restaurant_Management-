// The company portal's Leads inbox in a real browser, against the real Supabase project. A call-back request is made the way the website's route
// makes it (the database function, with the service key), then company staff find it by search, see its number and its call and WhatsApp links,
// and move it to "contacted" from its card; a restaurant owner is turned away. The one lead it makes carries a random tag in its name and
// restaurant, and its row is deleted at the end. Needs the e2e fixtures (the company account and the live restaurant's owner): node scripts/tenants.mjs e2e-setup live platform
//
//   PW_PORT=3160 npx playwright test tests/e2e/platform-leads.spec.ts --project=laptop --project=mobile --project=tablet
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { leadGreeting } from '../../src/lib/leads';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, tenantEmail } from './helpers/live';
import { chooseOption } from './helpers/select';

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
  await page.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });
}

/** A restaurant owner signs in at the back-office form. It posts nothing until the page has loaded, so wait for the form's own handler (the shared helper clicks at once, which a slow phone run loses). */
async function signInOwner(page: Page) {
  await page.goto('/admin/login', { waitUntil: 'networkidle' });
  await page.getByLabel(/^email/i).fill(tenantEmail('live', 'owner'));
  await page.getByLabel('Password', { exact: true }).fill(livePassword());
  await page.getByTestId('sign-in-submit').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/admin/login'), { timeout: 45_000 });
}

// Letters only: a search also looks for its digits inside phone numbers, so a tag with digits in it would find other people's leads.
const letters = (count: number) => Array.from({ length: count }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]).join('');

test.describe('company portal: leads', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.setTimeout(180_000);

  test('a call-back request reaches the inbox, shows its number with call and WhatsApp links, and moves to Contacted; an owner is turned away', async ({ browser }) => {
    const e = env();
    const db = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const tag = letters(12);
    const name = `E2E Lead ${tag}`;
    const mobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
    const grouped = `${mobile.slice(0, 5)} ${mobile.slice(5)}`;
    let leadId: string | null = null;
    const staff = await browser.newContext();
    const owner = await browser.newContext();
    try {
      const made = await db.rpc('operator_lead_submit', {
        p_payload: { name, restaurant: `E2E Dhaba ${tag}`, city: 'Surat', mobile, consent: true, consentVersion: 'e2e', source: 'callback-form', locale: 'hi-Latn' },
        p_ip_hash: `e2e-${tag}`,
      });
      if (made.error) throw new Error(made.error.message);
      const result = made.data as { id: string; duplicate: boolean };
      // A number that is already open would have merged into someone else's lead, which this test must never touch or delete.
      expect(result.duplicate, 'a fresh number makes a new lead').toBe(false);
      leadId = result.id;

      const page = await staff.newPage();
      await signInPortal(page, OPS);
      await page.goto('/platform/leads');
      await expect(page.getByTestId('leads-filter-status')).toHaveAttribute('data-value', 'open', { timeout: 60_000 });
      await expect(page.getByTestId('stat-lead-stat-new-value')).not.toHaveText('0');

      // Search by the tag: exactly one card, new, with the number grouped the way it is read out.
      await page.getByTestId('leads-search').locator('input').fill(tag);
      const cards = page.getByTestId('lead-card');
      await expect(cards).toHaveCount(1, { timeout: 60_000 });
      await expect(page.getByTestId('leads-count')).toHaveText('Showing 1 of 1');
      const card = cards.first();
      await expect(card).toHaveAttribute('data-status', 'new');
      await expect(card.getByTestId('lead-name')).toHaveText(name);
      await expect(card).toContainText(`E2E Dhaba ${tag}, Surat`);
      await expect(card.getByTestId('lead-phone')).toHaveText(grouped);
      await expect(card.getByTestId('lead-repeat')).toHaveCount(0);

      // Nothing is wider than its box (the portal's content area clips sideways overflow, so look at it and at the card, not just the page),
      // and every control of the card is a finger-sized target.
      const extra = await page.evaluate(() => {
        const over = (el: Element | null) => (el ? el.scrollWidth - el.clientWidth : 0);
        return { page: over(document.documentElement), main: over(document.getElementById('platform-main')), card: over(document.querySelector('[data-testid="lead-card"]')) };
      });
      for (const [what, px] of Object.entries(extra)) expect(px, `the ${what} is wider than its box by ${px}px`).toBeLessThanOrEqual(0);
      for (const id of ['lead-call', 'lead-whatsapp', 'lead-status', 'lead-notes-edit']) {
        const box = await card.getByTestId(id).boundingBox();
        expect(Math.round(box?.height ?? 0), `${id} is at least 44px tall`).toBeGreaterThanOrEqual(44);
        expect(Math.round(box?.width ?? 0), `${id} is at least 44px wide`).toBeGreaterThanOrEqual(44);
      }

      // The two ways to reach the person: a dial link and a WhatsApp chat that opens with the company's greeting, in a new tab.
      await expect(card.getByTestId('lead-call')).toHaveAttribute('href', `tel:+91${mobile}`);
      const chat = card.getByTestId('lead-whatsapp');
      await expect(chat).toHaveAttribute('href', `https://wa.me/91${mobile}?text=${encodeURIComponent(leadGreeting(name))}`);
      await expect(chat).toHaveAttribute('target', '_blank');
      await expect(chat).toHaveAttribute('rel', 'noopener noreferrer');

      // The status control saves at once: the card, the stored row and the summary all move to "contacted".
      await chooseOption(card, 'lead-status', 'contacted');
      await expect(card).toHaveAttribute('data-status', 'contacted', { timeout: 30_000 });
      await expect(card.getByTestId('lead-status')).toHaveAttribute('data-value', 'contacted');
      await expect(page.getByTestId('venue-toast')).toContainText('Contacted');
      await expect(page.getByTestId('stat-lead-stat-contacted-value')).not.toHaveText('0');
      const saved = await db.from('platform_leads').select('status, contacted_at').eq('id', leadId).single();
      expect(saved.error).toBeNull();
      expect(saved.data?.status).toBe('contacted');
      expect(saved.data?.contacted_at).not.toBeNull();

      // A restaurant owner who types the address is told the account is not part of the company team, and never sees a lead.
      const ownerPage = await owner.newPage();
      await signInOwner(ownerPage);
      await ownerPage.goto('/platform/leads');
      await expect(ownerPage.getByTestId('platform-no-access')).toBeVisible({ timeout: 45_000 });
      await expect(ownerPage.getByTestId('leads-list')).toHaveCount(0);
      await expect(ownerPage.getByTestId('lead-card')).toHaveCount(0);
      // The database refuses the owner's own session as well (the page's list goes straight to it).
      const asOwner = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const signedIn = await asOwner.auth.signInWithPassword({ email: tenantEmail('live', 'owner'), password: livePassword() });
      expect(signedIn.error).toBeNull();
      const listed = await asOwner.rpc('platform_leads', { p_filters: {} });
      expect(listed.data).toBeNull();
      expect(listed.error?.message).toBe('forbidden');
    } finally {
      if (leadId) await db.from('platform_leads').delete().eq('id', leadId);
      await staff.close();
      await owner.close();
    }
  });
});
