#!/usr/bin/env node
// Measures how the screens' database calls behave on a big restaurant, so "it scales" is a number, not a claim.
//   node scripts/tenants.mjs e2e-setup scale     a test restaurant (never a real one)
//   node scripts/scale-test.mjs seed             100,000 orders, 300,000 lines, 312 dishes (about 140 MB; takes a few minutes)
//   node scripts/scale-test.mjs measure          execution time of every screen's call, median of 3 runs
//   node scripts/scale-test.mjs advisors         Supabase's own security and performance linter
//   node scripts/tenants.mjs e2e-teardown        removes the test restaurants and everything in them
import { get, sql } from './lib/management-api.mjs';

const RID = `(select id from public.restaurants where slug = 'e2e-scale')`;

async function seed() {
  const existing = (await sql(`select count(*)::int n from public.orders where restaurant_id = ${RID}`))[0].n;
  if (existing > 0) throw new Error(`e2e-scale already has ${existing} orders. Reset it first: node scripts/tenants.mjs e2e-setup scale`);

  await sql(`
    insert into public.categories (restaurant_id, name, sort_order) select ${RID}, 'Category ' || c, 10 + c from generate_series(1, 12) c;
    insert into public.menu_items (restaurant_id, category_id, name, description, price, dietary, is_available, is_popular, sort_order)
    select ${RID}, cat.id, 'Dish ' || g || ' ' || (array['Paneer','Chicken','Dal','Biryani','Naan','Thali','Kebab','Curry'])[1 + g % 8],
           'Description of dish ' || g, 40 + (g * 7 % 460), (array['veg','non_veg','egg'])[1 + g % 3], g % 11 <> 0, g % 9 = 0, g
      from generate_series(1, 300) g
      join (select id, row_number() over (order by sort_order) rn from public.categories where restaurant_id = ${RID} and name like 'Category %') cat on cat.rn = 1 + (g % 12);`);
  console.log('dishes done');

  for (let chunk = 0; chunk < 10; chunk++) {
    const from = chunk * 10000 + 1, to = (chunk + 1) * 10000;
    await sql(`
      with r as (select id from public.restaurants where slug = 'e2e-scale'),
      tids as (select array_agg(id order by table_number) a from public.tables where restaurant_id = (select id from r))
      insert into public.orders (id, restaurant_id, order_number, status, customer_name, customer_mobile, table_id, payment_method, payment_status,
        subtotal, discount_amount, tax_amount, tax_rate_bps, total_amount, instructions, guest_key, created_at, accepted_at, closed_at)
      select gen_random_uuid(), r.id, g,
        case when g > 99988 then 'pending'::public.order_status when g % 20 = 0 then 'cancelled'::public.order_status else 'completed'::public.order_status end,
        'Guest ' || (g % 5000), '9' || lpad((g * 7919 % 1000000000)::text, 9, '0'), tids.a[1 + g % 6],
        case when g % 3 = 0 then 'upi' else 'cash' end, 'pending',
        (50 + g * 37 % 1500)::numeric, 0, round((50 + g * 37 % 1500) * 0.05, 2), 500, (50 + g * 37 % 1500)::numeric + round((50 + g * 37 % 1500) * 0.05, 2), '',
        'seed-guest-' || lpad((g % 20000)::text, 8, '0') || 'xxxxxxxxxxxxxxxxxxxxxxxx',
        now() - ((100000 - g) * interval '5 minutes'),
        case when g > 99988 then null else now() - ((100000 - g) * interval '5 minutes') + interval '1 minute' end,
        case when g > 99988 then null else now() - ((100000 - g) * interval '5 minutes') + interval '18 minutes' end
      from r, tids, generate_series(${from}, ${to}) g;
      insert into public.order_items (order_id, restaurant_id, menu_item_id, name, price, quantity, created_at)
      select o.id, o.restaurant_id, null, (array['Paneer Tikka','Dal Makhani','Butter Naan','Chicken 65','Veg Biryani'])[1 + (o.order_number + k) % 5],
             60 + (o.order_number + k) % 300, 1 + (o.order_number + k) % 3, o.created_at
        from public.orders o cross join generate_series(0, 2) k
       where o.restaurant_id = ${RID} and o.order_number between ${from} and ${to};`);
    console.log(`orders ${from}-${to} done`);
  }
  await sql(`insert into public.order_counters (restaurant_id, last_number) values (${RID}, 100000) on conflict (restaurant_id) do update set last_number = 100000;
             analyze public.orders; analyze public.order_items; analyze public.menu_items;`);
  console.log('seeded');
}

async function measure() {
  const ids = (await sql(`select r.id rid, ru.user_id uid from public.restaurants r join public.restaurant_users ru on ru.restaurant_id = r.id and ru.role = 'owner' where r.slug = 'e2e-scale'`))[0];
  if (!ids) throw new Error('No e2e-scale restaurant. Run: node scripts/tenants.mjs e2e-setup scale && node scripts/scale-test.mjs seed');
  const claims = `select set_config('request.jwt.claims', json_build_object('sub','${ids.uid}','role','authenticated','email','owner@e2e-scale.test')::text, true);`;
  const week = new Date(Date.now() - 7 * 86400000).toISOString();
  const cases = [
    ['dashboard (admin_overview)', `public.admin_overview('${ids.rid}')`],
    ['kitchen board (kitchen_snapshot)', `public.kitchen_snapshot('${ids.rid}')`],
    ['orders: newest 50, all time', `public.admin_orders('${ids.rid}', '{}'::jsonb)`],
    ['orders: completed, last 7 days', `public.admin_orders('${ids.rid}', '{"status":["completed"],"from":"${week}"}'::jsonb)`],
    ['orders: search order number', `public.admin_orders('${ids.rid}', '{"q":"#99000"}'::jsonb)`],
    ['orders: search guest name', `public.admin_orders('${ids.rid}', '{"q":"Guest 1234"}'::jsonb)`],
    ['orders: search dish name', `public.admin_orders('${ids.rid}', '{"q":"paneer"}'::jsonb)`],
    ['guest: menu of 300+ dishes', `public.guest_menu('${ids.rid}')`],
    ['guest: my orders (one device)', `public.guest_orders('${ids.rid}', 'seed-guest-00000007xxxxxxxxxxxxxxxxxxxxxxxx')`],
  ];
  console.log('Execution time per call, median of 3 (ms):\n');
  for (const [label, call] of cases) {
    const times = [];
    for (let i = 0; i < 3; i++) times.push((await sql(`${claims} explain (analyze, format json) select ${call};`))[0]['QUERY PLAN'][0]['Execution Time']);
    times.sort((a, b) => a - b);
    console.log(label.padEnd(36), times[1].toFixed(1).padStart(8));
  }
}

async function advisors() {
  for (const kind of ['security', 'performance']) {
    const { lints } = await get(`projects/{ref}/advisors/${kind}`);
    const groups = {};
    for (const l of lints) groups[`${l.level} ${l.name}`] = (groups[`${l.level} ${l.name}`] ?? 0) + 1;
    console.log(kind.toUpperCase(), JSON.stringify(groups));
  }
}

const command = process.argv[2];
const commands = { seed, measure, advisors };
if (!commands[command]) {
  console.log('usage: node scripts/scale-test.mjs seed | measure | advisors');
  process.exit(command ? 1 : 0);
}
commands[command]().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
