// Automatic translation, through the real screens, the real API route, the real worker and the real database, with a FAKE Azure server
// standing in for the engine (no key, no network). It runs only when the app was started pointing at that fake:
//
//   AZURE_TRANSLATOR_KEY=e2e-fake AZURE_TRANSLATOR_ENDPOINT=http://127.0.0.1:3199 TRANSLATE_ENGINES=azure npx next start -p 3150
//   PW_PORT=3150 PW_FAKE_TRANSLATE=1 npx playwright test tests/e2e/live-translation.spec.ts --project=laptop
//
// It works in the isolated e2e-i18n restaurant (node scripts/tenants.mjs e2e-setup i18n) and removes what it made.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { LIVE_READY, LIVE_SKIP_REASON, signInLive, tenantId, tenantSlug } from './helpers/live';
import { startFakeAzure, type FakeAzure } from './helpers/fake-azure';
import { settle } from './helpers/app';
import { chooseOption } from './helpers/select';

const FAKE = process.env.PW_FAKE_TRANSLATE === '1';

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
const db = (): SupabaseClient => createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

let fake: FakeAzure;
let client: SupabaseClient;
let tag = '';
let gujarati = '';

/** The one dish this file makes, read straight from the database. */
async function dish() {
  const { data, error } = await client.from('menu_items').select('id, name, translations').eq('restaurant_id', tenantId('i18n')).like('name', `%${tag}%`).maybeSingle();
  if (error) throw new Error(error.message);
  return data as { id: string; name: string; translations: Record<string, Record<string, string>> } | null;
}

async function openMenu(page: import('@playwright/test').Page) {
  await page.goto('/admin/menu');
  await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 60_000 });
  await settle(page);
}

test.describe('automatic translation, end to end (fake engine)', () => {
  test.skip(!LIVE_READY || !FAKE, FAKE ? LIVE_SKIP_REASON : 'start the app against the fake engine (see the top of this file) and set PW_FAKE_TRANSLATE=1');
  test.describe.configure({ mode: 'serial', timeout: 180_000 });

  test.beforeAll(async ({}, info) => {
    if (!LIVE_READY || !FAKE) return;
    tag = `${info.project.name}${Date.now().toString(36)}`;
    gujarati = `ઢોકળા ${tag}`;
    client = db();
    fake = await startFakeAzure();
    await client.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu'] }).eq('id', tenantId('i18n'));
  });

  test.afterAll(async () => {
    if (client) {
      await client.from('menu_items').delete().eq('restaurant_id', tenantId('i18n')).like('name', `%${tag}%`);
      // The shared translation memory belongs to every restaurant: nothing the fake engine said may stay in it. Its answers are marked
      // ("हि ", "ગુ ", "मरा ", "EN "), and it also translates the test restaurant's untagged sample dishes.
      await client.from('translation_memory').delete().like('source_key', `%${tag.toLowerCase()}%`);
      for (const mark of ['हि %', 'ગુ %', 'मरा %']) await client.from('translation_memory').delete().eq('origin', 'engine').like('text', mark);
      await client.from('translation_memory').delete().eq('origin', 'engine').eq('target_locale', 'en').like('text', 'EN %');
    }
    if (fake) await fake.close();
  });

  test('written once, in Gujarati: English and Hindi arrive without being typed, and guests read them', async ({ page, browser }) => {
    await signInLive(page, 'i18n', 'owner');
    await openMenu(page);
    // The engine is on: the screen offers to translate what is missing.
    await expect(page.getByTestId('translate-missing')).toBeVisible({ timeout: 60_000 });

    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('languages-auto-note')).toBeVisible();
    await dialog.getByRole('tab', { name: /ગુજરાતી/ }).click();
    await dialog.getByLabel('Dish name').fill(gujarati);
    await dialog.getByLabel('Price').fill('90');
    await chooseOption(dialog, 'dish-category', { label: 'Starters' });
    await dialog.getByTestId('dish-save').click();
    // No English was typed, and the dish saves: any one language is enough.
    await expect(dialog).toHaveCount(0, { timeout: 60_000 });

    // The worker made English and Hindi from the Gujarati.
    await expect.poll(async () => (await dish())?.translations?.hi?.name, { timeout: 60_000, intervals: [1000] }).toBe(`हि ${gujarati}`);
    await expect.poll(async () => (await dish())?.name, { timeout: 60_000, intervals: [1000] }).toBe(`EN ${gujarati}`);
    const saved = (await dish())!;
    expect(saved.translations.gu.name, 'the owner\'s own Gujarati is untouched').toBe(gujarati);

    // The engine was asked from Gujarati, with the key, once per language.
    const asked = fake.requests.filter((r) => r.texts.includes(gujarati));
    expect(asked.map((r) => `${r.from}>${r.to}`).sort()).toEqual(['gu>en', 'gu>hi']);
    expect(asked.every((r) => r.key === 'e2e-fake')).toBe(true);

    // A guest reading Hindi sees the translation.
    const guest = await (await browser.newContext()).newPage();
    await guest.goto(`/r/${tenantSlug('i18n')}?table=2&lang=hi`);
    await guest.waitForURL(`**/r/${tenantSlug('i18n')}/menu`, { timeout: 45_000 });
    await expect(guest.locator('[data-testid^="dish-"]').filter({ hasText: `हि ${gujarati}` }).first()).toBeVisible({ timeout: 45_000 });
    await guest.close();

    // The owner sees where each language stands.
    await openMenu(page);
    await page.getByTestId(/^dish-row-/).filter({ hasText: tag }).getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await edit.getByRole('tab', { name: /हिन्दी/ }).click();
    await expect(edit.getByTestId('translation-state-hi')).toContainText('Auto-translated');
  });

  test('a correction by the owner is kept, and "Translate missing languages" never overwrites it', async ({ page }) => {
    const mine = `मेरा ढोकला ${tag}`;
    await signInLive(page, 'i18n', 'owner');
    await openMenu(page);
    await page.getByTestId(/^dish-row-/).filter({ hasText: tag }).getByTestId(/^edit-/).click();
    const edit = page.getByRole('dialog', { name: 'Edit dish' });
    await edit.getByRole('tab', { name: /हिन्दी/ }).click();
    await edit.getByLabel('Dish name').fill(mine);
    await edit.getByTestId('dish-save').click();
    await expect(edit).toHaveCount(0, { timeout: 60_000 });
    await expect.poll(async () => (await dish())?.translations?.hi?.name, { timeout: 30_000, intervals: [500] }).toBe(mine);

    // Ask for everything missing to be translated again: the owner's Hindi is not a gap.
    // (Other dishes of the test restaurant may legitimately be translated meanwhile, so only requests about this dish count.)
    const hindiAsked = () => fake.requests.filter((r) => r.to === 'hi' && r.texts.some((text) => text.includes(tag))).length;
    const before = hindiAsked();
    await page.getByTestId('translate-missing').click();
    await expect(page.getByTestId('snackbar')).toContainText('Translating', { timeout: 30_000 });
    await page.waitForTimeout(6000);
    expect(hindiAsked(), 'no new Hindi translation was requested for the dish').toBe(before);
    const after = (await dish())!;
    expect(after.translations.hi.name).toBe(mine);
    expect(after.name, 'English is still made from the Gujarati, not from the correction').toBe(`EN ${gujarati}`);
  });
});
