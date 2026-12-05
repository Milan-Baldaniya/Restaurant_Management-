// The call-back requests from the public site, against the REAL database (the e2e-platform and e2e-free fixtures).
//   node scripts/tenants.mjs e2e-setup free platform && node --experimental-strip-types --no-warnings --test tests/db/leads.test.mjs
// What it proves: only the website's server (service role) can store a request and it checks everything again; the throttle, the repeat
// merge and the retention work; the table is closed to the browser; company staff read and update leads and a restaurant owner is
// turned away. Every lead this run makes carries a per-run tag in its name and is deleted at the end.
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
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE, E2E_PASSWORD: PASSWORD, E2E_FREE_ID: FREE } = env;
const ready = Boolean(URL_ && ANON && SERVICE && PASSWORD && FREE);
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;
const signIn = async (email) => {
  const c = createClient(URL_, ANON, options);
  const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null, `sign in ${email}: ${error?.message}`);
  return c;
};

const TAG = Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]).join('');
/** A ten-digit mobile that belongs to this run (9 + eight random digits + a counter digit). */
let counter = 0;
const mobile = () => `9${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}${counter++ % 10}`;
const ip = (n) => `db-test-${TAG}-${n}`;
const payload = (over = {}) => ({ name: `DB Lead ${TAG}`, restaurant: `DB Dhaba ${TAG}`, city: 'Surat', mobile: mobile(), consent: true, consentVersion: 'db-test', source: 'callback-form', locale: 'hi-Latn', ...over });
const submit = (data, address) => admin.rpc('operator_lead_submit', { p_payload: data, p_ip_hash: address });
const ok = (r) => {
  assert.equal(r.error, null, r.error?.message);
  return r.data;
};
/** How many leads this run has made so far. */
const mine = async () => (await admin.from('platform_leads').select('id', { count: 'exact', head: true }).like('ip_hash', `db-test-${TAG}-%`)).count ?? 0;

describe('call-back requests', { skip: ready ? false : 'fixtures missing (node scripts/tenants.mjs e2e-setup free platform)' }, () => {
  let ops;
  let owner;

  before(async () => {
    [ops, owner] = await Promise.all([signIn('ops@e2e-platform.test'), signIn('owner@e2e-free.test')]);
  });

  after(async () => {
    await admin.from('platform_leads').delete().like('ip_hash', `db-test-${TAG}-%`);
  });

  describe('storing a request (the website\'s server only)', () => {
    test('stores one lead with the consent, the keyed address and no address anywhere', async () => {
      const data = payload();
      const made = ok(await submit(data, ip(1)));
      assert.equal(made.duplicate, false);
      const row = ok(await admin.from('platform_leads').select('*').eq('id', made.id).single());
      assert.equal(row.status, 'new');
      assert.equal(row.phone, data.mobile);
      assert.equal(row.restaurant, data.restaurant);
      assert.equal(row.city, 'Surat');
      assert.equal(row.consent_version, 'db-test');
      assert.equal(row.repeat_count, 1);
      assert.ok(row.consent_at && row.created_at);
      assert.equal(row.ip_hash, ip(1));
    });

    test('checks everything again: a wrong payload is refused with a short code and nothing is stored', async () => {
      const countBefore = await mine();
      const cases = [
        [payload({ name: '  ' }), 'name-required'],
        [payload({ name: 'x'.repeat(81) }), 'field-too-long'],
        [payload({ restaurant: '' }), 'restaurant-required'],
        [payload({ restaurant: 'x'.repeat(121) }), 'field-too-long'],
        [payload({ city: '' }), 'city-required'],
        [payload({ city: 'x'.repeat(61) }), 'field-too-long'],
        [payload({ mobile: '12345' }), 'mobile-invalid'],
        [payload({ mobile: '98765432101' }), 'mobile-invalid'],
        [payload({ consent: false }), 'consent-required'],
        [payload({ consent: 'true' }), 'consent-required'],
        [{ ...payload(), consent: undefined }, 'consent-required'],
        [payload({ consentVersion: '' }), 'invalid'],
      ];
      for (const [data, code] of cases) assert.equal((await submit(data, ip(2))).error?.message, code, code);
      assert.equal((await submit(payload(), '')).error?.message, 'invalid', 'an empty address hash');
      assert.equal((await admin.rpc('operator_lead_submit', { p_payload: null, p_ip_hash: ip(2) })).error?.message, 'invalid');
      assert.equal(await mine(), countBefore, 'nothing was stored');
    });

    test('three new requests per address per hour, the fourth is throttled; another address is not', async () => {
      const known = payload();
      ok(await submit(known, ip(3)));
      for (let i = 0; i < 2; i++) ok(await submit(payload(), ip(3)));
      assert.equal((await submit(payload(), ip(3))).error?.message, 'too-many');
      // A throttled address gets the same refusal for a number that already has an open request, so the merge cannot be used to ask "is it known?".
      assert.equal((await submit(known, ip(3))).error?.message, 'too-many');
      ok(await submit(payload(), ip(4)));
    });

    test('the same number again within a day is counted on the open lead, answers the same, and is not throttled as new', async () => {
      const data = payload({ restaurant: `Repeat Dhaba ${TAG}` });
      const first = ok(await submit(data, ip(5)));
      const again = ok(await submit({ ...data, restaurant: 'ignored second spelling' }, ip(5)));
      assert.equal(again.id, first.id);
      assert.equal(again.duplicate, true);
      const row = ok(await admin.from('platform_leads').select('repeat_count, restaurant').eq('id', first.id).single());
      assert.equal(row.repeat_count, 2);
      assert.equal(row.restaurant, `Repeat Dhaba ${TAG}`, 'what the person first said is kept');
      // A closed lead (spam, archived) no longer absorbs repeats: a new request makes a new row.
      ok(await admin.from('platform_leads').update({ status: 'archived' }).eq('id', first.id));
      assert.equal(ok(await submit(data, ip(6))).duplicate, false);
    });

    test('the browser cannot store, read or change anything directly, nor call the server-only functions', async () => {
      const row = payload();
      const tryInsert = await anon.from('platform_leads').insert({ name: 'x', phone: row.mobile, consent_at: new Date().toISOString(), consent_version: 'v', ip_hash: ip(7) });
      assert.match(tryInsert.error?.message ?? '', /permission denied|row-level security/i);
      for (const client of [anon, owner, ops]) {
        const read = await client.from('platform_leads').select('id').limit(1);
        assert.ok(read.error || (read.data ?? []).length === 0, 'the table is closed to every browser client, staff included');
      }
      for (const client of [anon, owner, ops]) {
        assert.ok((await client.rpc('operator_lead_submit', { p_payload: row, p_ip_hash: ip(7) })).error, 'operator_lead_submit is service-role only');
        assert.ok((await client.rpc('operator_leads_purge', { p_months: 12 })).error, 'operator_leads_purge is service-role only');
      }
    });
  });

  describe('company staff', () => {
    test('read the list with filters and stats; a restaurant owner and a stranger are turned away', async () => {
      const made = ok(await submit(payload({ name: `Staff View ${TAG}` }), ip(8)));
      assert.equal((await owner.rpc('platform_leads', { p_filters: {} })).error?.code, '42501');
      assert.ok((await anon.rpc('platform_leads', { p_filters: {} })).error);

      const found = ok(await ops.rpc('platform_leads', { p_filters: { q: `Staff View ${TAG}` } }));
      assert.equal(found.total, 1);
      const lead = found.rows[0];
      assert.equal(lead.id, made.id);
      assert.deepEqual(Object.keys(lead).sort(), ['city', 'contactedAt', 'convertedRestaurantId', 'createdAt', 'id', 'locale', 'name', 'notes', 'phone', 'repeatCount', 'restaurant', 'source', 'status', 'updatedAt']);
      assert.equal(lead.status, 'new');
      assert.ok(!('ip_hash' in lead) && !('ipHash' in lead), 'the address hash never reaches the portal');
      assert.deepEqual(Object.keys(found.stats).sort(), ['archived', 'contacted', 'converted', 'new', 'open', 'spam', 'total']);
      assert.ok(found.stats.new >= 1 && found.stats.open >= found.stats.new);

      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: lead.phone.slice(2, 8) } })).rows.some((r) => r.id === made.id), true, 'a part of the number finds it');
      const written = `+91 ${lead.phone.slice(0, 5)} ${lead.phone.slice(5)}`;
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: written } })).rows.some((r) => r.id === made.id), true, 'a number written with +91 and a space finds it');
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: `0${lead.phone}` } })).rows.some((r) => r.id === made.id), true, 'a leading 0 is ignored');
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: 'Zzz Table 7' } })).total, 0, 'a digit inside a text query is not matched against every number');
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: '%' } })).total, 0, 'wildcards are not patterns');
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: `Staff View ${TAG}`, status: 'open' } })).total, 1);
      assert.equal(ok(await ops.rpc('platform_leads', { p_filters: { q: `Staff View ${TAG}`, status: 'spam' } })).total, 0);
      assert.equal((await ops.rpc('platform_leads', { p_filters: { status: 'nonsense' } })).error?.message, 'status-invalid');
      const page = ok(await ops.rpc('platform_leads', { p_filters: { limit: 1, offset: 0 } }));
      assert.equal(page.rows.length, 1);
      assert.ok(page.total >= 1);
    });

    test('change a lead\'s state and notes; contacted_at is set once; wrong input is refused', async () => {
      const made = ok(await submit(payload({ name: `Staff Edit ${TAG}` }), ip(9)));
      assert.equal((await owner.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'contacted' })).error?.code, '42501');

      const first = ok(await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'contacted', p_notes: 'called, will visit' }));
      assert.equal(first.status, 'contacted');
      assert.equal(first.notes, 'called, will visit');
      assert.ok(first.contactedAt);
      const second = ok(await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'converted' }));
      assert.equal(second.status, 'converted');
      assert.equal(second.notes, 'called, will visit', 'null notes leave the notes as they are');
      assert.equal(second.contactedAt, first.contactedAt, 'contacted_at records the first time only');
      assert.equal(ok(await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'converted', p_notes: '' })).notes, '', 'an empty text clears the notes');
      const notesOnly = ok(await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: null, p_notes: 'only the notes' }));
      assert.deepEqual([notesOnly.status, notesOnly.notes], ['converted', 'only the notes'], 'a null status keeps the state');

      assert.equal((await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'won' })).error?.message, 'status-invalid');
      assert.equal((await ops.rpc('platform_lead_set_status', { p_id: made.id, p_status: 'new', p_notes: 'x'.repeat(2001) })).error?.message, 'text-invalid');
      assert.equal((await ops.rpc('platform_lead_set_status', { p_id: '00000000-0000-0000-0000-000000000000', p_status: 'new' })).error?.message, 'not-found');
    });
  });

  describe('retention', () => {
    // The purge is what the weekly cron runs: it removes EVERY lead older than the limit, this run's and anyone's, exactly as in production.
    test('the purge removes what is older than the limit and nothing newer', async () => {
      const old = ok(await submit(payload(), ip(10)));
      const fresh = ok(await submit(payload(), ip(11)));
      ok(await admin.from('platform_leads').update({ created_at: new Date(Date.now() - 400 * 24 * 3600 * 1000).toISOString() }).eq('id', old.id));
      assert.equal((await admin.rpc('operator_leads_purge', { p_months: 0 })).error?.message, 'invalid');
      const purged = ok(await admin.rpc('operator_leads_purge', { p_months: 12 }));
      assert.ok(purged >= 1);
      assert.equal((await admin.from('platform_leads').select('id').eq('id', old.id)).data.length, 0);
      assert.equal((await admin.from('platform_leads').select('id').eq('id', fresh.id)).data.length, 1);
    });
  });
});
