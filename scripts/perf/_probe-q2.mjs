import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './lib/env.mjs';
const env = loadEnv();
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const raju = 'ab7ae61d-7896-4d1d-a57d-9d2838bb0c2b';
const c = (await db.from('categories').select('*').eq('restaurant_id', raju).order('sort_order'));
console.log('categories', c.data.length, Object.keys(c.data[0]).join('|'));
const m = (await db.from('menu_items').select('*').eq('restaurant_id', raju).order('sort_order'));
console.log('items', m.data.length, Object.keys(m.data[0]).join('|'), 'with photo', m.data.filter((d) => d.image_url).length);
console.log(JSON.stringify(m.data[0]).slice(0, 600));
for (const t of ['item_options', 'option_groups', 'menu_item_options', 'combo_groups', 'offers']) { const r = await db.from(t).select('*', { count: 'exact', head: true }).eq('restaurant_id', raju); console.log(t, r.error?.message ?? r.count); }
const p = await db.from('restaurants').select('*').eq('slug', 'e2e-perf').maybeSingle(); console.log('perf', p.data?.id ? 'exists' : 'missing', p.data && Object.keys(p.data).join('|'));
const o = await db.from('orders').select('status', { count: 'exact', head: true }).eq('restaurant_id', env.E2E_PERF_ID); console.log('perf orders', o.count);
