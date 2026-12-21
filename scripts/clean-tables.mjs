// One-off clean-up of the customers' tables so that each restaurant has exactly the tables whose QR codes were printed (the PDFs in onboarding/), nothing else.
//   node scripts/clean-tables.mjs            dry run: prints what would change and changes nothing
//   node scripts/clean-tables.mjs --apply    writes a backup of every row it touches to onboarding/backups/, then does it
// It never changes a kept table's number or qr_token (the printed codes keep working): the only change to a kept row is is_active = true where listed below. A table
// is deleted only when it has no orders, waiter calls or reviews, and it stops without changing anything if any of them does. Table 0 (parcel) is not in the lists, so it stays.
// The lists were checked against the PDFs: every printed QR was decoded and matched to the database token by hash (docs/10-qr-standee.md, scripts/create-table-qr-pdf.mjs).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

/** slug -> the printed table numbers to keep, the extras to delete, and the kept tables that must be switched on. */
const PLAN = {
  'mr-ghughra-wala': { keep: [1, 2, 3], remove: [4, 5], activate: [1, 2, 3] },
  'patel-dosa': { keep: [1, 2, 3, 4, 5, 6, 7], remove: [], activate: [] },
  'mr-jk-chole-kulcha': { keep: [1, 2, 3, 4], remove: [5, 6], activate: [] },
  'shri-radhe-locho-live-khaman': { keep: [1, 2, 3], remove: [4, 5, 6], activate: [] },
  'dev-cheese-aloopuri': { keep: [1, 2, 3, 4], remove: [5, 6], activate: [] },
  'ramdut-idli-menduvada-dosa': { keep: [1, 2], remove: [], activate: [] },
  'gitas-fast-food-punagam': { keep: [1, 2, 3, 4], remove: [], activate: [] },
};

const apply = process.argv.includes('--apply');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const fingerprint = (token) => crypto.createHash('sha256').update(token).digest('hex').slice(0, 10);
const fail = (message) => {
  console.error(`STOPPED, nothing changed: ${message}`);
  process.exit(1);
};

const actions = [];
const snapshot = [];
for (const [slug, plan] of Object.entries(PLAN)) {
  const { data: restaurant } = await db.from('restaurants').select('id, name').eq('slug', slug).maybeSingle();
  if (!restaurant) fail(`no restaurant "${slug}"`);
  const { data: tables, error } = await db.from('tables').select('id, table_number, is_active, qr_token, label').eq('restaurant_id', restaurant.id).order('table_number');
  if (error) fail(error.message);
  const byNumber = new Map(tables.map((t) => [t.table_number, t]));
  for (const n of plan.keep) if (!byNumber.has(n)) fail(`${slug}: the printed table ${n} does not exist`);

  console.log(`\n${restaurant.name} (${slug})`);
  for (const t of tables) {
    const keep = plan.keep.includes(t.table_number);
    const remove = plan.remove.includes(t.table_number);
    const activate = plan.activate.includes(t.table_number) && !t.is_active;
    const what = remove ? 'DELETE' : activate ? 'KEEP, switch ON' : keep ? 'keep' : t.table_number === 0 ? 'keep (parcel, not printed)' : 'NOT IN THE PLAN, left alone';
    console.log(`  T${t.table_number}  active=${t.is_active}  token ${fingerprint(t.qr_token)}…  ${what}`);
  }
  for (const n of plan.remove) {
    const t = byNumber.get(n);
    if (!t) continue;
    const [orders, calls, reviews] = await Promise.all([
      db.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id).eq('table_id', t.id),
      db.from('waiter_calls').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id).eq('table_number', n),
      db.from('guest_reviews').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurant.id).eq('table_number', n),
    ]);
    const used = (orders.count ?? 0) + (calls.count ?? 0) + (reviews.count ?? 0);
    if (used > 0) fail(`${slug}: table ${n} has ${orders.count} orders, ${calls.count} waiter calls, ${reviews.count} reviews`);
    actions.push({ kind: 'delete', slug, restaurantId: restaurant.id, row: t });
  }
  for (const n of plan.activate) {
    const t = byNumber.get(n);
    if (t && !t.is_active) actions.push({ kind: 'activate', slug, restaurantId: restaurant.id, row: t });
  }
  snapshot.push(...plan.keep.map((n) => ({ slug, restaurantId: restaurant.id, number: n, fingerprint: fingerprint(byNumber.get(n).qr_token) })));
}

const deletes = actions.filter((a) => a.kind === 'delete').length;
const activations = actions.filter((a) => a.kind === 'activate').length;
console.log(`\n${deletes} tables to delete, ${activations} to switch on, ${snapshot.length} printed tables to keep untouched.`);
if (!apply) {
  console.log('Dry run: nothing was changed. Run again with --apply to do it.');
  process.exit(0);
}

const dir = path.join('onboarding', 'backups');
fs.mkdirSync(dir, { recursive: true });
const backup = path.join(dir, `tables-before-clean-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
fs.writeFileSync(backup, JSON.stringify(actions.map((a) => ({ kind: a.kind, slug: a.slug, restaurantId: a.restaurantId, row: a.row })), null, 2));
console.log(`Backup written: ${backup}`);

for (const a of actions) {
  const query = db.from('tables');
  const { error } = a.kind === 'delete' ? await query.delete().eq('id', a.row.id) : await query.update({ is_active: true }).eq('id', a.row.id);
  if (error) fail(`${a.kind} ${a.slug} T${a.row.table_number}: ${error.message} (the backup is in ${backup}; earlier steps of this run stay done)`);
  console.log(`${a.kind === 'delete' ? 'deleted' : 'switched on'} ${a.slug} T${a.row.table_number}`);
}

// The proof that no printed code changed: every kept table's secret, as a fingerprint, must be what it was.
let changed = 0;
for (const s of snapshot) {
  const { data } = await db.from('tables').select('qr_token').eq('restaurant_id', s.restaurantId).eq('table_number', s.number).maybeSingle();
  if (!data || fingerprint(data.qr_token) !== s.fingerprint) {
    changed++;
    console.error(`!! ${s.slug} T${s.number}: the secret is not what it was`);
  }
}
console.log(changed === 0 ? `Checked: all ${snapshot.length} printed tables still have the same number and secret.` : `${changed} printed tables CHANGED: restore from ${backup}`);
process.exit(changed === 0 ? 0 : 1);
