// S2/S4 probe against the live dummy-data project as the e2e-live owner (read-only): does the single boot query work under RLS, how big is it,
// and what do getClaims() (local) and getUser() (network) cost from this PC?  node docs/perf/staff-boot/probe.mjs   (no token is printed)
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = {};
for (const f of ['.env', '.env.local']) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Za-z_]\w*)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const COLS = 'id, name, slug, logo_url, is_active, brand_seed, currency, tax_rate_bps, enabled_locales, default_locale, timezone, require_table_token, plan, legal_name, gstin, address_line, city, state, pincode, fssai_number, invoice_prefix';

const { data: s, error: e } = await sb.auth.signInWithPassword({ email: 'owner@e2e-live.test', password: env.E2E_PASSWORD });
if (e) throw e;
const uid = s.user.id;

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const time = async (fn, n = 9) => {
  await fn(); // warm the connection
  const ms = [];
  for (let i = 0; i < n; i++) { const t = performance.now(); await fn(); ms.push(Math.round(performance.now() - t)); }
  return { median: median(ms), min: Math.min(...ms), max: Math.max(...ms) };
};

const boot = () => sb.from('restaurant_users').select(`role, restaurant_id, restaurants ( ${COLS}, restaurant_modules ( module_key, is_enabled, sort_order, label ) )`).eq('user_id', uid).eq('is_active', true);
const legacy = async () => {
  const a = await sb.from('restaurant_users').select('role, restaurant_id, restaurants ( id, name, slug )').eq('user_id', uid).eq('is_active', true);
  await sb.from('restaurants').select(COLS).eq('id', a.data[0].restaurant_id).maybeSingle();
  await sb.from('restaurant_modules').select('module_key, is_enabled, sort_order, label').eq('restaurant_id', a.data[0].restaurant_id).order('sort_order');
};

const one = await boot();
const out = {
  note: 'ms from this PC, N=9 after a warm-up, median [min-max]; the legacy chain is the three requests the staff start makes in a row',
  bootQueryOk: !one.error, rows: one.data?.length, modules: one.data?.[0]?.restaurants?.restaurant_modules?.length, bytes: JSON.stringify(one.data).length,
  bootQuery: await time(boot),
  legacyChainOfThree: await time(legacy),
  getClaimsLocal: await time(() => sb.auth.getClaims()),
  getUserNetwork: await time(() => sb.auth.getUser()),
};
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync('docs/perf/staff-boot/probe-result.json', JSON.stringify(out, null, 2));
process.exit(0);
