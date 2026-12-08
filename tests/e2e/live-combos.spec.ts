// A combo made of the menu's own dishes, the whole way through the REAL Supabase project (the isolated e2e-menu restaurant): the owner builds it in the back office
// from dishes that exist (one of them kept off the menu), the database stores links, a guest sees it with the dishes' live names, orders it, and the order keeps what
// was in it with the dishes' names at that time. Docs: docs/menu/combo-spec.md. Setup and clean-up use the service key from .env.local from Node: it is never given
// to the browser. One width carries the data path (laptop); the demo specs cover the layouts.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { dishCard, LIVE_READY, LIVE_SKIP_REASON, openGuestMenu, signInLive, tenantId } from './helpers/live';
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
const service = (): SupabaseClient => createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const must = <T>(result: { data: T | null; error: { message: string } | null }, what: string): T => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data as T;
};

let tag = '';
let db: SupabaseClient;
const ids: Record<'burgerA' | 'burgerB' | 'chips' | 'cola' | 'combo', string> = { burgerA: '', burgerB: '', chips: '', cola: '', combo: '' };

test.describe('live combos', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.describe.configure({ mode: 'serial', timeout: 240_000 });
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, at 1280px');
  });

  test.beforeAll(async ({}, info) => {
    if (!LIVE_READY || info.project.name !== 'laptop') return;
    tag = `cmb${Date.now().toString(36)}`;
    db = service();
    const categories = must(await db.from('categories').select('id, name').eq('restaurant_id', restaurantId()), 'categories') as { id: string; name: string }[];
    const starters = categories.find((c) => c.name === 'Starters');
    if (!starters) throw new Error('The e2e-menu restaurant has no "Starters" category: node scripts/tenants.mjs e2e-setup menu');
    const row = (sort: number, name: string, price: number, extra: Record<string, unknown> = {}) => ({
      restaurant_id: restaurantId(), category_id: starters.id, sort_order: sort, name, description: null, price, dietary: 'veg', is_available: true, is_popular: false, is_listed: true, translations: {}, ...extra,
    }); // every row carries every key: a bulk insert sends null for a key some rows leave out
    const made = must(
      await db.from('menu_items').insert([
        row(300, `Combo burger A ${tag}`, 60),
        row(301, `Combo burger B ${tag}`, 60, { translations: { hi: { name: `कॉम्बो बर्गर बी ${tag}` } } }),
        row(302, `Combo chips ${tag}`, 40, { is_listed: false }),
        row(303, `Combo cola ${tag}`, 30),
      ]).select('id, name'),
      'insert dishes',
    ) as { id: string; name: string }[];
    const idOf = (name: string) => made.find((m) => m.name === `${name} ${tag}`)!.id;
    ids.burgerA = idOf('Combo burger A');
    ids.burgerB = idOf('Combo burger B');
    ids.chips = idOf('Combo chips');
    ids.cola = idOf('Combo cola');
  });

  test.afterAll(async ({}, info) => {
    if (!LIVE_READY || !db || info.project.name !== 'laptop') return;
    // The orders that used the combo go first (the dishes may be deleted in any order), then every dish and category this run made.
    if (ids.combo) {
      const lines = (await db.from('order_items').select('order_id').eq('menu_item_id', ids.combo)).data as { order_id: string }[] | null;
      if (lines?.length) await db.from('orders').delete().in('id', lines.map((l) => l.order_id));
    }
    await db.from('menu_items').delete().eq('restaurant_id', restaurantId()).like('name', `% ${tag}%`);
  });

  async function openMenu(page: Page) {
    await page.goto('/admin/menu');
    await expect(page.getByTestId('add-dish')).toBeVisible({ timeout: 60_000 });
    await settle(page);
  }

  test('the owner builds a combo from dishes on the menu, including one kept off the menu, and the database stores links', async ({ page }) => {
    await signInLive(page, 'menu', 'owner');
    await openMenu(page);
    await page.getByTestId('add-dish').click();
    const dialog = page.getByRole('dialog', { name: 'Add dish' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Dish name').fill(`Combo meal ${tag}`);
    await dialog.getByLabel('Price').fill('99');
    await chooseOption(dialog, 'dish-category', { label: 'Starters' });

    // Included: the chips, which are not on the menu (the picker still lists them, and says so).
    await dialog.getByTestId('combo-add-included').click();
    const included = page.getByRole('dialog', { name: 'Pick the included dishes' });
    await included.getByLabel('Search dishes').fill(tag);
    await expect(included.getByTestId(`combo-pick-${ids.chips}`)).toContainText('Not on the menu');
    await included.getByTestId(`combo-pick-${ids.chips}`).getByRole('checkbox').check();
    await included.getByTestId('combo-pick-confirm').click();

    // Choose one of: the two burgers, the owner names the group, the second costs 20 more.
    await dialog.getByTestId('combo-add-choose').click();
    const choose = page.getByRole('dialog', { name: 'Pick the dishes to choose from' });
    await choose.getByLabel('Search dishes').fill(tag);
    await choose.getByTestId(`combo-pick-${ids.burgerA}`).getByRole('checkbox').check();
    await choose.getByTestId(`combo-pick-${ids.burgerB}`).getByRole('checkbox').check();
    await choose.getByTestId('combo-pick-confirm').click();
    const burger = dialog.getByTestId('combo-group-1');
    await burger.getByLabel('Group name').fill('Burger');
    await burger.getByTestId('combo-choice-1-1').getByLabel('Extra charge').fill('20');

    // Optional: the cola, for 10.
    await dialog.getByTestId('combo-add-optional').click();
    const optional = page.getByRole('dialog', { name: 'Pick the optional dishes' });
    await optional.getByLabel('Search dishes').fill(tag);
    await optional.getByTestId(`combo-pick-${ids.cola}`).getByRole('checkbox').check();
    await optional.getByTestId('combo-pick-confirm').click();
    await dialog.getByTestId('combo-choice-2-0').getByLabel('Extra charge').fill('10');

    await dialog.getByTestId('dish-save').click();
    await expect(page.getByTestId('snackbar')).toContainText(`Combo meal ${tag} added`, { timeout: 60_000 });

    // What the database holds: links by dish id (the cached name is only a copy), the count, the charges, and a dish that stayed off the menu.
    const stored = must(await db.from('menu_items').select('id, price, options, is_listed').eq('restaurant_id', restaurantId()).eq('name', `Combo meal ${tag}`).single(), 'combo row') as {
      id: string;
      price: number;
      options: { name: { en: string }; kind: string; min: number; max: number; choices: { id: string; itemId: string; delta: number; qty?: number; name: { en: string } }[] }[];
      is_listed: boolean;
    };
    ids.combo = stored.id;
    expect(Number(stored.price)).toBe(99);
    expect(stored.is_listed).toBe(true);
    const [g0, g1, g2] = stored.options;
    expect([g0.kind, g0.min, g0.max, g0.choices.map((c) => c.itemId)]).toEqual(['single', 1, 1, [ids.chips]]);
    expect([g1.name.en, g1.kind, g1.min, g1.max, g1.choices.map((c) => [c.itemId, Number(c.delta)])]).toEqual(['Burger', 'single', 1, 1, [[ids.burgerA, 0], [ids.burgerB, 20]]]);
    expect([g2.kind, g2.min, g2.choices.map((c) => [c.itemId, Number(c.delta)])]).toEqual(['multi', 0, [[ids.cola, 10]]]);
    expect(g0.choices[0].name.en).toBe(`Combo chips ${tag}`);
    expect((await db.from('menu_items').select('is_listed').eq('id', ids.chips).single()).data).toEqual({ is_listed: false });
  });

  test('a guest sees the combo with the dishes\' live names, the unlisted dish is not on the menu, and the order keeps what was in it', async ({ page, browser }) => {
    const guest = await (await browser.newContext()).newPage();
    await openGuestMenu(guest, 'menu', 2);
    await expect(dishCard(guest, `Combo meal ${tag}`)).toBeVisible({ timeout: 45_000 });
    // By its id, not by its name: the combo's own card says what it includes, so the name is on the page.
    await expect(guest.getByTestId(`dish-${ids.chips}`)).toHaveCount(0);
    await expect(guest.getByTestId(`dish-${ids.cola}`)).toHaveCount(1);

    // A dish is renamed behind the combo's back: the guest menu shows the new name at once, in the combo.
    must(await db.from('menu_items').update({ name: `Combo burger Bee ${tag}` }).eq('id', ids.burgerB), 'rename');
    await openGuestMenu(guest, 'menu', 2);
    await dishCard(guest, `Combo meal ${tag}`).getByTestId('add').click();
    const sheet = guest.getByTestId('option-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId('option-included')).toContainText(`Combo chips ${tag}`);
    await expect(sheet).toContainText(`Combo burger A ${tag}`);
    await expect(sheet).toContainText(`Combo burger Bee ${tag}`);
    await expect(sheet).toContainText('+₹20');

    const stored = must(await db.from('menu_items').select('options').eq('id', ids.combo).single(), 'combo options') as { options: { choices: { id: string; itemId: string }[] }[] };
    const choiceOf = (dish: string) => stored.options.flatMap((g) => g.choices).find((c) => c.itemId === dish)!.id;
    await guest.getByTestId(`option-choice-${choiceOf(ids.burgerB)}`).click();
    await expect(guest.getByTestId('option-add')).toContainText('₹119'); // 99 + 20
    await guest.getByTestId('option-add').click();
    await expect(sheet).toBeHidden();

    await guest.getByTestId('sticky-cart').or(guest.getByTestId('panel-checkout')).filter({ visible: true }).first().click();
    await guest.waitForURL('**/cart');
    await expect(guest.getByTestId('cart-lines')).toContainText(`Combo chips ${tag}`);
    await guest.getByTestId('place-order').click();
    await guest.waitForURL('**/success?order=*', { timeout: 60_000 });
    await expect(guest.getByTestId('order-slip')).toContainText(`Combo burger Bee ${tag}`);

    // The database: one line at the combo's own price plus the charge, the parts with their dish ids and the names of that moment.
    const line = must(await db.from('order_items').select('price, quantity, options').eq('menu_item_id', ids.combo).single(), 'order line') as {
      price: number;
      quantity: number;
      options: { choiceId: string; itemId?: string; qty?: number; choiceName: { en: string } }[];
    };
    expect([Number(line.price), line.quantity]).toEqual([119, 1]);
    expect(line.options.map((o) => [o.itemId, o.qty, o.choiceName.en])).toEqual([
      [ids.chips, 1, `Combo chips ${tag}`],
      [ids.burgerB, 1, `Combo burger Bee ${tag}`],
    ]);

    // A later rename does not change what the order says.
    must(await db.from('menu_items').update({ name: `Combo burger Cee ${tag}` }).eq('id', ids.burgerB), 'rename again');
    const again = must(await db.from('order_items').select('options').eq('menu_item_id', ids.combo).single(), 'order line again') as { options: { itemId?: string; choiceName: { en: string } }[] };
    expect(again.options.find((o) => o.itemId === ids.burgerB)!.choiceName.en).toBe(`Combo burger Bee ${tag}`);

    // The owner's page reads the order too (the live adapter maps `itemId` and `qty` back).
    await signInLive(page, 'menu', 'kitchen');
    await page.goto('/kitchen');
    await expect(page.getByTestId('kds-ticket').filter({ hasText: `Combo meal ${tag}` })).toContainText(`Combo burger Bee ${tag}`, { timeout: 60_000 });
  });

  test('a dish that is sold out blocks the combo that needs it, and the guest menu says so', async ({ browser }) => {
    must(await db.from('menu_items').update({ is_available: false }).eq('id', ids.chips), 'sell chips out');
    try {
      const guest = await (await browser.newContext()).newPage();
      await openGuestMenu(guest, 'menu', 2);
      const card = dishCard(guest, `Combo meal ${tag}`);
      await expect(card).toBeVisible({ timeout: 45_000 });
      await expect(card.getByTestId('add')).toHaveCount(0);
      await expect(card).toContainText(/sold out|unavailable/i);
    } finally {
      must(await db.from('menu_items').update({ is_available: true }).eq('id', ids.chips), 'put chips back');
    }
  });
});
