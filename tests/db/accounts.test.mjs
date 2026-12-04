// The "claimed" rule of operator_account_lookup, run against the REAL Supabase project with a throwaway user (never a real one).
//   npm run test:db
// A mobile number or email is only typed in by whoever adds a person, never verified. An account counts as CLAIMED only once the person has
// really signed in AND chosen their own password; until then the temporary password is known to whoever created it, and the server
// refuses to add the same person to a second restaurant (see provisionMember in src/app/api/admin/staff/_shared.ts).
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { generatePassword } from '../../src/lib/temporaryPassword.ts';

const ROOT = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const env = {};
for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(`${ROOT}${file}`)) continue;
  for (const line of fs.readFileSync(`${ROOT}${file}`, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const { NEXT_PUBLIC_SUPABASE_URL: URL_, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SERVICE } = env;
const ready = Boolean(URL_ && ANON && SERVICE);

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const anon = ready ? createClient(URL_, ANON, options) : null;
const admin = ready ? createClient(URL_, SERVICE, options) : null;

describe('account claimed rule', { skip: ready ? false : 'Supabase keys not set in .env / .env.local' }, () => {
  const stamp = Date.now();
  const email = `probe-${stamp}@e2e-acct.test`;
  // A made-up 10-digit mobile number in the metadata only (no restaurant is involved), unlikely to be anybody's.
  const mobile = `5${String(stamp).slice(-9)}`;
  const temporary = generatePassword();
  const chosen = generatePassword();
  let userId = null;
  let person = null;

  const lookup = async (args) => {
    const { data, error } = await admin.rpc('operator_account_lookup', { p_email: null, p_mobile: null, p_except: null, ...args });
    assert.equal(error, null, error?.message);
    return data;
  };

  before(async () => {
    const made = await admin.auth.admin.createUser({
      email,
      password: temporary,
      email_confirm: true,
      user_metadata: { must_change_password: true, has_real_email: true, mobile },
    });
    assert.equal(made.error, null, made.error?.message);
    userId = made.data.user.id;
  });

  after(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  test('a person who has never signed in is not claimed', async () => {
    const found = await lookup({ p_email: email, p_mobile: mobile });
    assert.equal(found.emailMatch?.userId, userId);
    assert.equal(found.emailMatch.claimed, false);
    assert.equal(found.mobileMatch?.userId, userId);
    assert.equal(found.mobileMatch.claimed, false);
    // The address is confirmed (accounts are made with email_confirm), which is exactly why "confirmed" cannot be the rule.
    assert.equal(found.emailMatch.confirmed, true);
  });

  test('signing in with the temporary password is not enough: they must still choose their own', async () => {
    person = createClient(URL_, ANON, options);
    const { error } = await person.auth.signInWithPassword({ email, password: temporary });
    assert.equal(error, null, error?.message);
    const found = await lookup({ p_email: email, p_mobile: mobile });
    assert.equal(found.emailMatch.claimed, false);
    assert.equal(found.mobileMatch.claimed, false);
  });

  test('once they have signed in and chosen their own password the account is claimed', async () => {
    const { error } = await person.auth.updateUser({ password: chosen, data: { must_change_password: false } });
    assert.equal(error, null, error?.message);
    const found = await lookup({ p_email: email, p_mobile: mobile });
    assert.equal(found.emailMatch.claimed, true);
    assert.equal(found.mobileMatch.claimed, true);
  });

  test('a lookup of an address nobody has returns no match', async () => {
    const found = await lookup({ p_email: `nobody-${stamp}@e2e-acct.test` });
    assert.equal(found.emailMatch, null);
  });

  test('only the server can ask: the public key and a signed-in person are refused', async () => {
    const asAnon = await anon.rpc('operator_account_lookup', { p_email: email, p_mobile: null, p_except: null });
    assert.ok(asAnon.error, 'anon should be refused');
    const asPerson = await person.rpc('operator_account_lookup', { p_email: email, p_mobile: null, p_except: null });
    assert.ok(asPerson.error, 'a signed-in person should be refused');
  });
});
