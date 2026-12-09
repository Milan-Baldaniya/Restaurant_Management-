// A library picture through the REAL Supabase project (the isolated e2e-menu restaurant): the owner types a dish name in the real editor, takes the suggested Masala
// dosa picture, saves; the app copies the file into the restaurant's own storage folder (`<restaurantId>/library/masala_dosa.webp`, public) and stores that https
// address on the dish; a second dish with the same picture saves too; the file is a real image; a waiter cannot write to the folder; and the guest menu draws the
// plate and says the picture is an illustration. Docs: docs/12-food-image-library.md, docs/menu/guest-v2-spec.md. Setup and clean-up use the service key from
// .env.local from Node: it is never given to the browser. One width carries the data path (laptop).
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { LIVE_READY, LIVE_SKIP_REASON, livePassword, openGuestMenu, signInLive, tenantEmail, tenantId } from './helpers/live';
import { settle } from './helpers/app';
import { chooseOption } from './helpers/select';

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
const restaurantId = () => tenantId('menu');
const clientOptions = { auth: { persistSession: false, autoRefreshToken: false } };
const service = (): SupabaseClient => createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, clientOptions);
const must = <T>(result: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as T;
};

const LIBRARY_FILE = () => `${restaurantId()}/library/masala_dosa.webp`;
let tag = '';
let db: SupabaseClient;

test.describe('live library pictures', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.describe.configure({ mode: 'serial', timeout: 240_000 });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });

  test.beforeAll(async ({}, info) => {
    if (!LIVE_READY || info.project.name !== 'laptop') return;
    tag = `lib${Date.now().toString(36)}`;
    db = service();
    // Start from a restaurant that has no copy yet, so the first save really makes one.
    await db.storage.from('media').remove([LIBRARY_FILE()]);
  });

  test.afterAll(async ({}, info) => {
    if (!LIVE_READY || !db || info.project.name !== 'laptop') return;
    await db.from('menu_items').delete().eq('restaurant_id', restaurantId()).like('name', `% ${tag}%`);
    await db.storage.from('media').remove([LIBRARY_FILE()]);
  });

  async function addDishWithLibraryPicture(page: Page, name: string) {
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 60_000 });
    await settle(page);
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Dish name').fill(name);
    const suggestion = dialog.getByTestId('library-suggestion-masala_dosa');
    await expect(suggestion).toBeVisible({ timeout: 30_000 });
    await suggestion.click();
    await expect(dialog.getByTestId('library-chosen')).toHaveAttribute('data-key', 'masala_dosa');
    await dialog.getByLabel('Price').fill('90');
    await chooseOption(dialog, 'dish-category', { label: 'Starters' });
    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText(`${name} added`, { timeout: 60_000 });
    await expect(dialog).toHaveCount(0);
  }

  const imageOf = async (name: string) => (must(await db.from('menu_items').select('image_url').eq('restaurant_id', restaurantId()).eq('name', name).single(), 'dish') as { image_url: string | null }).image_url;

  test('the owner picks the Masala dosa picture for a dish: the app copies it into the restaurant\'s own folder and the dish holds its https address', async ({ page }) => {
    await signInLive(page, 'menu', 'owner');
    await addDishWithLibraryPicture(page, `Masala dosa ${tag}`);
    const url = await imageOf(`Masala dosa ${tag}`);
    expect(url, 'an https address in the restaurant\'s library folder').toMatch(new RegExp(`^https://.+/storage/v1/object/public/media/${restaurantId()}/library/masala_dosa\\.webp$`));
    const file = await fetch(url as string);
    expect(file.status).toBe(200);
    expect(file.headers.get('content-type')).toMatch(/image\/webp/);
    expect((await file.arrayBuffer()).byteLength, 'a real picture, not an error page').toBeGreaterThan(5000);
  });

  test('a second dish with the same picture saves too (one file per picture per restaurant)', async ({ page }) => {
    await signInLive(page, 'menu', 'owner');
    await addDishWithLibraryPicture(page, `Dosa masala ${tag}`);
    expect(await imageOf(`Dosa masala ${tag}`)).toBe(await imageOf(`Masala dosa ${tag}`));
    const listed = (await db.storage.from('media').list(`${restaurantId()}/library`)).data ?? [];
    expect(listed.filter((f) => f.name === 'masala_dosa.webp'), 'still one file').toHaveLength(1);
  });

  test('a waiter cannot write into the restaurant\'s library folder, and the guest menu draws the plate with the note that it is an illustration', async ({ page, browser }) => {
    const waiter = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, clientOptions);
    const signedIn = await waiter.auth.signInWithPassword({ email: tenantEmail('menu', 'waiter'), password: livePassword() });
    expect(signedIn.error).toBeNull();
    const refused = await waiter.storage.from('media').upload(`${restaurantId()}/library/waiter_try.webp`, new Blob([new Uint8Array([82, 73, 70, 70])], { type: 'image/webp' }));
    expect(refused.error, 'the storage policy refuses a waiter').not.toBeNull();

    const guest = await (await browser.newContext()).newPage();
    await guest.goto(`/r/e2e-menu?table=2&menu=v2`);
    await guest.waitForURL('**/r/e2e-menu/menu', { timeout: 45_000 });
    await expect(guest.getByTestId('menu-v2')).toBeVisible({ timeout: 45_000 });
    // The page shows one category at a time: choose the dish's category (Starters, where the editor above put it) in the band first.
    // The card is an article named by the dish (its name is under the tile, not in it).
    await guest.getByTestId('category-band').getByText('Starters', { exact: true }).click();
    const plate = guest.locator(`article[aria-label="Masala dosa ${tag}"]`).getByTestId('plate');
    await expect(plate).toHaveAttribute('data-plate', 'photo');
    await expect.poll(async () => plate.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(guest.getByTestId('library-note')).toBeVisible();
    await expect(guest.getByTestId('library-note')).toContainText('illustration');
    await page.close();
  });
});
