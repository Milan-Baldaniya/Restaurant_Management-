// Guest reviews, against the REAL database (the e2e-free and e2e-cafe fixtures; the free restaurant proves the module is on for Free).
//   node scripts/tenants.mjs e2e-setup free cafe && node --test tests/db/reviews.test.mjs
import { test, describe, before, after } from 'node:test';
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
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_FREE_ID: FREE, E2E_CAFE_ID: CAFE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && FREE && CAFE);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;
const signIn = async (email) => {
  const c = createClient(URL_, ANON, options);
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return c;
};
const key = (n) => `reviews-key-${n}-`.padEnd(32, 'x');
const submit = (args) => anon.rpc('guest_submit_review', { p_restaurant: FREE, p_table: 2, p_comment: null, p_name: null, p_order: null, ...args });

describe('guest reviews', { skip: ready ? false : 'fixtures missing (node scripts/tenants.mjs e2e-setup free cafe)' }, () => {
  let freeOwner, cafeOwner;
  const wipe = async () => {
    await admin.from('guest_reviews').delete().eq('restaurant_id', FREE).like('guest_key', 'reviews-key-%');
    await admin.from('guest_reviews').delete().eq('restaurant_id', FREE).like('comment', 'reviews-test%');
  };

  before(async () => {
    [freeOwner, cafeOwner] = await Promise.all([signIn('owner@e2e-free.test'), signIn('owner@e2e-cafe.test')]);
    // The enable migration gives every restaurant the module; this keeps the test valid before it is applied.
    await admin.from('restaurant_modules').upsert({ restaurant_id: FREE, module_key: 'reviews', is_enabled: true, sort_order: 50 }, { onConflict: 'restaurant_id,module_key', ignoreDuplicates: true });
    await wipe();
  });
  after(wipe);

  test('a guest at a real table can rate, even on the free plan, and the owner sees it', async () => {
    const { data } = await submit({ p_guest_key: key(1), p_rating: 5, p_comment: 'Lovely dosa', p_name: 'Asha' });
    assert.equal(data.ok, true);
    const rows = (await freeOwner.from('guest_reviews').select('*').eq('id', data.id)).data;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].rating, 5);
    assert.equal(rows[0].table_number, 2);
    assert.equal(rows[0].source, 'guest');
    assert.equal(rows[0].google_opened_at, null);
  });

  test('guest_entry carries the review link slot and the reviews feature', async () => {
    const entry = (await anon.rpc('guest_entry', { p_slug: 'e2e-free', p_table: 2 })).data;
    assert.equal(entry.restaurant.features.reviews, true);
    assert.ok('googleReviewUrl' in entry.restaurant);
  });

  test('a repeat within 30 minutes edits the same row; a different device is a new row', async () => {
    const a = (await submit({ p_guest_key: key(1), p_rating: 4, p_comment: 'Changed my mind' })).data;
    assert.equal(a.ok, true);
    const rows = (await admin.from('guest_reviews').select('id, rating, comment').eq('restaurant_id', FREE).eq('guest_key', key(1))).data;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].rating, 4);
    const b = (await submit({ p_guest_key: key(2), p_rating: 3 })).data;
    assert.equal(b.ok, true);
    assert.notEqual(b.id, a.id);
  });

  test('bad input and unknown tables are refused', async () => {
    assert.equal((await submit({ p_guest_key: key(3), p_rating: 6 })).data.reason, 'invalid');
    assert.equal((await submit({ p_guest_key: 'short', p_rating: 5 })).data.reason, 'invalid');
    assert.equal((await submit({ p_guest_key: key(3), p_rating: 5, p_comment: 'x'.repeat(501) })).data.reason, 'invalid');
    assert.equal((await submit({ p_guest_key: key(3), p_rating: 5, p_table: 987 })).data.reason, 'unavailable');
    assert.equal((await submit({ p_guest_key: key(3), p_rating: 5, p_table: null })).data.reason, 'unavailable');
  });

  test('only the device that wrote the review can mark it opened on Google', async () => {
    const { data } = await submit({ p_guest_key: key(4), p_rating: 5 });
    assert.equal((await anon.rpc('guest_review_opened_google', { p_review: data.id, p_guest_key: key(9) })).data.ok, false);
    assert.equal((await anon.rpc('guest_review_opened_google', { p_review: data.id, p_guest_key: key(4) })).data.ok, true);
    const row = (await freeOwner.from('guest_reviews').select('google_opened_at').eq('id', data.id).single()).data;
    assert.ok(row.google_opened_at);
  });

  test('a guest can say they posted on Google; only the device that wrote the review, and the owner cannot fake it', async () => {
    const { data } = await submit({ p_guest_key: key(7), p_rating: 4 });
    assert.equal((await anon.rpc('guest_review_posted_google', { p_review: data.id, p_guest_key: key(9) })).data.ok, false);
    assert.equal((await anon.rpc('guest_review_posted_google', { p_review: data.id, p_guest_key: key(7) })).data.ok, true);
    const row = (await freeOwner.from('guest_reviews').select('google_opened_at, google_posted_at').eq('id', data.id).single()).data;
    assert.ok(row.google_posted_at);
    assert.ok(row.google_opened_at, 'saying it posted counts as having opened Google');
    assert.equal((await freeOwner.from('guest_reviews').update({ google_posted_at: null }).eq('id', data.id)).error?.code, '23514');
    const fresh = (await submit({ p_guest_key: key(8), p_rating: 3 })).data;
    assert.equal((await freeOwner.from('guest_reviews').update({ google_posted_at: new Date().toISOString() }).eq('id', fresh.id)).error?.code, '23514');
  });

  test('guests cannot read, write or list the table directly', async () => {
    assert.equal((await anon.from('guest_reviews').select('id')).error?.code, '42501');
    assert.equal((await anon.from('guest_reviews').insert({ restaurant_id: FREE, rating: 5 })).error?.code, '42501');
  });

  test('another restaurant sees and changes nothing', async () => {
    assert.deepEqual((await cafeOwner.from('guest_reviews').select('id').eq('restaurant_id', FREE)).data, []);
    const row = (await admin.from('guest_reviews').select('id').eq('restaurant_id', FREE).limit(1).single()).data;
    await cafeOwner.from('guest_reviews').update({ owner_note: 'hijack' }).eq('id', row.id);
    await cafeOwner.from('guest_reviews').delete().eq('id', row.id);
    const after = (await admin.from('guest_reviews').select('id, owner_note').eq('id', row.id).single()).data;
    assert.ok(after && after.owner_note !== 'hijack');
  });

  test('the owner cannot rewrite what a guest wrote, but can add a note and delete', async () => {
    const { data } = await submit({ p_guest_key: key(5), p_rating: 2, p_comment: 'Too salty' });
    assert.equal((await freeOwner.from('guest_reviews').update({ comment: 'Great' }).eq('id', data.id)).error?.code, '23514');
    assert.equal((await freeOwner.from('guest_reviews').update({ rating: 5 }).eq('id', data.id)).error?.code, '23514');
    assert.equal((await freeOwner.from('guest_reviews').update({ owner_note: 'Called them back' }).eq('id', data.id)).error, null);
    assert.equal((await freeOwner.from('guest_reviews').select('owner_note, comment').eq('id', data.id).single()).data.comment, 'Too salty');
    assert.equal((await freeOwner.from('guest_reviews').delete().eq('id', data.id)).error, null);
    assert.deepEqual((await admin.from('guest_reviews').select('id').eq('id', data.id)).data, []);
  });

  test('the owner can add, edit and delete a manual review, but cannot fake a guest one', async () => {
    const ins = await freeOwner.from('guest_reviews').insert({ restaurant_id: FREE, source: 'manual', rating: 4, comment: 'reviews-test phone call', guest_name: 'Mr Shah', reviewed_at: '2026-12-01T12:00:00Z' }).select().single();
    assert.equal(ins.error, null);
    assert.equal(ins.data.source, 'manual');
    assert.equal((await freeOwner.from('guest_reviews').update({ rating: 5, comment: 'reviews-test edited' }).eq('id', ins.data.id)).error, null);
    assert.equal((await freeOwner.from('guest_reviews').select('rating').eq('id', ins.data.id).single()).data.rating, 5);
    assert.ok((await freeOwner.from('guest_reviews').insert({ restaurant_id: FREE, rating: 5, source: 'guest' })).error, 'a guest row cannot be inserted by the owner');
    assert.ok((await freeOwner.from('guest_reviews').update({ source: 'guest' }).eq('id', ins.data.id)).error, 'source is fixed');
    assert.equal((await freeOwner.from('guest_reviews').delete().eq('id', ins.data.id)).error, null);
  });

  test('a restaurant with the module switched off refuses guests and the owner', async () => {
    assert.equal((await admin.from('restaurant_modules').update({ is_enabled: false }).eq('restaurant_id', FREE).eq('module_key', 'reviews')).error, null);
    try {
      assert.equal((await submit({ p_guest_key: key(6), p_rating: 5 })).data.reason, 'unavailable');
      assert.equal((await anon.rpc('guest_entry', { p_slug: 'e2e-free', p_table: 2 })).data.restaurant.features.reviews, false);
      assert.deepEqual((await freeOwner.from('guest_reviews').select('id')).data, []);
    } finally {
      await admin.from('restaurant_modules').update({ is_enabled: true }).eq('restaurant_id', FREE).eq('module_key', 'reviews');
    }
  });

  test('the Google link accepts Google hosts only', async () => {
    const set = (url) => freeOwner.from('restaurants').update({ google_review_url: url }).eq('id', FREE);
    try {
      assert.equal((await set('https://search.google.com/local/writereview?placeid=ChIJabc123')).error, null);
      assert.equal((await set('https://g.page/r/CabcDEF/review')).error, null);
      assert.ok((await set('https://evil.example/review')).error);
      assert.ok((await set('http://g.page/r/abc/review')).error);
      assert.ok((await set('javascript:alert(1)')).error);
    } finally {
      await admin.from('restaurants').update({ google_review_url: null }).eq('id', FREE);
    }
  });
});
