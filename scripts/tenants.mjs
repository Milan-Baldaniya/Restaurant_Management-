#!/usr/bin/env node
// Operator tool for the live Supabase project: create restaurants (tenants) and their staff, and set up isolated test tenants.
// Uses the service-role key from .env.local, so it only ever runs on a machine you trust. It prints no secrets.
//
//   node scripts/tenants.mjs list
//   node scripts/tenants.mjs create <slug> "<Restaurant name>" <owner-email> [password] [free|pro]
//   node scripts/tenants.mjs plan <slug> <free|pro>                    change a restaurant's plan (its modules follow)
//   node scripts/tenants.mjs platform-staff <email> [owner|support]   add a person to the company team (the /platform portal)
//   node scripts/tenants.mjs add-user <slug> <email> <owner|manager|kitchen|waiter> [password]
//   node scripts/tenants.mjs grant <slug> <existing-email> <owner|manager|kitchen|waiter>
//   node scripts/tenants.mjs modules <slug>                            show a restaurant's modules
//   node scripts/tenants.mjs modules <slug> all                        every module, standard names and order
//   node scripts/tenants.mjs modules <slug> overview,menu=Dishes,settings   only these, in this order, optionally renamed (English)
//   node scripts/tenants.mjs e2e-setup      two test restaurants (e2e-bistro, e2e-cafe) with one account per role
//   node scripts/tenants.mjs e2e-teardown [names]   removes the named test restaurants (or every "e2e-*" one) and their test accounts
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const ROLES = ['owner', 'manager', 'kitchen', 'waiter'];
const MODULES = ['overview', 'orders', 'menu', 'offers', 'reviews', 'tables', 'staff', 'activity', 'settings', 'kitchen'];

function loadEnv() {
  const out = {};
  for (const file of ['.env', '.env.local']) {
    const path = `${ROOT}${file}`;
    if (!fs.existsSync(path)) continue;
    for (const line of fs.readFileSync(path, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (see .env and .env.local).');
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const must = (result, what) => {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
};
const newPassword = () => crypto.randomBytes(18).toString('base64url');

async function findUserByEmail(email) {
  // Admin API has no lookup by email; the user list of a small project is a single page.
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function ensureUser(email, password) {
  const existing = await findUserByEmail(email);
  if (existing) return { user: existing, created: false, password: null };
  const pw = password || newPassword();
  const { data, error } = await db.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  return { user: data.user, created: true, password: pw };
}

async function restaurantBySlug(slug) {
  return must(await db.from('restaurants').select('id, name, slug, is_active').eq('slug', slug).maybeSingle(), `restaurant ${slug}`);
}

async function addMember(restaurantId, user, role, name) {
  must(
    await db.rpc('staff_add_member', { p_restaurant: restaurantId, p_user: user.id, p_email: user.email, p_name: name ?? null, p_role: role, p_invited_by: null }),
    `add member ${user.email}`,
  );
}

async function createTenant(slug, name, ownerEmail, ownerPassword, { sample = false, tables = 0, plan = 'pro' } = {}) {
  if (await restaurantBySlug(slug)) throw new Error(`The slug "${slug}" is already taken.`);
  const restaurant = must(await db.from('restaurants').insert({ slug, name }).select('id').single(), 'create restaurant');
  // A real customer starts with no tables (the owner adds the ones he prints); the test tenants below ask for table 0 and tables 1-5, which the live specs rely on.
  if (tables > 0) must(await db.from('tables').insert(Array.from({ length: tables + 1 }, (_, n) => ({ restaurant_id: restaurant.id, table_number: n }))), 'create tables');
  // New restaurants start on the free plan (menu only); this tool gives them the plan asked for, 'pro' unless told otherwise.
  must(await db.rpc('operator_set_plan', { p_restaurant: restaurant.id, p_plan: plan }), 'set plan');
  const owner = await ensureUser(ownerEmail, ownerPassword);
  await addMember(restaurant.id, owner.user, 'owner', null);
  if (sample) await seedSample(restaurant.id);
  return { id: restaurant.id, owner };
}

async function seedSample(restaurantId) {
  const cats = must(
    await db
      .from('categories')
      .insert([
        { restaurant_id: restaurantId, name: 'Starters', sort_order: 1, translations: { hi: { name: 'स्टार्टर' }, gu: { name: 'સ્ટાર્ટર' } } },
        { restaurant_id: restaurantId, name: 'Mains', sort_order: 2, translations: { hi: { name: 'मुख्य व्यंजन' } } },
      ])
      .select('id, name'),
    'seed categories',
  );
  const id = (n) => cats.find((c) => c.name === n).id;
  // Every row carries every key: a bulk insert sends null for a key some rows leave out.
  const dish = (category, sort_order, name, description, price, dietary, extra = {}) => ({
    restaurant_id: restaurantId, category_id: id(category), sort_order, name, description, price, dietary,
    is_available: true, is_popular: false, translations: {}, ...extra,
  });
  must(
    await db.from('menu_items').insert([
      dish('Starters', 1, 'Paneer Tikka', 'Charred cottage cheese', 280, 'veg', { is_popular: true, translations: { hi: { name: 'पनीर टिक्का' }, gu: { name: 'પનીર ટિક્કા' } } }),
      dish('Starters', 2, 'Chicken 65', 'Spiced fried chicken', 320, 'non_veg'),
      dish('Mains', 1, 'Dal Makhani', 'Slow-cooked black lentils', 260, 'veg'),
      dish('Mains', 2, 'Butter Naan', null, 60, 'veg'),
      dish('Mains', 3, 'Sold Out Special', 'Never available', 500, 'veg', { is_available: false }),
    ]),
    'seed dishes',
  );
  must(
    await db.from('offers').insert({ restaurant_id: restaurantId, code: 'SAVE10', title: 'Ten percent off', description: 'On orders over 200', percent_off: 10, min_subtotal: 200, max_discount: 100 }),
    'seed offer',
  );
}

async function deleteTenant(slug) {
  if (!slug.startsWith('e2e-')) throw new Error('Refusing to delete a restaurant whose slug does not start with "e2e-".');
  const restaurant = await restaurantBySlug(slug);
  if (!restaurant) return;
  must(await db.from('restaurants').delete().eq('id', restaurant.id), `delete ${slug}`);
}

/** Deletes test accounts: those of the named test restaurants, or every `@e2e-*.test` account when no names are given. */
async function deleteTestUsers(names) {
  const wanted = names ? new Set(names.map((n) => `@e2e-${n}.test`)) : null;
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    for (const u of data.users) {
      const email = (u.email ?? '').toLowerCase();
      const domain = email.slice(email.indexOf('@'));
      if (/^@e2e-[a-z0-9-]+\.test$/.test(domain) && (!wanted || wanted.has(domain))) await db.auth.admin.deleteUser(u.id);
    }
    if (data.users.length < 200) break;
  }
}

function writeLocalEnv(entries) {
  const path = `${ROOT}.env.local`;
  let text = fs.existsSync(path) ? fs.readFileSync(path, 'utf8') : '';
  for (const [key, value] of Object.entries(entries)) {
    const line = `${key}=${value}`;
    text = new RegExp(`^${key}=`, 'm').test(text) ? text.replace(new RegExp(`^${key}=.*$`, 'm'), line) : `${text.replace(/\s*$/, '\n')}${line}\n`;
  }
  fs.writeFileSync(path, text);
}

const [, , command, ...args] = process.argv;

try {
  if (command === 'list') {
    const rows = must(await db.from('restaurants').select('slug, name, is_active, created_at').order('created_at'), 'list');
    for (const r of rows) {
      const { count } = await db.from('restaurant_users').select('*', { count: 'exact', head: true }).eq('restaurant_id', (await restaurantBySlug(r.slug)).id);
      console.log(`${r.slug.padEnd(28)} ${r.name.padEnd(28)} ${r.is_active ? 'active' : 'off'}  team: ${count}`);
    }
  } else if (command === 'create') {
    const [slug, name, email, password, plan = 'pro'] = args;
    if (!slug || !name || !email || !['free', 'pro'].includes(plan)) throw new Error('usage: create <slug> "<name>" <owner-email> [password] [free|pro]');
    const { id, owner } = await createTenant(slug, name, email, password, { plan });
    console.log(`Created ${slug} (${id}). Owner: ${email}${owner.created ? `, new account${owner.password ? `, password: ${owner.password}` : ''}` : ', existing account'}`);
  } else if (command === 'add-user') {
    const [slug, email, role, password] = args;
    if (!slug || !email || !ROLES.includes(role)) throw new Error(`usage: add-user <slug> <email> <${ROLES.join('|')}> [password]`);
    const restaurant = await restaurantBySlug(slug);
    if (!restaurant) throw new Error(`No restaurant "${slug}".`);
    const u = await ensureUser(email, password);
    await addMember(restaurant.id, u.user, role, null);
    console.log(`${email} is now ${role} at ${slug}${u.created ? `; new account, password: ${u.password}` : '; existing account'}`);
  } else if (command === 'grant') {
    const [slug, email, role] = args;
    if (!slug || !email || !ROLES.includes(role)) throw new Error(`usage: grant <slug> <existing-email> <${ROLES.join('|')}>`);
    const restaurant = await restaurantBySlug(slug);
    const user = await findUserByEmail(email);
    if (!restaurant) throw new Error(`No restaurant "${slug}".`);
    if (!user) throw new Error(`No account with email ${email}. Ask them to be created first with add-user.`);
    await addMember(restaurant.id, user, role, null);
    console.log(`${email} is now ${role} at ${slug}.`);
  } else if (command === 'modules') {
    const [slug, spec] = args;
    const restaurant = slug ? await restaurantBySlug(slug) : null;
    if (!restaurant) throw new Error('usage: modules <slug> [all | key[=Label],key[=Label],...]  (keys: ' + MODULES.join(', ') + ')');
    if (spec) {
      const wanted = spec === 'all' ? MODULES.map((key) => ({ key, label: null })) : spec.split(',').map((token) => { const [key, ...rest] = token.split('='); return { key: key.trim(), label: rest.join('=').trim() || null }; });
      for (const w of wanted) if (!MODULES.includes(w.key)) throw new Error(`Unknown module "${w.key}". Modules: ${MODULES.join(', ')}`);
      const rows = MODULES.map((key) => {
        const position = wanted.findIndex((w) => w.key === key);
        return { restaurant_id: restaurant.id, module_key: key, is_enabled: position >= 0, sort_order: position >= 0 ? position + 1 : 100 + MODULES.indexOf(key), label: position >= 0 && wanted[position].label ? { en: wanted[position].label } : {} };
      });
      must(await db.from('restaurant_modules').upsert(rows, { onConflict: 'restaurant_id,module_key' }), 'update modules');
    }
    const shown = must(await db.from('restaurant_modules').select('module_key, is_enabled, sort_order, label').eq('restaurant_id', restaurant.id).order('sort_order'), 'modules');
    for (const m of shown) console.log(`${m.is_enabled ? 'on ' : 'off'}  ${String(m.sort_order).padStart(3)}  ${m.module_key.padEnd(10)} ${Object.keys(m.label).length ? JSON.stringify(m.label) : ''}`);
  } else if (command === 'plan') {
    const [slug, plan] = args;
    const restaurant = slug ? await restaurantBySlug(slug) : null;
    if (!restaurant || !['free', 'pro'].includes(plan)) throw new Error('usage: plan <slug> <free|pro>');
    must(await db.rpc('operator_set_plan', { p_restaurant: restaurant.id, p_plan: plan }), 'set plan');
    console.log(`${slug} is now on the ${plan} plan; its modules were set to match.`);
  } else if (command === 'platform-staff') {
    const [email, role = 'owner', password] = args;
    if (!email || !['owner', 'support'].includes(role)) throw new Error('usage: platform-staff <email> [owner|support] [password]');
    const u = await ensureUser(email, password);
    must(await db.rpc('operator_add_platform_staff', { p_user: u.user.id, p_role: role, p_name: null }), 'add platform staff');
    console.log(`${email} is on the company team as ${role}${u.created ? `; new account, password: ${u.password}` : '; existing account'}. They sign in at /platform/login.`);
  } else if (command === 'e2e-setup') {
    // `bistro` and `cafe` belong to the database tests; the others give each test file (or agent) its own restaurant to change.
    // Naming restaurants resets only those, and keeps the shared password so the others keep working.
    const names = args.length ? args : ['bistro', 'cafe', 'live', 'menu', 'orders', 'team', 'free', 'platform'];
    for (const name of names) await deleteTenant(`e2e-${name}`);
    await deleteTestUsers(args.length ? names : undefined);
    const password = args.length && env.E2E_PASSWORD ? env.E2E_PASSWORD : `E2e-${newPassword()}`;
    const entries = { E2E_PASSWORD: password };
    for (const name of names) {
      if (name === 'platform') {
        // Not a restaurant: a company-side account for the portal tests (ops@e2e-platform.test).
        const u = await ensureUser('ops@e2e-platform.test', password);
        must(await db.rpc('operator_add_platform_staff', { p_user: u.user.id, p_role: 'owner', p_name: 'E2E Ops' }), 'platform staff');
        continue;
      }
      const slug = `e2e-${name}`;
      const domain = `${slug}.test`;
      const { id } = await createTenant(slug, `E2E ${name[0].toUpperCase()}${name.slice(1)}`, `owner@${domain}`, password, { sample: name !== 'cafe', tables: 5, plan: name === 'free' ? 'free' : 'pro' });
      for (const role of ROLES.filter((r) => r !== 'owner')) {
        const u = await ensureUser(`${role}@${domain}`, password);
        await addMember(id, u.user, role, null);
      }
      entries[`E2E_${name.toUpperCase()}_ID`] = id;
    }
    writeLocalEnv(entries);
    console.log(`Test restaurants ready: ${names.map((n) => `e2e-${n}`).join(', ')} (all with a sample menu and the offer SAVE10, except e2e-cafe, which is empty).`);
    console.log('Accounts: owner|manager|kitchen|waiter@e2e-<name>.test. The shared password is E2E_PASSWORD in .env.local.');
  } else if (command === 'e2e-teardown') {
    // Naming restaurants removes only those (e2e-teardown scale); with no names, every e2e-* restaurant goes.
    const rows = args.length ? args.map((n) => ({ slug: `e2e-${n}` })) : must(await db.from('restaurants').select('slug').like('slug', 'e2e-%'), 'list e2e');
    for (const r of rows) await deleteTenant(r.slug);
    await deleteTestUsers(args.length ? args : undefined);
    console.log(`Removed ${rows.length} test restaurant(s) and their accounts.`);
  } else {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}
