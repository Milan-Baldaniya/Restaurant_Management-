// Plans, the company portal and invoices, against the REAL database (the e2e-free, e2e-books and e2e-platform fixtures).
//   node scripts/tenants.mjs e2e-setup free books platform cafe && npm run test:db
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_FREE_ID: FREE, E2E_BOOKS_ID: BOOKS, E2E_CAFE_ID: CAFE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && FREE && BOOKS && CAFE);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;
const signIn = async (email) => {
  const c = createClient(URL_, ANON, options);
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return c;
};
const rpc = (client, fn, args) => client.rpc(fn, args);
const guestKey = (n) => `plans-key-${n}-`.padEnd(32, 'x');

describe('plans, the company portal and invoices', { skip: ready ? false : 'fixtures missing (node scripts/tenants.mjs e2e-setup free books platform cafe)' }, () => {
  let freeOwner, booksOwner, booksKitchen, cafeOwner, ops, freeDish, booksDishes;

  before(async () => {
    [freeOwner, booksOwner, booksKitchen, cafeOwner, ops] = await Promise.all([
      signIn('owner@e2e-free.test'), signIn('owner@e2e-books.test'), signIn('kitchen@e2e-books.test'), signIn('owner@e2e-cafe.test'), signIn('ops@e2e-platform.test'),
    ]);
    freeDish = (await admin.from('menu_items').select('id').eq('restaurant_id', FREE).eq('name', 'Butter Naan').single()).data.id;
    booksDishes = Object.fromEntries((await admin.from('menu_items').select('id, name').eq('restaurant_id', BOOKS)).data.map((d) => [d.name, d.id]));
  });

  describe('the free plan: a menu and nothing else', () => {
    test('has exactly the six menu modules, and the owner manages them', async () => {
      const { data } = await freeOwner.from('restaurant_modules').select('module_key, is_enabled, sort_order').eq('restaurant_id', FREE).order('sort_order');
      assert.deepEqual(data.filter((m) => m.is_enabled).map((m) => m.module_key), ['menu', 'offers', 'reviews', 'tables', 'activity', 'settings']);
      assert.equal((await freeOwner.from('categories').insert({ restaurant_id: FREE, name: 'Free Cat' })).error, null);
      await admin.from('categories').delete().eq('restaurant_id', FREE).eq('name', 'Free Cat');
      assert.equal((await rpc(freeOwner, 'tables_list', { p_restaurant: FREE })).error, null);
    });

    test('a guest scanning the QR is told it is menu-only, sees the menu, and cannot order or call a waiter', async () => {
      const entry = (await rpc(anon, 'guest_entry', { p_slug: 'e2e-free', p_table: 2 })).data;
      assert.equal(entry.status, 'ok');
      assert.equal(entry.restaurant.plan, 'free');
      assert.deepEqual(entry.restaurant.features, { ordering: false, reviews: true });
      assert.ok((await rpc(anon, 'guest_menu', { p_restaurant: FREE })).data.length > 0, 'the menu is there');
      const refused = (await rpc(anon, 'place_order', {
        p_restaurant: FREE, p_table: 2, p_lines: [{ itemId: freeDish, quantity: 1 }], p_instructions: '', p_promo: null, p_payment: 'cash',
        p_guest_name: null, p_guest_mobile: null, p_idempotency: 'idem-free-plan-0001', p_guest_key: guestKey(1),
      })).data;
      assert.deepEqual(refused, { ok: false, reason: 'unavailable' });
      assert.equal((await rpc(anon, 'call_waiter', { p_restaurant: FREE, p_table: 2 })).data.ok, false);
    });

    test('has no order history, kitchen, invoices or team screens, enforced by the server', async () => {
      assert.equal((await rpc(freeOwner, 'admin_orders', { p_restaurant: FREE })).error?.message, 'module-disabled');
      assert.equal((await rpc(freeOwner, 'admin_overview', { p_restaurant: FREE })).error?.message, 'module-disabled');
      assert.equal((await rpc(freeOwner, 'staff_list', { p_restaurant: FREE })).error?.message, 'module-disabled');
      assert.equal((await rpc(freeOwner, 'kitchen_snapshot', { p_restaurant: FREE })).error?.message, 'module-disabled');
      assert.equal((await rpc(freeOwner, 'invoice_search', { p_restaurant: FREE })).error?.message, 'module-disabled');
    });

    test('upgrading to pro turns ordering on at once, and going back turns it off again', async () => {
      try {
        assert.equal((await admin.rpc('operator_set_plan', { p_restaurant: FREE, p_plan: 'pro' })).error, null);
        const ok = (await rpc(anon, 'place_order', {
          p_restaurant: FREE, p_table: 2, p_lines: [{ itemId: freeDish, quantity: 1 }], p_instructions: '', p_promo: null, p_payment: 'cash',
          p_guest_name: null, p_guest_mobile: null, p_idempotency: 'idem-free-upgrade-0001', p_guest_key: guestKey(2),
        })).data;
        assert.equal(ok.ok, true);
        assert.equal((await rpc(anon, 'guest_entry', { p_slug: 'e2e-free' })).data.restaurant.features.ordering, true);
        assert.equal((await rpc(freeOwner, 'admin_orders', { p_restaurant: FREE })).error, null, 'the order history module arrived with the plan');
      } finally {
        await admin.rpc('operator_set_plan', { p_restaurant: FREE, p_plan: 'free' });
      }
      assert.equal((await rpc(freeOwner, 'admin_orders', { p_restaurant: FREE })).error?.message, 'module-disabled');
      await admin.from('orders').delete().eq('restaurant_id', FREE);
    });

    test('a restaurant cannot change its own plan or read the company\'s notes about it', async () => {
      assert.ok((await freeOwner.from('restaurants').update({ plan: 'pro' }).eq('id', FREE)).error, 'the plan column is not writable');
      for (const table of ['platform_accounts', 'platform_staff']) assert.match((await freeOwner.from(table).select('*')).error?.message ?? '', /permission denied/i);
      assert.equal((await rpc(freeOwner, 'platform_set_plan', { p_restaurant: FREE, p_plan: 'pro' })).error?.code, '42501');
    });
  });

  describe('the company portal', () => {
    test('only company staff are staff', async () => {
      assert.deepEqual((await rpc(ops, 'platform_whoami')).data, { isStaff: true, role: 'owner', name: 'E2E Ops', email: 'ops@e2e-platform.test' });
      assert.equal((await rpc(freeOwner, 'platform_whoami')).data.isStaff, false);
      for (const [fn, args] of [['platform_overview', {}], ['platform_customers', {}], ['platform_customer', { p_restaurant: FREE }], ['platform_team_list', {}], ['platform_qr_scans', { p_from: '2026-01-01', p_to: '2026-01-02', p_restaurant: null }], ['platform_qr_scans_live', {}]]) {
        assert.equal((await rpc(freeOwner, fn, args)).error?.code, '42501', `${fn} refuses a restaurant owner`);
        assert.ok((await rpc(anon, fn, args)).error, `${fn} refuses the public key`);
      }
      assert.ok((await rpc(freeOwner, 'platform_create_customer', { p_name: 'X', p_slug: 'x-restaurant', p_plan: 'free' })).error);
    });

    test('lists customers with filters, and shows one in full', async () => {
      const all = (await rpc(ops, 'platform_customers', { p_filters: { limit: 200 } })).data;
      assert.ok(all.total >= 8 && all.customers.some((c) => c.slug === 'e2e-free' && c.plan === 'free'));
      assert.deepEqual((await rpc(ops, 'platform_customers', { p_filters: { plan: 'free', q: 'e2e-free' } })).data.customers.map((c) => c.slug), ['e2e-free']);
      assert.equal((await rpc(ops, 'platform_customers', { p_filters: { q: '%' } })).data.total, 0, 'wildcards are escaped');
      const one = (await rpc(ops, 'platform_customer', { p_restaurant: FREE })).data;
      assert.equal(one.plan, 'free');
      assert.equal(one.team.length, 4);
      assert.equal(one.modules.filter((m) => m.isEnabled).length, 6);
      assert.ok(one.stats.dishes >= 5 && one.stats.tables >= 6);
      const overview = (await rpc(ops, 'platform_overview')).data;
      assert.ok(overview.customers >= 8 && overview.pro >= 1 && overview.free >= 1);
    });

    test('creates a customer on a plan, changes the plan and status, keeps CRM notes, and refuses bad input', async () => {
      const slug = `e2e-crm-${Date.now().toString(36)}`;
      const made = (await rpc(ops, 'platform_create_customer', { p_name: 'CRM Test Cafe', p_slug: slug, p_plan: 'free', p_contact: { contactName: 'Asha', contactEmail: 'Asha@Example.com', city: 'Surat', source: 'referral', notes: 'met at expo', status: 'trial' } })).data;
      try {
        assert.ok(made.id);
        let c = (await rpc(ops, 'platform_customer', { p_restaurant: made.id })).data;
        assert.deepEqual({ plan: c.plan, status: c.account.status, email: c.account.contactEmail, city: c.account.city }, { plan: 'free', status: 'trial', email: 'asha@example.com', city: 'Surat' });
        assert.equal(c.modules.filter((m) => m.isEnabled).length, 6);
        assert.equal((await admin.from('tables').select('*', { count: 'exact', head: true }).eq('restaurant_id', made.id)).count, 0, 'a new customer starts with no tables');

        c = (await rpc(ops, 'platform_set_plan', { p_restaurant: made.id, p_plan: 'pro' })).data;
        assert.equal(c.modules.filter((m) => m.isEnabled).length, 11, 'pro has every module');
        c = (await rpc(ops, 'platform_set_module', { p_restaurant: made.id, p_key: 'kitchen', p_enabled: false, p_label: { en: 'Pass' } })).data;
        assert.deepEqual(c.modules.find((m) => m.key === 'kitchen'), { key: 'kitchen', isEnabled: false, sortOrder: 11, label: { en: 'Pass' } });
        c = (await rpc(ops, 'platform_update_customer', { p_restaurant: made.id, p_patch: { notes: 'signed up', contactPhone: '9876543210', city: null } })).data;
        assert.deepEqual({ notes: c.account.notes, phone: c.account.contactPhone, city: c.account.city }, { notes: 'signed up', phone: '9876543210', city: null }, 'a null clears, a missing key keeps');

        c = (await rpc(ops, 'platform_set_status', { p_restaurant: made.id, p_status: 'suspended' })).data;
        assert.equal(c.isActive, false);
        assert.equal((await rpc(anon, 'guest_entry', { p_slug: slug })).data.status, 'inactive', 'a suspended customer\'s QR codes stop working');
        c = (await rpc(ops, 'platform_set_status', { p_restaurant: made.id, p_status: 'active' })).data;
        assert.equal((await rpc(anon, 'guest_entry', { p_slug: slug })).data.status, 'ok');

        for (const [args, message] of [
          [{ p_name: 'Dup', p_slug: slug, p_plan: 'free' }, 'slug-taken'],
          [{ p_name: 'Bad', p_slug: 'Bad Slug', p_plan: 'free' }, 'slug-invalid'],
          [{ p_name: 'Bad', p_slug: 'platform', p_plan: 'free' }, 'slug-invalid'],
          [{ p_name: 'Bad', p_slug: 'valid-slug-zz', p_plan: 'gold' }, 'plan-invalid'],
          [{ p_name: ' ', p_slug: 'valid-slug-zz', p_plan: 'free' }, 'name-required'],
        ]) assert.equal((await rpc(ops, 'platform_create_customer', args)).error.message, message);
        assert.equal((await rpc(ops, 'platform_set_status', { p_restaurant: made.id, p_status: 'banned' })).error.message, 'status-invalid');
      } finally {
        await admin.from('restaurants').delete().eq('id', made.id);
      }
    });
  });

  describe('account safety: an invitation never hands out another person account', () => {
    test('tells the server whether an address already has an account and how many OTHER restaurants it belongs to', async () => {
      const own = (await admin.rpc('operator_account_status', { p_email: 'owner@e2e-cafe.test', p_except: CAFE })).data;
      assert.deepEqual({ exists: own.userId !== null, confirmed: own.confirmed, other: own.otherMemberships }, { exists: true, confirmed: true, other: 0 }, 'its own restaurant does not count');
      assert.equal((await admin.rpc('operator_account_status', { p_email: 'OWNER@e2e-cafe.test', p_except: FREE })).data.otherMemberships, 1, 'any other restaurant does, whatever the letter case');
      assert.deepEqual((await admin.rpc('operator_account_status', { p_email: 'nobody-at-all@e2e-cafe.test' })).data, { userId: null, confirmed: false, otherMemberships: 0 });
    });

    test('is for the server own key only', async () => {
      assert.ok((await anon.rpc('operator_account_status', { p_email: 'owner@e2e-cafe.test' })).error);
      assert.equal((await cafeOwner.rpc('operator_account_status', { p_email: 'owner@e2e-free.test' })).error?.code, '42501', 'not even a signed-in owner can probe who has an account');
    });
  });

  describe('invoices', () => {
    const place = async (names, n) => {
      const placed = (await rpc(anon, 'place_order', {
        p_restaurant: BOOKS, p_table: null, p_lines: names.map((name) => ({ itemId: booksDishes[name], quantity: 1 })), p_instructions: '', p_promo: null, p_payment: 'upi',
        p_guest_name: 'Meera Joshi', p_guest_mobile: '9876543210', p_idempotency: `idem-books-${n}-${Date.now()}`, p_guest_key: guestKey(30 + n),
      })).data;
      assert.equal(placed.ok, true, JSON.stringify(placed));
      return placed.order.id;
    };
    const complete = async (id) => assert.equal((await booksKitchen.from('orders').update({ status: 'completed' }).eq('id', id)).error, null);
    let first, second, third;

    before(async () => {
      await admin.from('menu_items').delete().eq('restaurant_id', BOOKS).eq('name', 'Chai');
      const { data: cat } = await admin.from('categories').select('id').eq('restaurant_id', BOOKS).limit(1).single();
      const { data: chai } = await admin.from('menu_items').insert({ restaurant_id: BOOKS, category_id: cat.id, name: 'Chai', price: 21, sort_order: 99, is_available: true, is_popular: false, translations: {} }).select('id').single();
      booksDishes.Chai = chai.id;
      await admin.from('invoices').delete().eq('restaurant_id', BOOKS);
      await admin.from('invoice_counters').delete().eq('restaurant_id', BOOKS);
      await admin.from('restaurants').update({ legal_name: null, gstin: null, address_line: null, state: null }).eq('id', BOOKS);
      [first, second, third] = [await place(['Chai'], 1), await place(['Paneer Tikka', 'Dal Makhani'], 2), await place(['Butter Naan'], 3)];
    });

    test('needs the order served and the restaurant\'s business details first', async () => {
      assert.equal((await rpc(booksOwner, 'invoice_issue', { p_order: first })).error?.message, 'order-not-completed');
      await complete(first);
      assert.equal((await rpc(booksOwner, 'invoice_issue', { p_order: first })).error?.message, 'business-details-missing');
      const saved = await booksOwner.from('restaurants').update({ legal_name: 'E2E Books Pvt Ltd', gstin: '24ABCDE1234F1Z5', address_line: '12 Ring Road', city: 'Surat', state: 'Gujarat', pincode: '395001', fssai_number: '12345678901234' }).eq('id', BOOKS);
      assert.equal(saved.error, null, saved.error?.message);
      assert.ok((await booksOwner.from('restaurants').update({ gstin: '24abc' }).eq('id', BOOKS)).error, 'a malformed GSTIN is refused');
      assert.ok((await booksOwner.from('restaurants').update({ fssai_number: '123' }).eq('id', BOOKS)).error, 'a malformed FSSAI number is refused');
    });

    test('numbers invoices per financial year within the 16-character legal limit, and splits the tax', async () => {
      const inv = (await rpc(booksOwner, 'invoice_issue', { p_order: first })).data;
      assert.match(inv.number, /^INV\/\d\d-\d\d\/000001$/);
      assert.ok(inv.number.length <= 16, 'at most 16 characters');
      assert.deepEqual({ cgst: inv.totals.cgst, sgst: inv.totals.sgst, igst: inv.totals.igst, total: inv.totals.total, taxable: inv.totals.taxableValue }, { cgst: 0.53, sgst: 0.52, igst: 0, total: 22.05, taxable: 21 }, '₹1.05 tax splits 0.53 + 0.52, never a lost paisa');
      assert.equal(inv.seller.gstin, '24ABCDE1234F1Z5');
      assert.equal(inv.seller.sac, '996331');
      assert.equal(inv.buyer.name, 'Meera Joshi');
      assert.deepEqual(inv.lines.map((l) => [l.name, l.quantity, l.amount]), [['Chai', 1, 21]]);
      const again = (await rpc(booksOwner, 'invoice_issue', { p_order: first })).data;
      assert.equal(again.id, inv.id, 'asking again returns the same invoice');
      const [m, y] = [new Date().getMonth() + 1, new Date().getFullYear()];
      const start = m >= 4 ? y : y - 1;
      assert.equal(inv.fiscalYear, `${String(start % 100).padStart(2, '0')}-${String((start + 1) % 100).padStart(2, '0')}`);
    });

    test('an interstate business buyer is charged IGST; numbers keep counting; the invoice equals the order', async () => {
      await complete(second);
      const inter = (await rpc(booksOwner, 'invoice_issue', { p_order: second, p_buyer: { name: 'Mumbai Caterers', gstin: '27AAPFU0939F1ZV' } })).data;
      assert.match(inter.number, /000002$/);
      assert.deepEqual({ cgst: inter.totals.cgst, sgst: inter.totals.sgst, igst: inter.totals.igst }, { cgst: 0, sgst: 0, igst: 27 });
      assert.equal(inter.totals.total, 567);
      assert.equal((await rpc(booksOwner, 'invoice_issue', { p_order: second, p_buyer: { gstin: 'nonsense' } })).data.id, inter.id, 'already issued: unchanged');
      await complete(third);
      assert.equal((await rpc(booksOwner, 'invoice_issue', { p_order: third, p_buyer: { gstin: 'bad' } })).error?.message, 'buyer-gstin-invalid');
      const { data: o } = await admin.from('orders').select('total_amount, tax_amount').eq('id', second).single();
      assert.equal(Number(o.total_amount), inter.totals.total);
    });

    test('searches, summarises, and cancels with a reason (a cancelled invoice keeps its number and leaves the totals)', async () => {
      const all = (await rpc(booksOwner, 'invoice_search', { p_restaurant: BOOKS })).data;
      assert.equal(all.invoices.length, 2);
      assert.equal(all.summary.count, 2);
      assert.equal(all.summary.total, 589.05);
      assert.deepEqual((await rpc(booksOwner, 'invoice_search', { p_restaurant: BOOKS, p_filters: { q: 'Mumbai' } })).data.invoices.map((i) => i.number.slice(-6)), ['000002']);
      assert.equal((await rpc(booksOwner, 'invoice_search', { p_restaurant: BOOKS, p_filters: { q: '000001' } })).data.invoices.length, 1);
      const one = all.invoices.find((i) => i.number.endsWith('000002'));
      assert.equal((await rpc(booksOwner, 'invoice_cancel', { p_invoice: one.id, p_reason: ' ' })).error?.message, 'reason-required');
      const cancelled = (await rpc(booksOwner, 'invoice_cancel', { p_invoice: one.id, p_reason: 'Wrong buyer' })).data;
      assert.equal(cancelled.status, 'cancelled');
      assert.equal(cancelled.number, one.number);
      const after = (await rpc(booksOwner, 'invoice_search', { p_restaurant: BOOKS })).data;
      assert.equal(after.summary.count, 1);
      assert.equal(after.summary.total, 22.05);
      assert.equal((await rpc(booksOwner, 'invoice_for_order', { p_order: first })).data.number.slice(-6), '000001');
    });

    test('is for owners and managers of the restaurant that has the module', async () => {
      assert.equal((await rpc(booksKitchen, 'invoice_issue', { p_order: third })).error?.code, '42501');
      assert.equal((await rpc(booksKitchen, 'invoice_search', { p_restaurant: BOOKS })).error?.code, '42501');
      assert.equal((await rpc(cafeOwner, 'invoice_search', { p_restaurant: BOOKS })).error?.code, '42501');
      assert.equal((await rpc(cafeOwner, 'invoice_issue', { p_order: third })).error?.code, '42501');
      assert.deepEqual((await cafeOwner.from('invoices').select('id').eq('restaurant_id', BOOKS)).data, []);
      assert.ok((await booksOwner.from('invoices').insert({ restaurant_id: BOOKS })).error, 'invoices are only ever made by the function');
      try {
        await admin.from('restaurant_modules').update({ is_enabled: false }).eq('restaurant_id', BOOKS).eq('module_key', 'invoices');
        assert.equal((await rpc(booksOwner, 'invoice_issue', { p_order: third })).error?.message, 'module-disabled');
      } finally {
        await admin.from('restaurant_modules').update({ is_enabled: true }).eq('restaurant_id', BOOKS).eq('module_key', 'invoices');
      }
    });
  });
});
