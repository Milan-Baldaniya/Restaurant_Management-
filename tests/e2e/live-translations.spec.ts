// The company portal's Translations page, in a real browser against the real Supabase project: the shared translation memory that company staff
// check and correct. It signs in as the company test account (node scripts/tenants.mjs e2e-setup platform) and works ONLY on entries of its own:
// every one has a unique tag in its original text, nothing else is edited or deleted (the starter entries are only read), and all of it is
// removed again at the end. A restaurant owner (owner@e2e-cafe.test) is also tried, to see that the page and its route stay shut.
//
//   PW_PORT=3160 npx playwright test tests/e2e/live-translations.spec.ts --project=laptop
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, request as apiRequest, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { expectNoHorizontalOverflow, seriousViolations, settle, smallTouchTargets } from './helpers/app';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, signInLive, type Tenant } from './helpers/live';
import { chooseOption } from './helpers/select';

const OPS = 'ops@e2e-platform.test';
const CAFE = 'cafe' as Tenant;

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

// Letters only: a number in an entry's original text must be kept by its translation, so the tag must not add any.
const tag = Array.from(String(Date.now()))
  .map((digit) => 'abcdefghij'[Number(digit)])
  .join('');

const CHAAT = { source: `Test chaat ${tag}`, hindi: `टेस्ट चाट ${tag}` };
const SAMOSA = { source: `Test samosa ${tag}`, hindi: `टेस्ट समोसा ${tag}`, corrected: `टेस्ट समोसा सही ${tag}` };
const DHOKLA = { source: `Test dhokla ${tag}`, gujarati: `ટેસ્ટ ઢોકળા ${tag}` };
const COMBO = { source: `Test combo 5 pieces ${tag}` };

const key = (text: string) => text.toLowerCase();

let db: SupabaseClient;
let ops: BrowserContext;
let page: Page;

/** The entry as the database holds it, found by its original text. */
async function stored(source: string, target: string) {
  const { data, error } = await db.from('translation_memory').select('text, origin, verified, uses').eq('source_locale', 'en').eq('target_locale', target).eq('source_key', key(source)).maybeSingle();
  if (error) throw new Error(error.message);
  return data as { text: string; origin: string; verified: boolean; uses: number } | null;
}

const digits = (text: string) => Number(text.replace(/\D/g, ''));
const rows = () => page.getByTestId('tm-entry');
const rowFor = (text: string) => rows().filter({ hasText: text });
const toast = () => page.getByTestId('venue-toast');

/** Signs in through the real company form. */
async function signInPortal(target: Page, email: string) {
  await target.goto('/platform/login', { waitUntil: 'networkidle' });
  await target.getByLabel(/^email/i).fill(email);
  await target.getByLabel('Password', { exact: true }).fill(livePassword());
  await target.getByTestId('platform-sign-in-submit').click();
  await target.waitForURL((url) => url.pathname === '/platform', { timeout: 45_000 });
}

async function openPage(target: Page) {
  await target.goto('/platform/translations');
  await expect(target.getByTestId('tm-results')).toBeVisible({ timeout: 60_000 });
  await settle(target);
}

/** Sets the review filter and the search the way a person does (the search is applied after a short pause). */
async function view(review: 'unchecked' | 'checked' | 'all', q: string, language = '') {
  if ((await page.getByTestId('tm-filter-review').getAttribute('data-value')) !== review) await chooseOption(page, 'tm-filter-review', review);
  if ((await page.getByTestId('tm-filter-language').getAttribute('data-value')) !== language) await chooseOption(page, 'tm-filter-language', language);
  await page.getByLabel('Search translations').fill(q);
}

test.describe('company portal: translations', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.describe.configure({ mode: 'serial', timeout: 150_000 });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });

  test.beforeAll(async ({ browser }: { browser: Browser }, info) => {
    if (!LIVE_READY || info.project.name !== 'laptop') return;
    db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    // Two entries of this run's own that nobody has checked: one a company person wrote, one a machine made (used three times).
    const staff = await db.rpc('operator_translation_memory_save', {
      p_source_locale: 'en',
      p_target_locale: 'hi',
      p_source_text: SAMOSA.source,
      p_text: SAMOSA.hindi,
      p_verified: false,
    });
    if (staff.error) throw new Error(staff.error.message);
    const machine = await db
      .from('translation_memory')
      .insert({ source_locale: 'en', target_locale: 'gu', source_key: key(DHOKLA.source), source_text: DHOKLA.source, text: DHOKLA.gujarati, origin: 'engine', verified: false, uses: 3 });
    if (machine.error) throw new Error(machine.error.message);

    ops = await browser.newContext();
    page = await ops.newPage();
    await signInPortal(page, OPS);
  });

  test.afterAll(async () => {
    // Everything this file made, and nothing else: the tag is in the original text of every entry (and so in its key).
    if (db) await db.from('translation_memory').delete().like('source_key', `%${tag}%`);
    if (ops) await ops.close();
  });

  test('the page lists the remembered translations and the summary, starting with what needs checking', async () => {
    await openPage(page);
    await expect(page.getByRole('link', { name: 'Translations' }).first()).toBeVisible();

    // The summary is the database's own count.
    const all = await db.from('translation_memory').select('*', { count: 'exact', head: true });
    const open = await db.from('translation_memory').select('*', { count: 'exact', head: true }).eq('verified', false);
    expect(digits(await page.getByTestId('stat-tm-entries-value').innerText())).toBe(all.count);
    expect(digits(await page.getByTestId('stat-tm-unchecked-value').innerText())).toBe(open.count);
    await expect(page.getByTestId('stat-tm-uses-value')).toBeVisible();
    await expect(page.getByTestId('stat-tm-chars-value')).toBeVisible();
    await expect(page.getByTestId('tm-savings')).toContainText('free allowance');

    // The first thing shown is the work to do: entries not yet confirmed, most reused first.
    await expect(page.getByTestId('tm-filter-review')).toHaveAttribute('data-value', 'unchecked');
    await expect(rows().first()).toBeVisible();
    for (const review of await page.getByTestId('tm-review').all()) await expect(review).toHaveAttribute('data-value', 'unchecked');
    await expect(page.getByTestId('tm-count')).toHaveText(/^Showing \d+ of \d+$/);
    const first = rows().first();
    await expect(first.getByTestId('tm-source')).not.toBeEmpty();
    await expect(first.getByTestId('tm-text')).not.toBeEmpty();
    await expect(first.getByTestId('tm-edit')).toBeVisible();
    await expect(first.getByTestId('tm-verify')).toBeVisible();
    await expect(first.getByTestId('tm-delete')).toBeVisible();
  });

  test('add an entry: it is saved as the company’s own wording and counts as checked', async () => {
    await page.getByTestId('tm-add').click();
    const dialog = page.getByTestId('tm-add-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('tm-add-source-locale')).toHaveAttribute('data-value', 'en');
    await expect(page.getByTestId('tm-add-target-locale')).toHaveAttribute('data-value', 'hi');

    // Nothing is saved while a field is empty.
    await page.getByTestId('tm-add-submit').click();
    await expect(dialog.getByText('Enter the original text.')).toBeVisible();
    await expect(dialog.getByText('Enter the translation.')).toBeVisible();

    await page.getByTestId('tm-add-source').fill(CHAAT.source);
    await page.getByTestId('tm-add-text').fill(CHAAT.hindi);
    await page.getByTestId('tm-add-submit').click();
    await expect(dialog).toBeHidden({ timeout: 30_000 });
    await expect(toast()).toContainText('Entry added.');

    const saved = await stored(CHAAT.source, 'hi');
    expect(saved).toMatchObject({ text: CHAAT.hindi, origin: 'staff', verified: true });

    await view('checked', CHAAT.source);
    const row = rowFor(CHAAT.source);
    await expect(row).toHaveCount(1, { timeout: 30_000 });
    await expect(row.getByTestId('tm-origin')).toHaveAttribute('data-value', 'staff');
    await expect(row.getByTestId('tm-origin')).toContainText('Company');
    await expect(row.getByTestId('tm-review')).toHaveAttribute('data-value', 'checked');
    await expect(row.getByTestId('tm-review')).toContainText('Checked');
    await expect(row.getByTestId('tm-text')).toHaveText(CHAAT.hindi);
    await expect(row.getByTestId('tm-text')).toHaveAttribute('lang', 'hi');
    await expect(row.getByTestId('tm-verify')).toHaveCount(0);
  });

  test('search finds an entry by a word in either language, and the language filter narrows it', async () => {
    await view('all', tag);
    await expect(rows()).toHaveCount(3, { timeout: 30_000 });
    await expect(page.getByTestId('tm-count')).toHaveText('Showing 3 of 3');

    // A word of the Hindi wording finds only the entry that has it.
    await view('all', `चाट ${tag}`);
    await expect(rows()).toHaveCount(1, { timeout: 30_000 });
    await expect(rows().first().getByTestId('tm-source')).toHaveText(CHAAT.source);

    // The language filter keeps the entries made for that language.
    await view('all', tag, 'gu');
    await expect(rows()).toHaveCount(1, { timeout: 30_000 });
    await expect(rows().first().getByTestId('tm-source')).toHaveText(DHOKLA.source);
    await expect(rows().first().getByTestId('tm-origin')).toHaveAttribute('data-value', 'engine');
    await expect(rows().first().getByTestId('tm-origin')).toContainText('Machine');
    await expect(rows().first().getByTestId('tm-uses')).toContainText('Reused 3 times');

    // Nothing found says so, and one button puts the page back as it was.
    await view('all', `zzzz${tag}`);
    await expect(page.getByTestId('tm-no-match')).toBeVisible({ timeout: 30_000 });
    await page.getByTestId('tm-no-match').getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByTestId('tm-filter-review')).toHaveAttribute('data-value', 'unchecked');
    await expect(page.getByTestId('tm-filter-language')).toHaveAttribute('data-value', '');
    await expect(page.getByLabel('Search translations')).toHaveValue('');
    await expect(page.getByTestId('tm-no-match')).toHaveCount(0);
  });

  test('edit an entry that needs checking: the corrected wording is saved and the entry becomes Checked', async () => {
    await view('unchecked', SAMOSA.source);
    const row = rowFor(SAMOSA.source);
    await expect(row).toHaveCount(1, { timeout: 30_000 });
    await expect(row.getByTestId('tm-review')).toHaveAttribute('data-value', 'unchecked');
    await expect(row.getByTestId('tm-review')).toContainText('Needs native check');
    await expect(row.getByTestId('tm-origin')).toHaveAttribute('data-value', 'staff');

    await row.getByTestId('tm-edit').click();
    const dialog = page.getByTestId('tm-edit-dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('tm-edit-source')).toHaveText(SAMOSA.source);
    await expect(page.getByTestId('tm-edit-text')).toHaveValue(SAMOSA.hindi);
    await page.getByTestId('tm-edit-text').fill(SAMOSA.corrected);
    await page.getByRole('button', { name: 'Save and mark as checked' }).click();
    await expect(dialog).toBeHidden({ timeout: 30_000 });
    // No menu was made from this wording, and the screen says so rather than staying silent.
    await expect(toast()).toContainText('Saved and marked as checked. No menu needed updating.');

    // It has left "needs checking" ...
    await expect(rowFor(SAMOSA.source)).toHaveCount(0, { timeout: 30_000 });
    expect(await stored(SAMOSA.source, 'hi')).toMatchObject({ text: SAMOSA.corrected, origin: 'staff', verified: true });
    // ... and is in "checked", with the new wording.
    await view('checked', SAMOSA.source);
    const checked = rowFor(SAMOSA.source);
    await expect(checked).toHaveCount(1, { timeout: 30_000 });
    await expect(checked.getByTestId('tm-review')).toHaveAttribute('data-value', 'checked');
    await expect(checked.getByTestId('tm-text')).toHaveText(SAMOSA.corrected);
  });

  test('mark an entry as checked: it keeps its wording and its author, and moves to Checked', async () => {
    await view('unchecked', DHOKLA.source);
    const row = rowFor(DHOKLA.source);
    await expect(row).toHaveCount(1, { timeout: 30_000 });
    await expect(row.getByTestId('tm-review')).toHaveAttribute('data-value', 'unchecked');
    await row.getByTestId('tm-verify').click();
    await expect(toast()).toContainText('Marked as checked.');
    await expect(rowFor(DHOKLA.source)).toHaveCount(0, { timeout: 30_000 });

    // Confirming a wording does not make it the company's own: it was made by a machine and stays so.
    expect(await stored(DHOKLA.source, 'gu')).toMatchObject({ text: DHOKLA.gujarati, origin: 'engine', verified: true, uses: 3 });
    await view('checked', DHOKLA.source);
    const checked = rowFor(DHOKLA.source);
    await expect(checked).toHaveCount(1, { timeout: 30_000 });
    await expect(checked.getByTestId('tm-review')).toHaveAttribute('data-value', 'checked');
    await expect(checked.getByTestId('tm-origin')).toHaveAttribute('data-value', 'engine');
    await expect(checked.getByTestId('tm-verify')).toHaveCount(0);
  });

  test('a wording that would be wrong in a menu is refused with a plain sentence, and nothing is stored', async () => {
    await page.getByTestId('tm-add').click();
    const dialog = page.getByTestId('tm-add-dialog');
    await expect(dialog).toBeVisible();

    // A Hindi entry typed in Latin letters.
    const latin = `Test paneer ${tag}`;
    await page.getByTestId('tm-add-source').fill(latin);
    await page.getByTestId('tm-add-text').fill(`paneer tikka ${tag}`);
    await page.getByTestId('tm-add-submit').click();
    await expect(page.getByTestId('tm-add-error')).toContainText('This doesn’t look like Hindi. Write it in Hindi’s own script.');
    await expect(dialog).toBeVisible();

    // A translation that drops a number of the original.
    await page.getByTestId('tm-add-source').fill(COMBO.source);
    await page.getByTestId('tm-add-text').fill(`टेस्ट कॉम्बो पीस ${tag}`);
    await page.getByTestId('tm-add-submit').click();
    await expect(page.getByTestId('tm-add-error')).toContainText('The numbers must match the original: keep every number, and don’t add one.');

    expect(await stored(latin, 'hi')).toBeNull();
    expect(await stored(COMBO.source, 'hi')).toBeNull();

    // The same wording with the number kept (written in Devanagari digits, which count as the same number) is accepted.
    await page.getByTestId('tm-add-text').fill(`टेस्ट कॉम्बो ५ पीस ${tag}`);
    await page.getByTestId('tm-add-submit').click();
    await expect(dialog).toBeHidden({ timeout: 30_000 });
    expect(await stored(COMBO.source, 'hi')).toMatchObject({ origin: 'staff', verified: true });
  });

  test('the save route answers each refusal with a short code, and every call is checked for who is asking', async () => {
    const post = (data: Record<string, unknown>, headers?: Record<string, string>) => page.request.post('/api/platform/translations', { data, headers });
    const base = { sourceLocale: 'en', targetLocale: 'hi', sourceText: `Test route ${tag}`, text: `टेस्ट रूट ${tag}` };

    const wrong = await post({ ...base, text: `route ${tag}` });
    expect([wrong.status(), await wrong.json()]).toEqual([400, { error: 'wrong-script' }]);
    const numbers = await post({ ...base, sourceText: `Test route 3 ${tag}` });
    expect([numbers.status(), await numbers.json()]).toEqual([400, { error: 'numbers-changed' }]);
    const empty = await post({ ...base, text: '   ' });
    expect([empty.status(), await empty.json()]).toEqual([400, { error: 'empty' }]);
    const long = await post({ ...base, text: `ट${'े'.repeat(520)}` });
    expect([long.status(), await long.json()]).toEqual([400, { error: 'too-long' }]);
    const source = await post({ ...base, sourceText: 'x'.repeat(121) });
    expect([source.status(), await source.json()]).toEqual([400, { error: 'source-invalid' }]);
    const sameLocale = await post({ ...base, targetLocale: 'en' });
    expect([sameLocale.status(), await sameLocale.json()]).toEqual([400, { error: 'locale-invalid' }]);
    const notJson = await page.request.post('/api/platform/translations', { data: 'nope', headers: { 'content-type': 'text/plain' } });
    expect(notJson.status()).toBe(400);
    expect(await stored(base.sourceText, 'hi')).toBeNull();

    // A page on another site cannot drive it, even as a signed-in company person.
    const cross = await post(base, { origin: 'https://evil.example' });
    expect(cross.status()).toBe(403);
    expect(await stored(base.sourceText, 'hi')).toBeNull();

    // Someone who is not signed in at all.
    const stranger = await apiRequest.newContext({ baseURL: new URL(page.url()).origin });
    try {
      expect((await stranger.post('/api/platform/translations', { data: base })).status()).toBe(401);
    } finally {
      await stranger.dispose();
    }
  });

  test('delete asks first, says menus keep their text, and removes only that entry', async () => {
    await view('all', CHAAT.source);
    const row = rowFor(CHAAT.source);
    await expect(row).toHaveCount(1, { timeout: 30_000 });

    await row.getByTestId('tm-delete').click();
    const dialog = page.getByTestId('tm-delete-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Menus that already use it keep their text');
    await expect(dialog).toContainText(CHAAT.source);

    // Cancelling leaves it where it was.
    await page.getByTestId('tm-delete-cancel').click();
    await expect(dialog).toBeHidden();
    await expect(rowFor(CHAAT.source)).toHaveCount(1);
    expect(await stored(CHAAT.source, 'hi')).not.toBeNull();

    await row.getByTestId('tm-delete').click();
    await expect(dialog).toBeVisible();
    await page.getByTestId('tm-delete-confirm').click();
    await expect(dialog).toBeHidden({ timeout: 30_000 });
    await expect(toast()).toContainText('Entry deleted. Menus keep their text.');
    await expect(rowFor(CHAAT.source)).toHaveCount(0, { timeout: 30_000 });
    expect(await stored(CHAAT.source, 'hi')).toBeNull();
    // The other entries of this run are still there.
    expect(await stored(SAMOSA.source, 'hi')).not.toBeNull();
    expect(await stored(DHOKLA.source, 'gu')).not.toBeNull();
  });

  test('the page has no serious accessibility violations, and every control has a name', async () => {
    await openPage(page);
    await expect(rows().first()).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
    // Every button of an entry says which entry it acts on.
    const labels = await rows().first().getByRole('button').evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim() ?? ''));
    expect(labels.length).toBeGreaterThanOrEqual(2);
    for (const label of labels) expect(label.length).toBeGreaterThan(8);

    // The keyboard reaches the page's controls: Tab from the search lands on the filters, then the entries' buttons.
    await page.getByLabel('Search translations').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('tm-filter-review')).toBeFocused();
  });

  test('on a phone (375px) nothing overflows, every control is at least 44px, and the fifth section lives under More', async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openPage(page);
    await expect(rows().first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(await smallTouchTargets(page), 'controls under 44px').toEqual([]);
    await page.screenshot({ path: test.info().outputPath('translations-375.png') });

    // The bottom bar holds four sections and More; Settings moved into the More sheet.
    // The bottom bar's More item (its name ends in "More"); the list's own "Load more" button is another thing and may be on screen too.
    await page.getByRole('link', { name: /More$/ }).click();
    await expect(page.getByTestId('more-settings')).toBeVisible();
    await page.keyboard.press('Escape');

    // The edit dialog fits too.
    await rows().first().getByTestId('tm-edit').click();
    await expect(page.getByTestId('tm-edit-dialog')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.waitForTimeout(500); // the dialog fades in; the picture is for a person to look at
    await page.screenshot({ path: test.info().outputPath('translations-375-edit.png') });
    await page.getByTestId('tm-edit-cancel').click();
    await expect(page.getByTestId('tm-edit-dialog')).toBeHidden();

    // In Hindi and Gujarati the longer words still fit.
    for (const locale of ['hi', 'gu']) {
      await page.evaluate((l) => window.localStorage.setItem('rm:v1:locale', l), locale);
      await openPage(page);
      await expect(rows().first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expectNoHorizontalOverflow(page);
      await page.screenshot({ path: test.info().outputPath(`translations-375-${locale}.png`) });
    }
    await page.evaluate(() => window.localStorage.removeItem('rm:v1:locale'));
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test('a restaurant owner cannot open the page or use its route', async ({ browser }) => {
    const context = await browser.newContext();
    const owner = await context.newPage();
    try {
      await signInLive(owner, CAFE, 'owner');
      await owner.goto('/platform/translations');
      // The portal says the account is not part of the company team, and no entry is ever shown.
      await expect(owner.getByTestId('platform-no-access')).toBeVisible({ timeout: 45_000 });
      await expect(owner.getByTestId('tm-entry')).toHaveCount(0);
      await expect(owner.getByTestId('tm-results')).toHaveCount(0);

      const saved = await owner.request.post('/api/platform/translations', { data: { sourceLocale: 'en', targetLocale: 'hi', sourceText: `Test owner ${tag}`, text: `टेस्ट ${tag}` } });
      expect(saved.status()).toBe(403);
      expect(await stored(`Test owner ${tag}`, 'hi')).toBeNull();

      // The database refuses the owner's own session too (the page's list, confirm and delete go straight to it).
      const asOwner = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const signedIn = await asOwner.auth.signInWithPassword({ email: `owner@e2e-${CAFE}.test`, password: livePassword() });
      expect(signedIn.error).toBeNull();
      const listed = await asOwner.rpc('platform_translation_memory', { p_filters: {} });
      expect(listed.data).toBeNull();
      expect(listed.error?.message).toBe('forbidden');
    } finally {
      await context.close();
    }
  });
});
