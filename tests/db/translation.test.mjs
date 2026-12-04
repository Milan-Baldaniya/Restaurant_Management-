// Automatic translation, against the REAL Supabase project, in the throwaway restaurants e2e-i18n and e2e-cafe (never a real one).
//   npm run test:db
// What it proves: an owner writes once and the other languages are queued; their own texts are never overwritten; a result for a text
// that changed meanwhile is thrown away; any language code works (nothing names hi/gu); guests read finished text only; the worker's
// writes stay out of the activity feed; one restaurant cannot use more than its daily share; a text translated once is reused by every
// other restaurant instantly and without asking an engine again (the shared translation memory), and company staff can correct it.
// No translation engine is called here: the tests play the worker with the operator_translation_* functions or with a fake engine.
//
// Every text a test writes carries a per-run tag, so it can never match a text the shared memory learned from a real restaurant (or from an
// earlier run), and the memory entries the run made are removed at the end.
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

// Letters only, so a tag never changes the numbers in a text (the worker refuses a result that loses or adds a number).
const TAG = Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]).join('');
/** A text that belongs to this run alone. */
const n = (text) => `${text} ${TAG}`;
const MARK = { hi: 'हि', gu: 'ગુ' };
/** An engine that needs no network: "<language mark> <text>", with English as "EN <text>". */
const fake = (over = {}) => ({
  name: 'fake',
  supports: () => true,
  translate: async (texts, source, target) => texts.map((t) => `${MARK[target] ?? 'EN'} ${t}`),
  ...over,
});

/**
 * Removes what this run taught the SHARED memory. The memory belongs to every restaurant, so a test must never leave a fake behind: the fake
 * engine also translates the test restaurant's untagged sample dishes ("Butter Naan"), and a real restaurant typing the same dish would then
 * be served "हि Butter Naan". The fake's answers are recognisable by their marks, and everything this run wrote carries its tag.
 */
async function forgetTestTranslations() {
  await admin.from('translation_memory').delete().like('source_key', `%${TAG}%`);
  await admin.from('translation_memory').delete().eq('origin', 'engine').like('text', 'हि %');
  await admin.from('translation_memory').delete().eq('origin', 'engine').like('text', 'ગુ %');
  await admin.from('translation_memory').delete().eq('origin', 'engine').eq('target_locale', 'en').like('text', 'EN %');
}

describe('automatic translation', { skip: ready ? false : 'e2e tenants not set up (node scripts/tenants.mjs e2e-setup i18n cafe)' }, () => {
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
    const cat = ok(await admin.from('categories').insert({ restaurant_id: RID, name: n('i18n test'), sort_order: 999 }).select('id').single());
    categoryId = cat.id;
  });

  after(async () => {
    if (categoryId) await admin.from('categories').delete().eq('id', categoryId);
    if (originalLocales) await admin.from('restaurants').update({ enabled_locales: originalLocales }).eq('id', RID);
    await admin.from('content_translations').delete().eq('restaurant_id', RID);
    await admin.from('translation_usage').delete().eq('restaurant_id', RID);
    await forgetTestTranslations();
  });

  test('an English dish queues Hindi and Gujarati, and shows English until they exist', async () => {
    const d = await addDish({ name: n('Paneer Tikka'), description: n('Grilled cottage cheese') });
    const s = await states(d.id);
    assert.equal(s.en.origin, 'manual');
    assert.equal(s.hi.origin, 'auto'); assert.equal(s.hi.status, 'pending'); assert.equal(s.hi.source_locale, 'en');
    assert.equal(s.gu.status, 'pending');
    assert.equal((await states(d.id, 'description')).hi.status, 'pending');
    assert.deepEqual((await dish(d.id)).translations, {}, 'nothing is invented before the worker has run');
  });

  test('the worker claims it, applies the result, and a guest reads it', async () => {
    const d = await addDish({ name: n('Masala Dosa') });
    const job = find(await claim(), d.id, 'name', 'hi');
    assert.ok(job, 'the Hindi job is claimed');
    assert.equal(job.text, n('Masala Dosa')); assert.equal(job.sourceLocale, 'en'); assert.equal(job.maxLength, 80);
    assert.equal(await apply(job, 'मसाला डोसा'), 'applied');
    assert.equal((await dish(d.id)).translations.hi.name, 'मसाला डोसा');
    assert.equal((await states(d.id)).hi.status, 'done');

    const menu = ok(await anon.rpc('guest_menu', { p_restaurant: RID }));
    const served = menu.flatMap((c) => c.items).find((i) => i.id === d.id);
    assert.equal(served.name.hi, 'मसाला डोसा');
    assert.equal(served.name.en, n('Masala Dosa'));
    assert.equal(served.name.gu, undefined, 'a language still waiting is simply absent for guests');
  });

  test('an owner-written translation is never overwritten, by the worker or by an English edit', async () => {
    const d = await addDish({ name: n('Veg Biryani'), translations: { hi: { name: 'वेज बिरयानी' } } });
    assert.equal((await states(d.id)).hi.origin, 'manual');
    assert.equal((await states(d.id)).gu.status, 'pending');
    // The worker is only ever given the gaps.
    const jobs = await claim();
    assert.equal(find(jobs, d.id, 'name', 'hi'), undefined);
    assert.ok(find(jobs, d.id, 'name', 'gu'));
    // An English edit re-queues Gujarati but leaves the owner's Hindi alone.
    ok(await admin.from('menu_items').update({ name: n('Vegetable Biryani') }).eq('id', d.id));
    const after = await dish(d.id);
    assert.equal(after.translations.hi.name, 'वेज बिरयानी');
    assert.equal((await states(d.id)).hi.origin, 'manual');
    assert.equal((await states(d.id)).gu.status, 'pending');
  });

  test('a result for a text that changed meanwhile is thrown away, and the stale translation is hidden', async () => {
    const d = await addDish({ name: n('Chole Bhature') });
    const job = find(await claim(), d.id, 'name', 'gu');
    assert.equal(await apply({ ...job, hash: 'not-the-hash' }, 'ખોટું'), 'stale', 'a wrong fingerprint is refused');
    // The worker translates, the owner edits, THEN the worker reports back.
    ok(await admin.from('menu_items').update({ name: n('Chole Bhature (spicy)') }).eq('id', d.id));
    assert.equal(await apply(job, 'છોલે ભટુરે'), 'stale');
    assert.equal((await dish(d.id)).translations.gu, undefined);

    // A finished translation whose source then changes is hidden at once (a stale allergen word is worse than a missing one).
    const fresh = find(await claim(), d.id, 'name', 'gu');
    assert.equal(fresh.text, n('Chole Bhature (spicy)'));
    assert.equal(await apply(fresh, 'છોલે ભટુરે (તીખા)'), 'applied');
    assert.equal((await dish(d.id)).translations.gu.name, 'છોલે ભટુરે (તીખા)');
    ok(await admin.from('menu_items').update({ name: n('Chole Bhature (mild)') }).eq('id', d.id));
    const edited = await dish(d.id);
    assert.equal(edited.translations.gu, undefined, 'the out-of-date Gujarati is gone');
    assert.equal((await states(d.id)).gu.status, 'pending');
  });

  test('writing only in Gujarati: English and Hindi are made from it, and English shows the Gujarati until then', async () => {
    const gu = `ઢોકળા ${TAG}`;
    const d = await addDish({ name: '', translations: { gu: { name: gu } } });
    const row = await dish(d.id);
    assert.equal(row.name, gu, 'the empty English column holds the source text as a placeholder');
    const s = await states(d.id);
    assert.equal(s.gu.origin, 'manual');
    assert.equal(s.en.origin, 'auto'); assert.equal(s.en.status, 'pending'); assert.equal(s.en.source_locale, 'gu');
    assert.equal(s.hi.source_locale, 'gu');

    const jobs = await claim();
    const toEn = find(jobs, d.id, 'name', 'en');
    assert.equal(toEn.sourceLocale, 'gu'); assert.equal(toEn.text, gu);
    assert.equal(await apply(toEn, n('Dhokla')), 'applied');
    assert.equal((await dish(d.id)).name, n('Dhokla'), 'real English replaces the placeholder');
    assert.equal((await dish(d.id)).translations.gu.name, gu, 'the owner\'s own Gujarati is untouched');

    // Re-saving the same values (what the editor does) changes nothing and does not turn the English into "owner-written".
    ok(await admin.from('menu_items').update({ name: n('Dhokla'), translations: (await dish(d.id)).translations }).eq('id', d.id));
    assert.equal((await states(d.id)).en.origin, 'auto');
  });

  test('clearing a translation puts it back in the queue', async () => {
    const d = await addDish({ name: n('Samosa'), translations: { hi: { name: 'समोसा' } } });
    assert.equal((await states(d.id)).hi.origin, 'manual');
    ok(await admin.from('menu_items').update({ translations: {} }).eq('id', d.id));
    const s = await states(d.id);
    assert.equal(s.hi.origin, 'auto'); assert.equal(s.hi.status, 'pending');
  });

  test('any language works: nothing in the database names hi or gu', async () => {
    ok(await admin.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu', 'mr', 'ta', 'ar'] }).eq('id', RID));
    const d = await addDish({ name: n('Vada Pav') });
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
    const d = await addDish({ name: n('Thepla') });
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
    const d = await addDish({ name: n('Khichdi') });
    ok(await admin.from('translation_usage').upsert({ restaurant_id: RID, day: new Date().toISOString().slice(0, 10), chars: 100000 }));
    assert.equal((await claim()).filter((j) => j.id === d.id).length, 0);
    ok(await admin.from('translation_usage').delete().eq('restaurant_id', RID));
    assert.ok((await claim()).filter((j) => j.id === d.id).length > 0);
  });

  test('the worker\'s writes stay out of the activity feed', async () => {
    const d = await addDish({ name: n('Aloo Paratha') });
    const before = ok(await admin.from('audit_log').select('id', { count: 'exact' }).eq('restaurant_id', RID).eq('entity_id', d.id)).length;
    const job = find(await claim(), d.id, 'name', 'hi');
    await apply(job, 'आलू पराठा');
    const after = ok(await admin.from('audit_log').select('id', { count: 'exact' }).eq('restaurant_id', RID).eq('entity_id', d.id)).length;
    assert.equal(after, before, 'applying a translation writes no activity entry');
  });

  test('categories and offers are translated the same way', async () => {
    const cat = ok(await admin.from('categories').insert({ restaurant_id: RID, name: n('Soups'), sort_order: 998 }).select('id').single());
    const offer = ok(await admin.from('offers').insert({ restaurant_id: RID, code: `T${String(Date.now()).slice(-8)}`, title: n('Weekend special'), description: n('Ten percent off'), percent_off: 10 }).select('id').single());
    try {
      const jobs = await claim();
      const c = find(jobs, cat.id, 'name', 'gu');
      assert.ok(c && find(jobs, offer.id, 'title', 'hi') && find(jobs, offer.id, 'description', 'gu'));
      assert.equal(c.maxLength, 60);
      assert.equal(await apply(c, 'સૂપ'), 'applied');
      assert.equal(ok(await admin.from('categories').select('translations').eq('id', cat.id).single()).translations.gu.name, 'સૂપ');
    } finally {
      await admin.from('categories').delete().eq('id', cat.id);
      await admin.from('offers').delete().eq('id', offer.id);
    }
  });

  test('deleting a dish removes its queue rows', async () => {
    const d = await addDish({ name: n('Temp dish') });
    assert.ok(Object.keys(await states(d.id)).length > 0);
    ok(await admin.from('menu_items').delete().eq('id', d.id));
    assert.equal(Object.keys(await states(d.id)).length, 0);
  });

  test('"translate what is missing" fills the gaps of a dish that was saved before this feature', async () => {
    const d = await addDish({ name: n('Old dish') });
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
    test('an English dish gets Hindi and Gujarati, in both fields, and a guest can read them', async () => {
      const d = await addDish({ name: n('Dal Tadka'), description: n('Yellow lentils tempered with garlic, 2 portions') });
      const summary = await runTranslationBatch(admin, { engines: [fake()], restaurantId: RID });
      assert.ok(summary.applied >= 4, `applied ${summary.applied}`);
      const row = await dish(d.id);
      assert.equal(row.translations.hi.name, `हि ${n('Dal Tadka')}`);
      assert.equal(row.translations.gu.description, `ગુ ${n('Yellow lentils tempered with garlic, 2 portions')}`);
      assert.equal(row.name, n('Dal Tadka'), 'the owner\x27s English is untouched');
      const s = await states(d.id);
      assert.equal(s.hi.status, 'done'); assert.equal(s.hi.origin, 'auto');
      const menu = ok(await anon.rpc('guest_menu', { p_restaurant: RID }));
      assert.equal(menu.flatMap((c) => c.items).find((i) => i.id === d.id).name.gu, `ગુ ${n('Dal Tadka')}`);
    });

    test('a dish written only in Gujarati gets real English and Hindi made from the Gujarati', async () => {
      const gu = `ખીચડી ${TAG}`;
      const d = await addDish({ name: '', translations: { gu: { name: gu } } });
      const seen = [];
      const engine = fake({
        translate: async (texts, source, target) => {
          texts.forEach((t) => seen.push(`${source}>${target}:${t}`));
          return texts.map((t) => (target === 'en' ? `Khichdi ${t.split(' ').pop()}` : `${MARK[target]} ${t}`));
        },
      });
      await runTranslationBatch(admin, { engines: [engine], restaurantId: RID });
      assert.ok(seen.includes(`gu>en:${gu}`) && seen.includes(`gu>hi:${gu}`), seen.join(' | '));
      const row = await dish(d.id);
      assert.equal(row.name, n('Khichdi'));
      assert.equal(row.translations.gu.name, gu);
      assert.equal(row.translations.hi.name, `हि ${gu}`);
    });

    test('an engine failure puts the work back with the reason; a result that loses a number is refused', async () => {
      const a = await addDish({ name: n('Soup of the day') });
      const down = fake({ translate: async () => { throw new (await import('../../src/lib/translate/engines/types.ts')).EngineError('transient', 'engine down'); } });
      const summary = await runTranslationBatch(admin, { engines: [down], restaurantId: RID });
      assert.ok(summary.retried >= 2);
      let rows = ok(await admin.from('content_translations').select('status, attempts, last_error').eq('entity_id', a.id).eq('field', 'name').neq('locale', 'en'));
      assert.ok(rows.every((r) => r.status === 'pending' && r.attempts === 1 && /engine down/.test(r.last_error)));

      const b = await addDish({ name: n('5 piece momos') });
      const lossy = fake({ translate: async (texts) => texts.map(() => 'मोमोज') });
      await runTranslationBatch(admin, { engines: [lossy], restaurantId: RID });
      rows = ok(await admin.from('content_translations').select('status, last_error').eq('entity_id', b.id).eq('field', 'name').eq('locale', 'hi'));
      assert.equal(rows[0].status, 'failed'); assert.equal(rows[0].last_error, 'numbers-changed');
      assert.equal((await dish(b.id)).translations.hi, undefined, 'nothing wrong was stored');
    });
  });

  describe('the shared translation memory', () => {
    let cafeCategoryId;
    let cafeLocales;
    const cafeDishes = [];

    const addCafeDish = async (fields) => {
      const row = ok(await admin.from('menu_items').insert({ restaurant_id: CAFE, category_id: cafeCategoryId, price: 100, ...fields }).select('*').single());
      cafeDishes.push(row.id);
      return row;
    };
    const memory = async (text, target) => ok(await admin.from('translation_memory').select('*').eq('source_locale', 'en').eq('target_locale', target).eq('source_key', text.toLowerCase()));
    /** An engine that records every text it is asked to translate. */
    const counting = () => {
      const asked = [];
      return { asked, engine: fake({ translate: async (texts, source, target) => { texts.forEach((t) => asked.push(`${source}>${target}:${t}`)); return texts.map((t) => `${MARK[target] ?? 'EN'} ${t}`); } }) };
    };
    const staffSave = async (text, target, translation, verified = true) =>
      ok(await admin.rpc('operator_translation_memory_save', { p_source_locale: 'en', p_target_locale: target, p_source_text: text, p_text: translation, p_verified: verified }));

    before(async () => {
      cafeLocales = ok(await admin.from('restaurants').select('enabled_locales').eq('id', CAFE).single()).enabled_locales;
      ok(await admin.from('restaurants').update({ enabled_locales: ['en', 'hi', 'gu'] }).eq('id', CAFE));
      cafeCategoryId = ok(await admin.from('categories').insert({ restaurant_id: CAFE, name: n('memory test'), sort_order: 999 }).select('id').single()).id;
    });

    after(async () => {
      if (cafeDishes.length) await admin.from('menu_items').delete().in('id', cafeDishes);
      if (cafeCategoryId) await admin.from('categories').delete().eq('id', cafeCategoryId);
      await admin.from('categories').delete().eq('restaurant_id', CAFE).like('name', `%${TAG}%`);
      if (cafeLocales) await admin.from('restaurants').update({ enabled_locales: cafeLocales }).eq('id', CAFE);
      await admin.from('translation_usage').delete().eq('restaurant_id', CAFE);
    });

    test('a text translated for one restaurant is reused by the next, at once, without asking an engine again', async () => {
      const text = n('Dabeli');
      const { asked, engine } = counting();

      // Restaurant A saves "Dabeli": the engine is asked once per language and the answers are remembered.
      const a = await addDish({ name: text });
      await runTranslationBatch(admin, { engines: [engine], restaurantId: RID });
      assert.equal(asked.filter((q) => q.endsWith(`:${text}`)).length, 2, 'asked for Hindi and Gujarati, once each');
      assert.equal((await dish(a.id)).translations.hi.name, `हि ${text}`);
      assert.deepEqual((await memory(text, 'hi')).map((m) => [m.origin, m.uses, m.text]), [['engine', 0, `हि ${text}`]]);

      // Restaurant B saves the same dish (other capitals, extra spaces): it is already translated when the save returns. No worker ran.
      const b = await addCafeDish({ name: `  ${text.toUpperCase()}  ` });
      const row = ok(await admin.from('menu_items').select('translations').eq('id', b.id).single());
      assert.equal(row.translations.hi.name, `हि ${text}`);
      assert.equal(row.translations.gu.name, `ગુ ${text}`);
      const s = ok(await admin.from('content_translations').select('locale, origin, status').eq('entity_id', b.id).eq('field', 'name'));
      assert.deepEqual(s.filter((r) => r.locale !== 'en').map((r) => [r.locale, r.origin, r.status]).sort(), [['gu', 'auto', 'done'], ['hi', 'auto', 'done']]);

      // It cost B nothing against its daily share (nothing has been translated for B yet: the memory answered).
      assert.equal(ok(await admin.from('translation_usage').select('chars').eq('restaurant_id', CAFE)).reduce((sum, r) => sum + r.chars, 0), 0);

      // Even if the worker runs for B, there is nothing to do and the engine is not asked again.
      // (The café's own test category is legitimately waiting, so only requests about this dish count.)
      const askedAbout = () => asked.filter((q) => q.toLowerCase().endsWith(`:${text.toLowerCase()}`)).length;
      assert.equal(askedAbout(), 2);
      await runTranslationBatch(admin, { engines: [engine], restaurantId: CAFE });
      assert.equal(askedAbout(), 2, 'the engine was not asked about it again');
      assert.deepEqual((await memory(text, 'hi')).map((m) => m.uses), [1], 'the reuse is counted');

      // A guest of B reads it.
      const menu = ok(await anon.rpc('guest_menu', { p_restaurant: CAFE }));
      assert.equal(menu.flatMap((c) => c.items).find((i) => i.id === b.id).name.hi, `हि ${text}`);
    });

    test('an owner\'s own translation is never remembered, so one owner cannot put words into another\'s menu', async () => {
      const text = n('Pani Puri');
      const mine = await addDish({ name: text, translations: { hi: { name: 'पानी पूरी (मेरी)' } } });
      await runTranslationBatch(admin, { engines: [fake()], restaurantId: RID });
      assert.equal((await dish(mine.id)).translations.hi.name, 'पानी पूरी (मेरी)');
      assert.equal((await memory(text, 'hi')).length, 0, 'the owner\'s Hindi did not enter the memory');
      assert.equal((await memory(text, 'gu')).length, 1, 'the machine\'s Gujarati did');

      const theirs = await addCafeDish({ name: text });
      const s = ok(await admin.from('content_translations').select('locale, status').eq('entity_id', theirs.id).eq('field', 'name'));
      const by = Object.fromEntries(s.map((r) => [r.locale, r.status]));
      assert.equal(by.gu, 'done', 'the machine\'s Gujarati is reused');
      assert.equal(by.hi, 'pending', 'the other restaurant never sees the owner\'s Hindi; it is queued for the engine');
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', theirs.id).single()).translations.hi, undefined);
    });

    test('company staff wording replaces an engine\'s, and correcting it refreshes every automatic translation made from it (never an owner\'s)', async () => {
      const text = n('Bhel Puri');
      const a = await addDish({ name: text });
      await runTranslationBatch(admin, { engines: [fake()], restaurantId: RID });
      const b = await addCafeDish({ name: text });
      const c = await addCafeDish({ name: text, translations: { hi: { name: 'मेरी भेल' } } });
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', b.id).single()).translations.hi.name, `हि ${text}`);

      const result = await staffSave(text, 'hi', 'भेल पूरी');
      assert.equal(result.refreshed, 2, 'both automatic Hindi texts were refreshed');
      assert.equal((await dish(a.id)).translations.hi.name, 'भेल पूरी');
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', b.id).single()).translations.hi.name, 'भेल पूरी');
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', c.id).single()).translations.hi.name, 'मेरी भेल', 'the owner\'s own Hindi is untouched');
      assert.equal((await dish(a.id)).translations.gu.name, `ગુ ${text}`, 'other languages are untouched');
      assert.deepEqual((await memory(text, 'hi')).map((m) => [m.origin, m.verified, m.text]), [['staff', true, 'भेल पूरी']]);

      // The next restaurant gets the company's wording straight away.
      const d = await addCafeDish({ name: text.toUpperCase() });
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', d.id).single()).translations.hi.name, 'भेल पूरी');
    });

    test('a remembered text is used only where it fits the column', async () => {
      const text = n('Chaat');
      await staffSave(text, 'hi', 'च'.repeat(70)); // longer than a category name (60) but fine for a dish name (80)
      const cat = ok(await admin.from('categories').insert({ restaurant_id: CAFE, name: text, sort_order: 997 }).select('id').single());
      const s = ok(await admin.from('content_translations').select('locale, status').eq('entity_id', cat.id).eq('field', 'name'));
      assert.equal(Object.fromEntries(s.map((r) => [r.locale, r.status])).hi, 'pending', 'too long for a category: not used, asked of the engine');
      const dishRow = await addCafeDish({ name: text });
      assert.equal(ok(await admin.from('menu_items').select('translations').eq('id', dishRow.id).single()).translations.hi.name, 'च'.repeat(70));
    });

    test('texts already waiting are filled from the memory when the worker claims them, at no cost', async () => {
      const text = n('Kachori');
      const d = await addDish({ name: text });
      assert.equal((await states(d.id)).hi.status, 'pending');
      await staffSave(text, 'hi', 'कचौरी');
      await staffSave(text, 'gu', 'કચોરી');
      const usageBefore = ok(await admin.from('translation_usage').select('chars').eq('restaurant_id', RID)).reduce((sum, r) => sum + r.chars, 0);
      const jobs = await claim();
      assert.equal(jobs.filter((j) => j.id === d.id).length, 0, 'nothing is handed to the engine for it');
      const row = await dish(d.id);
      assert.equal(row.translations.hi.name, 'कचौरी'); assert.equal(row.translations.gu.name, 'કચોરી');
      assert.equal((await states(d.id)).hi.status, 'done');
      const usageAfter = ok(await admin.from('translation_usage').select('chars').eq('restaurant_id', RID)).reduce((sum, r) => sum + r.chars, 0);
      assert.equal(usageAfter, usageBefore);
    });

    test('long texts are not remembered (descriptions are almost always unique)', async () => {
      const description = `longdesc${TAG} ${'slow cooked black lentils with butter and cream '.repeat(4)}`;
      assert.ok(description.length > 120);
      const d = await addDish({ name: n('Dal Makhani'), description });
      await runTranslationBatch(admin, { engines: [fake()], restaurantId: RID });
      assert.ok((await dish(d.id)).translations.hi.description, 'it was translated');
      const rows = ok(await admin.from('translation_memory').select('source_key').like('source_key', `longdesc${TAG}%`));
      assert.equal(rows.length, 0);
    });

    describe('who may use the memory', () => {
      const staffEmail = 'ops@e2e-platform.test';
      let ops = null;
      before(async () => {
        const client = createClient(URL_, ANON, options);
        const { error } = await client.auth.signInWithPassword({ email: staffEmail, password: PASSWORD });
        ops = error ? null : client;
      });

      test('the table is closed to everyone but the server, and the company functions refuse everyone who is not company staff', async () => {
        const owner = createClient(URL_, ANON, options);
        ok(await owner.auth.signInWithPassword({ email: 'owner@e2e-i18n.test', password: PASSWORD }));
        for (const client of [anon, owner]) {
          assert.match((await client.from('translation_memory').select('*').limit(1)).error?.message ?? '', /permission denied/i);
          for (const [fn, args] of [
            ['platform_translation_memory', { p_filters: {} }],
            ['platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: n('Nope'), p_text: 'नहीं' }],
            ['platform_translation_memory_verify', { p_source_locale: 'en', p_target_locale: 'hi', p_key: 'starters' }],
            ['platform_translation_memory_delete', { p_source_locale: 'en', p_target_locale: 'hi', p_key: 'starters' }],
            ['operator_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: n('Nope'), p_text: 'नहीं' }],
          ]) {
            assert.ok((await client.rpc(fn, args)).error, `${fn} should be refused`);
          }
        }
        assert.equal((await memory(n('Nope'), 'hi')).length, 0);
      });

      test('company staff list, add, confirm and remove entries, with clear refusals for bad input', async (t) => {
        if (!ops) return t.skip(`${staffEmail} does not exist (node scripts/tenants.mjs e2e-setup platform)`);
        const text = n('Staff entry');
        const call = (fn, args) => ops.rpc(fn, args);

        const first = ok(await call('platform_translation_memory', { p_filters: { limit: 5 } }));
        assert.ok(Array.isArray(first.rows) && first.rows.length <= 5);
        for (const key of ['entries', 'checked', 'unchecked', 'uses', 'charsSaved']) assert.equal(typeof first.stats[key], 'number', key);

        assert.equal((await call('platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'en', p_source_text: text, p_text: 'x' })).error.message, 'locale-invalid');
        assert.equal((await call('platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: '   ', p_text: 'x' })).error.message, 'source-invalid');
        assert.equal((await call('platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: 'x'.repeat(121), p_text: 'x' })).error.message, 'source-invalid');
        assert.equal((await call('platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: text, p_text: '  ' })).error.message, 'text-invalid');

        const saved = ok(await call('platform_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: text, p_text: 'स्टाफ', p_verified: false }));
        assert.equal(typeof saved.refreshed, 'number');
        let found = ok(await call('platform_translation_memory', { p_filters: { q: TAG, review: 'unchecked', target: 'hi' } }));
        const mine = found.rows.find((r) => r.sourceText === text);
        assert.ok(mine, 'the new entry is listed as needing a check');
        assert.deepEqual([mine.origin, mine.verified, mine.text, mine.key], ['staff', false, 'स्टाफ', text.toLowerCase()]);

        ok(await call('platform_translation_memory_verify', { p_source_locale: 'en', p_target_locale: 'hi', p_key: mine.key }));
        found = ok(await call('platform_translation_memory', { p_filters: { q: TAG, review: 'checked' } }));
        assert.ok(found.rows.some((r) => r.sourceText === text && r.verified));
        assert.ok(!ok(await call('platform_translation_memory', { p_filters: { q: TAG, review: 'unchecked' } })).rows.some((r) => r.sourceText === text));

        const percent = ok(await call('platform_translation_memory', { p_filters: { q: '%' } }));
        assert.ok(percent.rows.every((r) => r.sourceText.includes('%') || r.text.includes('%')), 'a search for % finds only texts that contain a %, it is not a wildcard');

        ok(await call('platform_translation_memory_delete', { p_source_locale: 'en', p_target_locale: 'hi', p_key: mine.key }));
        assert.equal((await call('platform_translation_memory_delete', { p_source_locale: 'en', p_target_locale: 'hi', p_key: mine.key })).error.message, 'not-found');
        assert.equal((await call('platform_translation_memory_verify', { p_source_locale: 'en', p_target_locale: 'hi', p_key: mine.key })).error.message, 'not-found');
        assert.equal((await call('operator_translation_memory_save', { p_source_locale: 'en', p_target_locale: 'hi', p_source_text: text, p_text: 'x' })).error?.code, '42501', 'even staff cannot call the server-only function');
      });

      test('the starting glossary is there for company staff to check', async (t) => {
        if (!ops) return t.skip(`${staffEmail} does not exist`);
        const found = ok(await ops.rpc('platform_translation_memory', { p_filters: { q: 'contains nuts', limit: 20 } }));
        assert.ok(found.rows.length >= 1, 'the glossary is there (unless someone removed it on purpose)');
      });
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
