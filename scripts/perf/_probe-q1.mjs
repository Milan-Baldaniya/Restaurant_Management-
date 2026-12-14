import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './lib/env.mjs';
const env = loadEnv();
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const r = (await db.from('restaurants').select('id, slug, name, is_active').in('slug', ['raju', 'patel-fastfood', 'e2e-live', 'e2e-perf'])).data;
console.log(r);
for (const x of r) { const t = (await db.from('tables').select('*').eq('restaurant_id', x.id)); console.log(x.slug, t.error?.message ?? t.data.map((d) => d.table_number + (d.label ? ':' + d.label : '') + (d.qr_token || d.token ? '(tok)' : '')).join(','), t.data?.[0] ? Object.keys(t.data[0]).join('|') : ''); }
