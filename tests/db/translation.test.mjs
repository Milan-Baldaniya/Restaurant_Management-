// Automatic translation, against the REAL Supabase project, in the throwaway restaurant e2e-i18n (never a real one).
//   npm run test:db
// What it proves: an owner writes once and the other languages are queued; their own texts are never overwritten; a result for a text
// that changed meanwhile is thrown away; any language code works (nothing names hi/gu); guests read finished text only; the worker's
// writes stay out of the activity feed; one restaurant cannot use more than its daily share.
// No translation engine is called here: the tests play the worker with the operator_translation_* functions.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { runTranslationBatch } from '../../src/lib/translate/run.ts';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_I18N_ID: RID, E2E_CAFE_ID: CAFE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && RID && CAFE);

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;

const ok = (r) => { assert.equal(r.error, null, r.error?.message); return r.data; };

describe('automatic translation', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup i18n)' }, () => {
  let categoryId;
  let originalLocales;
  const created = [];

  /** A dish in the test restaurant. `fields` are columns; `translations` is the jsonb. */
  const addDish = async (fields) => {
    const row = ok(await admin.from('menu_items').insert({ restaurant_id: RID, category_id: categoryId, price: 100, ...fields }).select('*').single());
    created.push(row.id);
    return row;
  };
  const dish = async (id) => ok(await admin.from('menu_items').select('*').eq('id', id).single());
  const states = async (id, field = 'name') => {
    const rows = ok(await admin.from('content_translations').select('locale, origin, status, source_locale').eq('entity_id', id).eq('field', field));
    return Object.fromEntries(rows.map((r) => [r.locale, r]));
  };
  const claim = async (limit = 100) => ok(await admin.rpc('operator_translation_claim', { p_limit: limit, p_restaurant: RID }));
  const apply = async (job, text) => ok(await admin.rpc('operator_translation_apply', { p_entity: job.entity, p_id: job.id, p_field: job.field, p_locale: job.locale, p_hash: job.hash, p_text: text }));
  const find = (jobs, id, field, locale) => jobs.find((j) => j.id === id && j.field === field && j.locale === locale);

  before(async () => {
    originalLocales = ok(await admin.from('restaurants').select('enabled_locales').eq('id', RID).single()).enabled_locales;
    ok(await admin.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu'] }).eq('id', RID));
    // Start from a clean queue so the claims below see only what each test made.
    ok(await admin.from('content_translations').delete().eq('restaurant_id', RID));
    ok(await admin.from('translation_usage').delete().eq('restaurant_id', RID));
    const cat = ok(await admin.from('categories').insert({ restaurant_id: RID, name: 'i18n test', sort_order: 999 }).select('id').single());
    categoryId = cat.id;
  });

  after(async () => {
    if (categoryId) await admin.from('categories').delete().eq('id', categoryId);
    if (originalLocales) await admin.from('restaurants').update({ enabled_locales: originalLocales }).eq('id', RID);
    await admin.from('content_translations').delete().eq('restaurant_id', RID);
    await admin.from('translation_usage').delete().eq('restaurant_id', RID);
  });

  test('an English dish queues Hindi and Gujarati, and shows English until they exist', async () => {
    const d = await addDish({ name: 'Paneer Tikka', description: 'Grilled cottage cheese' });
    const s = await states(d.id);
    assert.equal(s.en.origin, 'manual');
    assert.equal(s.hi.origin, 'auto'); assert.equal(s.hi.status, 'pending'); assert.equal(s.hi.source_locale, 'en');
    assert.equal(s.gu.status, 'pending');
    assert.equal((await states(d.id, 'description')).hi.status, 'pending');
    assert.deepEqual((await dish(d.id)).translations, {}, 'nothing is invented before the worker has run');
  });

  test('the worker claims it, applies the result, and a guest reads it', async () => {
    const d = await addDish({ name: 'Masala Dosa' });
    const job = find(await claim(), d.id, 'name', 'hi');
    assert.ok(job, 'the Hindi job is claimed');
    assert.equal(job.text, 'Masala Dosa'); assert.equal(job.sourceLocale, 'en'); assert.equal(job.maxLength, 80);
    assert.equal(await apply(job, 'मसाला डोसा'), 'applied');
    assert.equal((await dish(d.id)).translations.hi.name, 'मसाला डोसा');
    assert.equal((await states(d.id)).hi.status, 'done');

    const menu = ok(await anon.rpc('guest_menu', { p_restaurant: RID }));
    const served = menu.flatMap((c) => c.items).find((i) => i.id === d.id);
    assert.equal(served.name.hi, 'मसाला डोसा');
    assert.equal(served.name.en, 'Masala Dosa');
    assert.equal(served.name.gu, undefined, 'a language still waiting is simply absent for guests');
  });

  test('an owner-written translation is never overwritten, by the worker or by an English edit', async () => {
    const d = await addDish({ name: 'Veg Biryani', translations: { hi: { name: 'वेज बिरयानी' } } });
    assert.equal((await states(d.id)).hi.origin, 'manual');
    assert.equal((await states(d.id)).gu.status, 'pending');
    // The worker is only ever given the gaps.
    const jobs = await claim();
    assert.equal(find(jobs, d.id, 'name', 'hi'), undefined);
    assert.ok(find(jobs, d.id, 'name', 'gu'));
    // An English edit re-queues Gujarati but leaves the owner's Hindi alone.
    ok(await admin.from('menu_items').update({ name: 'Vegetable Biryani' }).eq('id', d.id));
    const after = await dish(d.id);
    assert.equal(after.translations.hi.name, 'वेज बिरयानी');
    assert.equal((await states(d.id)).hi.origin, 'manual');
    assert.equal((await states(d.id)).gu.status, 'pending');
  });

  test('a result for a text that changed meanwhile is thrown away, and the stale translation is hidden', async () => {
    const d = await addDish({ name: 'Chole Bhature' });
    const job = find(await claim(), d.id, 'name', 'gu');
    assert.equal(await apply({ ...job, hash: 'not-the-hash' }, 'ખોટું'), 'stale', 'a wrong fingerprint is refused');
    // The worker translates, the owner edits, THEN the worker reports back.
    ok(await admin.from('menu_items').update({ name: 'Chole Bhature (spicy)' }).eq('id', d.id));
    assert.equal(await apply(job, 'છોલે ભટુરે'), 'stale');
    assert.equal((await dish(d.id)).translations.gu, undefined);

    // A finished translation whose source then changes is hidden at once (a stale allergen word is worse than a missing one).
    const fresh = find(await claim(), d.id, 'name', 'gu');
    assert.equal(fresh.text, 'Chole Bhature (spicy)');
    assert.equal(await apply(fresh, 'છોલે ભટુરે (તીખા)'), 'applied');
    assert.equal((await dish(d.id)).translations.gu.name, 'છોલે ભટુરે (તીખા)');
    ok(await admin.from('menu_items').update({ name: 'Chole Bhature (mild)' }).eq('id', d.id));
    const edited = await dish(d.id);
    assert.equal(edited.translations.gu, undefined, 'the out-of-date Gujarati is gone');
    assert.equal((await states(d.id)).gu.status, 'pending');
  });

  test('writing only in Gujarati: English and Hindi are made from it, and English shows the Gujarati until then', async () => {
    const d = await addDish({ name: '', translations: { gu: { name: 'ઢોકળા' } } });
    const row = await dish(d.id);
    assert.equal(row.name, 'ઢોકળા', 'the empty English column holds the source text as a placeholder');
    const s = await states(d.id);
    assert.equal(s.gu.origin, 'manual');
    assert.equal(s.en.origin, 'auto'); assert.equal(s.en.status, 'pending'); assert.equal(s.en.source_locale, 'gu');
    assert.equal(s.hi.source_locale, 'gu');

    const jobs = await claim();
    const toEn = find(jobs, d.id, 'name', 'en');
    assert.equal(toEn.sourceLocale, 'gu'); assert.equal(toEn.text, 'ઢોકળા');
    assert.equal(await apply(toEn, 'Dhokla'), 'applied');
    assert.equal((await dish(d.id)).name, 'Dhokla', 'real English replaces the placeholder');
    assert.equal((await dish(d.id)).translations.gu.name, 'ઢોકળા', 'the owner\'s own Gujarati is untouched');

    // Re-saving the same values (what the editor does) changes nothing and does not turn the English into "owner-written".
    ok(await admin.from('menu_items').update({ name: 'Dhokla', translations: (await dish(d.id)).translations }).eq('id', d.id));
    assert.equal((await states(d.id)).en.origin, 'auto');
  });

  test('clearing a translation puts it back in the queue', async () => {
    const d = await addDish({ name: 'Samosa', translations: { hi: { name: 'समोसा' } } });
    assert.equal((await states(d.id)).hi.origin, 'manual');
    ok(await admin.from('menu_items').update({ translations: {} }).eq('id', d.id));
    const s = await states(d.id);
    assert.equal(s.hi.origin, 'auto'); assert.equal(s.hi.status, 'pending');
  });

  test('any language works: nothing in the database names hi or gu', async () => {
    ok(await admin.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu', 'mr', 'ta', 'ar'] }).eq('id', RID));
    const d = await addDish({ name: 'Vada Pav' });
    const jobs = (await claim()).filter((j) => j.id === d.id);
    assert.deepEqual(jobs.map((j) => j.locale).sort(), ['ar', 'gu', 'hi', 'mr', 'ta']);
    const mr = jobs.find((j) => j.locale === 'mr');
    assert.equal(await apply(mr, 'वडा पाव'), 'applied');
    const menu = ok(await anon.rpc('guest_menu', { p_restaurant: RID }));
    assert.equal(menu.flatMap((c) => c.items).find((i) => i.id === d.id).name.mr, 'वडा पाव');
    // A made-up or malformed code is refused at the door.
    const bad = await admin.from('restaurants').update({ enabled_locales: ['en', 'not a code'] }).eq('id', RID);
    assert.ok(bad.error, 'a malformed language code is rejected');
    const tooMany = await admin.from('restaurants').update({ enabled_locales: ['en', 'aa', 'ab', 'ae', 'af', 'ak', 'am', 'an', 'ar', 'as', 'av', 'ay', 'az'] }).eq('id', RID);
    assert.ok(tooMany.error, 'more than 12 languages is rejected');
    ok(await admin.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu'] }).eq('id', RID));
  });

  test('failures retry with a growing wait, then stop; "try again" revives them', async () => {
    const d = await addDish({ name: 'Thepla' });
    let job = find(await claim(), d.id, 'name', 'hi');
    ok(await admin.rpc('operator_translation_fail', { p_entity: job.entity, p_id: job.id, p_field: job.field, p_locale: job.locale, p_error: 'engine down', p_outcome: 'retry' }));
    let row = (await admin.from('content_translations').select('*').eq('entity_id', d.id).eq('locale', 'hi').eq('field', 'name').single()).data;
    assert.equal(row.status, 'pending'); assert.equal(row.attempts, 1); assert.equal(row.last_error, 'engine down');
    assert.ok(new Date(row.not_before) > new Date(), 'it waits before the next try');
    assert.equal(find(await claim(), d.id, 'name', 'hi'), undefined, 'not claimed while it waits');

    ok(await admin.from('content_translations').update({ not_before: new Date(Date.now() - 3600_000).toISOString() }).eq('entity_id', d.id).eq('locale', 'hi'));
    job = find(await claim(), d.id, 'name', 'hi');
    ok(await admin.rpc('operator_translation_fail', { p_entity: job.entity, p_id: job.id, p_field: job.field, p_locale: job.locale, p_error: 'too-long', p_outcome: 'failed' }));
    row = (await admin.from('content_translations').select('status').eq('entity_id', d.id).eq('locale', 'hi').eq('field', 'name').single()).data;
    assert.equal(row.status, 'failed');
    assert.equal(ok(await admin.rpc('operator_translation_retry', { p_restaurant: RID })) >= 1, true);
    row = (await admin.from('content_translations').select('status, attempts').eq('entity_id', d.id).eq('locale', 'hi').eq('field', 'name').single()).data;
    assert.equal(row.status, 'pending'); assert.equal(row.attempts, 0);
  });

  test('a restaurant over its daily share is not served until tomorrow', async () => {
    const d = await addDish({ name: 'Khichdi' });
    ok(await admin.from('translation_usage').upsert({ restaurant_id: RID, day: new Date().toISOString().slice(0, 10), chars: 100000 }));
    assert.equal((await claim()).filter((j) => j.id === d.id).length, 0);
    ok(await admin.from('translation_usage').delete().eq('restaurant_id', RID));
    assert.ok((await claim()).filter((j) => j.id === d.id).length > 0);
  });

  test('the worker\'s writes stay out of the activity feed', async () => {
    const d = await addDish({ name: 'Aloo Paratha' });
    const before = ok(await admin.from('audit_log').select('id', { count: 'exact' }).eq('restaurant_id', RID).eq('entity_id', d.id)).length;
    const job = find(await claim(), d.id, 'name', 'hi');
    await apply(job, 'आलू पराठा');
    const after = ok(await admin.from('audit_log').select('id', { count: 'exact' }).eq('restaurant_id', RID).eq('entity_id', d.id)).length;
    assert.equal(after, before, 'applying a translation writes no activity entry');
  });

  test('categories and offers are translated the same way', async () => {
    const cat = ok(await admin.from('categories').insert({ restaurant_id: RID, name: 'Starters', sort_order: 998 }).select('id').single());
    const offer = ok(await admin.from('offers').insert({ restaurant_id: RID, code: `T${String(Date.now()).slice(-8)}`, title: 'Weekend special', description: 'Ten percent off', percent_off: 10 }).select('id').single());
    try {
      const jobs = await claim();
      const c = find(jobs, cat.id, 'name', 'gu');
      assert.ok(c && find(jobs, offer.id, 'title', 'hi') && find(jobs, offer.id, 'description', 'gu'));
      assert.equal(c.maxLength, 60);
      assert.equal(await apply(c, 'સ્ટાર્ટર્સ'), 'applied');
      assert.equal(ok(await admin.from('categories').select('translations').eq('id', cat.id).single()).translations.gu.name, 'સ્ટાર્ટર્સ');
    } finally {
      await admin.from('categories').delete().eq('id', cat.id);
      await admin.from('offers').delete().eq('id', offer.id);
    }
  });

  test('deleting a dish removes its queue rows', async () => {
    const d = await addDish({ name: 'Temp dish' });
    assert.ok(Object.keys(await states(d.id)).length > 0);
    ok(await admin.from('menu_items').delete().eq('id', d.id));
    assert.equal(Object.keys(await states(d.id)).length, 0);
  });

  test('"translate what is missing" fills the gaps of a dish that was saved before this feature', async () => {
    const d = await addDish({ name: 'Old dish' });
    ok(await admin.from('content_translations').delete().eq('entity_id', d.id)); // as if it predates the feature
    ok(await admin.from('content_translations').insert({ entity: 'menu_item', entity_id: d.id, field: 'name', locale: 'en', restaurant_id: RID, origin: 'manual', status: 'done' }));
    const owner = createClient(URL_, ANON, options);
    ok(await owner.auth.signInWithPassword({ email: 'manager@e2e-i18n.test', password: PASSWORD }));
    const waiting = ok(await owner.rpc('translation_fill_missing', { p_restaurant: RID }));
    assert.ok(waiting >= 2, 'Hindi and Gujarati are waiting');
    const s = await states(d.id);
    assert.equal(s.hi.status, 'pending'); assert.equal(s.gu.status, 'pending');
  });

  describe('the real worker loop against the real database', () => {
    const MARK = { hi: 'हि', gu: 'ગુ' };
    /** An engine that needs no network: "<language mark> <text>", with English as "EN <text>". */
    const fake = (over = {}) => ({
      name: 'fake',
      supports: () => true,
      translate: async (texts, source, target) => texts.map((t) => `${MARK[target] ?? 'EN'} ${t}`),
      ...over,
    });

    test('an English dish gets Hindi and Gujarati, in both fields, and a guest can read them', async () => {
      const d = await addDish({ name: 'Dal Tadka', description: 'Yellow lentils tempered with garlic, 2 portions' });
      const summary = await runTranslationBatch(admin, { engines: [fake()], restaurantId: RID });
      assert.ok(summary.applied >= 4, `applied ${summary.applied}`);
      const row = await dish(d.id);
      assert.equal(row.translations.hi.name, 'हि Dal Tadka');
      assert.equal(row.translations.gu.description, 'ગુ Yellow lentils tempered with garlic, 2 portions');
      assert.equal(row.name, 'Dal Tadka', 'the owner\x27s English is untouched');
      const s = await states(d.id);
      assert.equal(s.hi.status, 'done'); assert.equal(s.hi.origin, 'auto');
      const menu = ok(await anon.rpc('guest_menu', { p_restaurant: RID }));
      assert.equal(menu.flatMap((c) => c.items).find((i) => i.id === d.id).name.gu, 'ગુ Dal Tadka');
    });

    test('a dish written only in Gujarati gets real English and Hindi made from the Gujarati', async () => {
      const d = await addDish({ name: '', translations: { gu: { name: 'ખીચડી' } } });
      const seen = [];
      const engine = fake({ translate: async (texts, source, target) => { seen.push(`${source}>${target}:${texts[0]}`); return texts.map(() => (target === 'en' ? 'Khichdi' : `${MARK[target]} ખીચડી`)); } });
      await runTranslationBatch(admin, { engines: [engine], restaurantId: RID });
      assert.ok(seen.includes('gu>en:ખીચડી') && seen.includes('gu>hi:ખીચડી'), seen.join(' | '));
      const row = await dish(d.id);
      assert.equal(row.name, 'Khichdi');
      assert.equal(row.translations.gu.name, 'ખીચડી');
      assert.equal(row.translations.hi.name, 'हि ખીચડી');
    });

    test('an engine failure puts the work back with the reason; a result that loses a number is refused', async () => {
      const a = await addDish({ name: 'Soup of the day' });
      const down = fake({ translate: async () => { throw new (await import('../../src/lib/translate/engines/types.ts')).EngineError('transient', 'engine down'); } });
      const summary = await runTranslationBatch(admin, { engines: [down], restaurantId: RID });
      assert.ok(summary.retried >= 2);
      let rows = ok(await admin.from('content_translations').select('status, attempts, last_error').eq('entity_id', a.id).eq('field', 'name').neq('locale', 'en'));
      assert.ok(rows.every((r) => r.status === 'pending' && r.attempts === 1 && /engine down/.test(r.last_error)));

      const b = await addDish({ name: '5 piece momos' });
      const lossy = fake({ translate: async (texts) => texts.map(() => 'मोमोज') });
      await runTranslationBatch(admin, { engines: [lossy], restaurantId: RID });
      rows = ok(await admin.from('content_translations').select('status, last_error').eq('entity_id', b.id).eq('field', 'name').eq('locale', 'hi'));
      assert.equal(rows[0].status, 'failed'); assert.equal(rows[0].last_error, 'numbers-changed');
      assert.equal((await dish(b.id)).translations.hi, undefined, 'nothing wrong was stored');
    });
  });

  describe('who may call what', () => {
    test('guests and signed-in staff cannot call the worker functions', async () => {
      const staff = createClient(URL_, ANON, options);
      ok(await staff.auth.signInWithPassword({ email: 'owner@e2e-i18n.test', password: PASSWORD }));
      for (const client of [anon, staff]) {
        for (const [fn, args] of [
          ['operator_translation_claim', { p_limit: 1, p_restaurant: RID }],
          ['operator_translation_retry', { p_restaurant: RID }],
          ['operator_translation_fail', { p_entity: 'offer', p_id: RID, p_field: 'title', p_locale: 'hi', p_error: 'x', p_outcome: 'retry' }],
          ['operator_translation_apply', { p_entity: 'offer', p_id: RID, p_field: 'title', p_locale: 'hi', p_hash: 'x', p_text: 'x' }],
        ]) {
          assert.ok((await client.rpc(fn, args)).error, `${fn} should be refused`);
        }
      }
    });

    test('another restaurant\'s manager cannot queue or read this restaurant\'s translations', async () => {
      const other = createClient(URL_, ANON, options);
      ok(await other.auth.signInWithPassword({ email: 'owner@e2e-cafe.test', password: PASSWORD }));
      const refused = await other.rpc('translation_fill_missing', { p_restaurant: RID });
      assert.ok(refused.error); assert.match(refused.error.message, /forbidden/i);
      const rows = ok(await other.from('content_translations').select('entity_id').eq('restaurant_id', RID));
      assert.equal(rows.length, 0, 'row-level security hides them');
      assert.equal((await anon.from('content_translations').select('*').limit(1)).error?.message.match(/permission denied/i) !== null, true);
    });

    test('a kitchen or waiter account cannot ask for translation', async () => {
      const kitchen = createClient(URL_, ANON, options);
      ok(await kitchen.auth.signInWithPassword({ email: 'kitchen@e2e-i18n.test', password: PASSWORD }));
      assert.ok((await kitchen.rpc('translation_fill_missing', { p_restaurant: RID })).error);
    });
  });
});
