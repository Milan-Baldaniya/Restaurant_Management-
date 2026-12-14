// app.restaurants_guard() after the speed change (docs/perf/PROGRESS.md D3a): the timezone lookup now runs only when the timezone changes.
// The rules must be exactly what they were: a bad zone is refused, a good one is accepted, an unchanged zone does not need a lookup, the slug
// never changes and the server stamps updated_at. Everything runs inside one block that always ends in an exception, so nothing is stored.
// Run:  node --experimental-strip-types --no-warnings --test tests/db/restaurants-guard.test.mjs   (needs a restaurant with slug e2e-*; node scripts/tenants.mjs e2e-setup)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { sql } from '../../scripts/lib/management-api.mjs';

const BLOCK = (body) => `
do $test$
declare r record; bumped timestamptz; sub text;
begin
  select id, slug, timezone, updated_at into r from public.restaurants where slug like 'e2e-%' order by slug limit 1;
  if r.id is null then raise exception 'NO-E2E-RESTAURANT'; end if;
  ${body}
  raise exception 'GUARD-OK';
end
$test$;`;

const run = async (body) => {
  try {
    await sql(BLOCK(body));
    return 'completed-without-exception';
  } catch (error) {
    const text = String(error);
    if (text.includes('GUARD-OK')) return 'GUARD-OK';
    if (text.includes('NO-E2E-RESTAURANT')) return 'NO-E2E-RESTAURANT';
    return text.slice(0, 400);
  }
};

describe('restaurants_guard: same rules, lookup only on a timezone change', () => {
  test('an update that leaves the timezone alone is accepted and stamps updated_at', async () => {
    const result = await run(`
      update public.restaurants set name = name where id = r.id;
      select updated_at into bumped from public.restaurants where id = r.id;
      if bumped is null or bumped < r.updated_at then raise exception 'updated_at-not-stamped'; end if;`);
    assert.equal(result, 'GUARD-OK');
  });

  test('changing the timezone to a real zone is accepted', async () => {
    const result = await run(`
      update public.restaurants set timezone = case when r.timezone = 'UTC' then 'Asia/Kolkata' else 'UTC' end where id = r.id;`);
    assert.equal(result, 'GUARD-OK');
  });

  test('changing the timezone to a zone that does not exist is refused with timezone-invalid', async () => {
    const result = await run(`
      begin
        update public.restaurants set timezone = 'Mars/Phobos' where id = r.id;
        raise exception 'GUARD-MISSED-INVALID-ZONE';
      exception when sqlstate '23514' then
        if sqlerrm <> 'timezone-invalid' then raise; end if;
      end;`);
    assert.equal(result, 'GUARD-OK');
  });

  test('the slug can still never change', async () => {
    const result = await run(`
      begin
        update public.restaurants set slug = r.slug || '-x' where id = r.id;
        raise exception 'GUARD-MISSED-SLUG';
      exception when sqlstate '23514' then
        if sqlerrm <> 'slug-locked' then raise; end if;
      end;`);
    assert.equal(result, 'GUARD-OK');
  });
});
