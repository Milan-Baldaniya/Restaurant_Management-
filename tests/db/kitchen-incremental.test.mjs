// The kitchen RPCs after the speed change (docs/perf/PROGRESS.md K1): kitchen_snapshot(p_restaurant, p_history), kitchen_orders(p_restaurant, p_ids) and
// kitchen_history(p_restaurant, p_limit). The old one-argument call must still work and answer exactly what the old function answered; the new
// ones must keep its security model (members of THIS restaurant only, kitchen module on, never anon).
// Every test runs inside one block that always ends in an exception, so nothing is stored (the module switch-off test included). The "old" answer
// is rebuilt in the block from the tables with the old function's own query, as the postgres role, and compared with what a real kitchen member gets.
// Run:  node --experimental-strip-types --no-warnings --test tests/db/kitchen-incremental.test.mjs   (needs the e2e tenants: node scripts/tenants.mjs e2e-setup)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEnv, sql } from '../../scripts/lib/management-api.mjs';

const MAIN = 'e2e-orders'; // many active and closed orders
const OTHER = 'e2e-perf'; // a second restaurant with its own orders and kitchen member

const OLD_SNAPSHOT = (history) => `jsonb_build_object(
    'active', coalesce((select jsonb_agg(app.order_json(o.id) order by o.created_at)
        from public.orders o where o.restaurant_id = r and o.status not in ('completed', 'cancelled')), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(app.order_json(h.id) order by h.created_at desc)
        from (select id, created_at from public.orders where restaurant_id = r and status in ('completed', 'cancelled') order by created_at desc limit ${history}) h), '[]'::jsonb),
    'waiterCalls', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'tableNumber', w.table_number, 'createdAt', w.created_at, 'acknowledgedAt', w.acknowledged_at) order by w.created_at)
        from public.waiter_calls w where w.restaurant_id = r and w.acknowledged_at is null), '[]'::jsonb))`;

// A JSON array of orders as a set: sorted by id, so two answers that differ only in the order of orders created in the same instant compare equal.
const SORTED = (expr) => `(select coalesce(jsonb_agg(e order by e ->> 'id'), '[]'::jsonb) from jsonb_array_elements(${expr}) e)`;

const AS = (user) => `perform set_config('request.jwt.claims', json_build_object('sub', ${user}, 'role', 'authenticated')::text, true); set local role authenticated;`;

const BLOCK = (body) => `
do $test$
declare
  r uuid; r2 uuid; u uuid; u2 uuid; expected jsonb; actual jsonb; ids uuid[]; foreign_ids uuid[]; closed_id uuid; n int;
begin
  select id into r from public.restaurants where slug = '${MAIN}';
  select id into r2 from public.restaurants where slug = '${OTHER}';
  if r is null or r2 is null then raise exception 'NO-E2E-TENANTS'; end if;
  select user_id into u from public.restaurant_users where restaurant_id = r and is_active and role = 'kitchen' limit 1;
  select user_id into u2 from public.restaurant_users where restaurant_id = r2 and is_active and role = 'kitchen' limit 1;
  ${body}
  raise exception 'KITCHEN-OK';
end
$test$;`;

const run = async (body) => {
  try {
    await sql(BLOCK(body));
    return 'completed-without-exception';
  } catch (error) {
    const text = String(error);
    if (text.includes('KITCHEN-OK')) return 'KITCHEN-OK';
    const detail = text.match(/(MISMATCH|WRONG)[^\\"]*/);
    return detail ? detail[0] : text.slice(0, 500);
  }
};

describe('kitchen RPCs: same answers, less sent, same security', () => {
  test('exactly one kitchen_snapshot exists (no ambiguous overload) and the old one-argument signature is gone', async () => {
    const result = await run(`
      select count(*) into n from pg_proc where proname = 'kitchen_snapshot' and pronamespace = 'public'::regnamespace;
      if n <> 1 then raise exception 'WRONG-overload-count-%', n; end if;
      if to_regprocedure('public.kitchen_snapshot(uuid)') is not null then raise exception 'WRONG-old-signature-still-there'; end if;
      if to_regprocedure('public.kitchen_snapshot(uuid, integer)') is null then raise exception 'WRONG-new-signature-missing'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('the old call kitchen_snapshot(restaurant) answers exactly what the old function answered', async () => {
    const result = await run(`
      expected := ${OLD_SNAPSHOT(200)};
      ${AS('u')}
      actual := public.kitchen_snapshot(r);
      if jsonb_array_length(expected -> 'active') = 0 then raise exception 'WRONG-fixture-has-no-active-orders'; end if;
      if jsonb_array_length(expected -> 'history') = 0 then raise exception 'WRONG-fixture-has-no-closed-orders'; end if;
      if (select array_agg(k order by k) from jsonb_object_keys(actual) k) is distinct from array['active', 'history', 'waiterCalls'] then raise exception 'WRONG-keys'; end if;
      if ${SORTED("actual -> 'active'")} is distinct from ${SORTED("expected -> 'active'")} then raise exception 'MISMATCH-active'; end if;
      if ${SORTED("actual -> 'history'")} is distinct from ${SORTED("expected -> 'history'")} then raise exception 'MISMATCH-history'; end if;
      if actual -> 'waiterCalls' is distinct from expected -> 'waiterCalls' then raise exception 'MISMATCH-waiterCalls'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('p_history = 0 leaves the closed orders out and changes nothing else', async () => {
    const result = await run(`
      expected := ${OLD_SNAPSHOT(200)};
      ${AS('u')}
      actual := public.kitchen_snapshot(r, 0);
      if actual -> 'history' is distinct from '[]'::jsonb then raise exception 'WRONG-history-not-empty'; end if;
      if ${SORTED("actual -> 'active'")} is distinct from ${SORTED("expected -> 'active'")} then raise exception 'MISMATCH-active'; end if;
      if actual -> 'waiterCalls' is distinct from expected -> 'waiterCalls' then raise exception 'MISMATCH-waiterCalls'; end if;
      -- A negative number means none too; null means the default (200).
      if public.kitchen_snapshot(r, -5) -> 'history' is distinct from '[]'::jsonb then raise exception 'WRONG-negative-history'; end if;
      if jsonb_array_length(public.kitchen_snapshot(r, null) -> 'history') <> jsonb_array_length(expected -> 'history') then raise exception 'WRONG-null-history'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('p_history = 5 returns the five newest closed orders', async () => {
    const result = await run(`
      expected := ${OLD_SNAPSHOT(5)};
      ${AS('u')}
      actual := public.kitchen_snapshot(r, 5);
      if jsonb_array_length(actual -> 'history') <> 5 then raise exception 'WRONG-history-count'; end if;
      if ${SORTED("actual -> 'history'")} is distinct from ${SORTED("expected -> 'history'")} then raise exception 'MISMATCH-history'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('kitchen_orders returns the per-order JSON of the snapshot, for the ids asked, and closed orders too', async () => {
    const result = await run(`
      expected := ${OLD_SNAPSHOT(200)};
      select array_agg((e ->> 'id')::uuid) into ids from (select e from jsonb_array_elements(expected -> 'active') e limit 10) x;
      select (e ->> 'id')::uuid into closed_id from jsonb_array_elements(expected -> 'history') e limit 1;
      ${AS('u')}
      actual := public.kitchen_orders(r, ids);
      if jsonb_array_length(actual) <> 10 then raise exception 'WRONG-count'; end if;
      if ${SORTED('actual')} is distinct from ${SORTED("(select jsonb_agg(e) from jsonb_array_elements(expected -> 'active') e where (e ->> 'id')::uuid = any (ids))")} then raise exception 'MISMATCH-orders'; end if;
      -- Asked for by id, a closed order comes back too (the board needs the final state of an order that just closed).
      actual := public.kitchen_orders(r, array[closed_id]);
      if jsonb_array_length(actual) <> 1 or actual -> 0 ->> 'status' not in ('completed', 'cancelled') then raise exception 'WRONG-closed-order'; end if;
      -- Nothing asked, nothing sent; ids that do not exist are simply absent.
      if public.kitchen_orders(r, '{}') is distinct from '[]'::jsonb then raise exception 'WRONG-empty'; end if;
      if public.kitchen_orders(r, null) is distinct from '[]'::jsonb then raise exception 'WRONG-null'; end if;
      if public.kitchen_orders(r, array[gen_random_uuid()]) is distinct from '[]'::jsonb then raise exception 'WRONG-unknown-id'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('kitchen_orders answers for at most 50 ids', async () => {
    const result = await run(`
      select array_agg(id) into ids from (select id from public.orders where restaurant_id = r order by created_at limit 80) x;
      if array_length(ids, 1) < 60 then raise exception 'WRONG-fixture-needs-60-orders'; end if;
      ${AS('u')}
      actual := public.kitchen_orders(r, ids);
      if jsonb_array_length(actual) <> 50 then raise exception 'WRONG-cap-%', jsonb_array_length(actual); end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('kitchen_orders matches ids inside the restaurant asked for only: another restaurant\'s order ids return nothing', async () => {
    const result = await run(`
      select array_agg(id) into foreign_ids from (select id from public.orders where restaurant_id = r2 limit 5) x;
      select array_agg(id) into ids from (select id from public.orders where restaurant_id = r limit 2) x;
      if foreign_ids is null or ids is null then raise exception 'WRONG-fixture'; end if;
      ${AS('u')}
      if public.kitchen_orders(r, foreign_ids) is distinct from '[]'::jsonb then raise exception 'WRONG-foreign-ids-answered'; end if;
      actual := public.kitchen_orders(r, ids || foreign_ids);
      if jsonb_array_length(actual) <> 2 then raise exception 'WRONG-mixed-ids-%', jsonb_array_length(actual); end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('a member of another restaurant, and a person who is nobody\'s member, are refused all three functions', async () => {
    const result = await run(`
      select array_agg(id) into ids from (select id from public.orders where restaurant_id = r limit 3) x;
      ${AS('u2')}
      begin perform public.kitchen_orders(r, ids); raise exception 'WRONG-orders-allowed-for-other-restaurant'; exception when sqlstate '42501' then null; end;
      begin perform public.kitchen_snapshot(r, 0); raise exception 'WRONG-snapshot-allowed-for-other-restaurant'; exception when sqlstate '42501' then null; end;
      begin perform public.kitchen_history(r, 10); raise exception 'WRONG-history-allowed-for-other-restaurant'; exception when sqlstate '42501' then null; end;
      reset role;
      ${AS('gen_random_uuid()')}
      begin perform public.kitchen_orders(r, ids); raise exception 'WRONG-orders-allowed-for-stranger'; exception when sqlstate '42501' then null; end;
      begin perform public.kitchen_history(r, 10); raise exception 'WRONG-history-allowed-for-stranger'; exception when sqlstate '42501' then null; end;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('with the kitchen module off all three are refused (module-disabled), as the snapshot always was', async () => {
    const result = await run(`
      select array_agg(id) into ids from (select id from public.orders where restaurant_id = r limit 3) x;
      update public.restaurant_modules set is_enabled = false where restaurant_id = r and module_key = 'kitchen';
      ${AS('u')}
      begin perform public.kitchen_snapshot(r, 0); raise exception 'WRONG-snapshot-allowed'; exception when others then if sqlerrm <> 'module-disabled' then raise; end if; end;
      begin perform public.kitchen_orders(r, ids); raise exception 'WRONG-orders-allowed'; exception when others then if sqlerrm <> 'module-disabled' then raise; end if; end;
      begin perform public.kitchen_history(r, 10); raise exception 'WRONG-history-allowed'; exception when others then if sqlerrm <> 'module-disabled' then raise; end if; end;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('kitchen_history returns the closed orders newest first, limited, and none for 0', async () => {
    const result = await run(`
      expected := ${OLD_SNAPSHOT(200)} -> 'history';
      ${AS('u')}
      actual := public.kitchen_history(r);
      if ${SORTED('actual')} is distinct from ${SORTED('expected')} then raise exception 'MISMATCH-history'; end if;
      if exists (select 1 from jsonb_array_elements(actual) e where e ->> 'status' not in ('completed', 'cancelled')) then raise exception 'WRONG-open-order-in-history'; end if;
      if exists (select 1 from (select (e ->> 'createdAt')::timestamptz t, lag((e ->> 'createdAt')::timestamptz) over (order by ord) p from jsonb_array_elements(actual) with ordinality x(e, ord)) s where p is not null and t > p) then raise exception 'WRONG-not-newest-first'; end if;
      if public.kitchen_history(r, 0) is distinct from '[]'::jsonb then raise exception 'WRONG-limit-0'; end if;
      if jsonb_array_length(public.kitchen_history(r, 3)) <> 3 then raise exception 'WRONG-limit-3'; end if;
      if jsonb_array_length(public.kitchen_history(r, 100000)) > 200 then raise exception 'WRONG-limit-not-capped'; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('anon cannot call them: no execute privilege, and a call as anon is refused', async () => {
    const result = await run(`
      if has_function_privilege('anon', 'public.kitchen_snapshot(uuid, integer)', 'execute')
         or has_function_privilege('anon', 'public.kitchen_orders(uuid, uuid[])', 'execute')
         or has_function_privilege('anon', 'public.kitchen_history(uuid, integer)', 'execute') then raise exception 'WRONG-anon-may-execute'; end if;
      if not (has_function_privilege('authenticated', 'public.kitchen_orders(uuid, uuid[])', 'execute') and has_function_privilege('service_role', 'public.kitchen_orders(uuid, uuid[])', 'execute')) then raise exception 'WRONG-staff-may-not-execute'; end if;
      set local role anon;
      begin perform public.kitchen_orders(r, '{}'); raise exception 'WRONG-anon-called-orders'; exception when sqlstate '42501' then null; end;
      begin perform public.kitchen_snapshot(r, 0); raise exception 'WRONG-anon-called-snapshot'; exception when sqlstate '42501' then null; end;
      begin perform public.kitchen_history(r, 1); raise exception 'WRONG-anon-called-history'; exception when sqlstate '42501' then null; end;`);
    assert.equal(result, 'KITCHEN-OK');
  });

  test('over the public API the anon key gets no answer from any of them', async () => {
    const env = loadEnv();
    const url = env.NEXT_PUBLIC_SUPABASE_URL;
    const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    assert.ok(url && key, 'needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY');
    const [{ id }] = await sql(`select id from public.restaurants where slug = '${MAIN}'`);
    for (const [fn, body] of [['kitchen_orders', { p_restaurant: id, p_ids: [] }], ['kitchen_snapshot', { p_restaurant: id }], ['kitchen_history', { p_restaurant: id }]]) {
      const response = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      assert.ok(response.status === 401 || response.status === 403, `${fn} answered anon with ${response.status}`);
    }
  });

  test('same security model as the old function: SECURITY DEFINER, empty search_path, stable, grants to staff and the server key only', async () => {
    const result = await run(`
      select count(*) into n from pg_proc p
       where p.pronamespace = 'public'::regnamespace and p.proname in ('kitchen_snapshot', 'kitchen_orders', 'kitchen_history')
         and p.prosecdef and p.provolatile = 's' and p.proconfig::text like '%search_path%'
         and p.proacl::text = (select k.proacl::text from pg_proc k where k.proname = 'kitchen_toggle_checked' and k.pronamespace = 'public'::regnamespace);
      if n <> 3 then raise exception 'WRONG-security-model-%', n; end if;`);
    assert.equal(result, 'KITCHEN-OK');
  });
});
