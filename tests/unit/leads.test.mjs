// The call-back form's pure parts: the form rules, the signed token, the address hash and the company's contact numbers.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { LEAD_LIMITS, LEAD_MAX_AGE_MS, LEAD_MIN_AGE_MS, leadGreeting, tidy, validateLead, whatsappPrefill } from '../../src/lib/leads.ts';
import { checkLeadToken, hashAddress, leadsSecret, signLeadToken } from '../../src/lib/leads-token.ts';
import { parsePhone, parseWhatsapp, telHref, whatsappHref } from '../../src/lib/site.ts';

const good = { name: 'Ramesh  Patel', restaurant: ' Patel Dhaba ', city: 'Surat', mobile: '98765 43210', consent: true };

describe('validateLead', () => {
  test('a complete form passes, tidied, with the mobile as ten digits', () => {
    assert.deepEqual(validateLead(good), { ok: true, lead: { name: 'Ramesh Patel', restaurant: 'Patel Dhaba', city: 'Surat', mobile: '9876543210' } });
  });

  test('the first problem is reported in the order the fields appear', () => {
    assert.deepEqual(validateLead({}), { ok: false, error: 'name-required', field: 'name' });
    assert.deepEqual(validateLead({ ...good, name: '   ', restaurant: '' }), { ok: false, error: 'name-required', field: 'name' });
    assert.deepEqual(validateLead({ ...good, restaurant: '' }), { ok: false, error: 'restaurant-required', field: 'restaurant' });
    assert.deepEqual(validateLead({ ...good, city: '' }), { ok: false, error: 'city-required', field: 'city' });
    assert.deepEqual(validateLead({ ...good, mobile: '12345', consent: false }), { ok: false, error: 'mobile-invalid', field: 'mobile' });
    assert.deepEqual(validateLead({ ...good, consent: false }), { ok: false, error: 'consent-required', field: 'consent' });
  });

  test('consent must be exactly true, never something that looks like it', () => {
    for (const consent of ['true', 'on', 1, undefined, null, {}]) assert.equal(validateLead({ ...good, consent }).ok, false, String(consent));
  });

  test('mobile numbers: ten digits only, no silent truncation', () => {
    for (const mobile of ['98765432101', '987654321', 'abcdefghij', '', null, 9876543210]) assert.equal(validateLead({ ...good, mobile }).ok, false, String(mobile));
    assert.equal(validateLead({ ...good, mobile: '(98765) 43210' }).ok, true);
  });

  test('every text has a limit that matches the database', () => {
    assert.equal(validateLead({ ...good, name: 'a'.repeat(LEAD_LIMITS.name) }).ok, true);
    assert.deepEqual(validateLead({ ...good, name: 'a'.repeat(LEAD_LIMITS.name + 1) }), { ok: false, error: 'field-too-long', field: 'name' });
    assert.deepEqual(validateLead({ ...good, restaurant: 'a'.repeat(LEAD_LIMITS.restaurant + 1) }), { ok: false, error: 'field-too-long', field: 'restaurant' });
    assert.deepEqual(validateLead({ ...good, city: 'a'.repeat(LEAD_LIMITS.city + 1) }), { ok: false, error: 'field-too-long', field: 'city' });
  });

  test('control characters and runs of spaces are removed, other scripts are kept', () => {
    assert.equal(tidy('  a\u0000b\n\tc   d '), 'a b c d');
    assert.equal(validateLead({ ...good, name: 'રમેશ પટેલ' }).lead.name, 'રમેશ પટેલ');
  });
});

describe('the WhatsApp texts', () => {
  test('the approved prefill has blanks until the form knows the answers', () => {
    assert.equal(whatsappPrefill(), 'Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: ___, shehar: ___.');
    assert.equal(whatsappPrefill(' Patel Dhaba', 'Surat'), 'Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: Patel Dhaba, shehar: Surat.');
  });
  test('the company greets a lead by name', () => {
    assert.match(leadGreeting(' Ramesh '), /^Namaste Ramesh, /);
    assert.match(leadGreeting(''), /^Namaste ji, /);
  });
});

describe('the form token', () => {
  const secret = 'test-secret';
  const issued = 1_800_000_000_000;

  test('is refused while too fresh, accepted in its window, refused when old', () => {
    const token = signLeadToken(secret, issued);
    assert.match(token, /^\d{13}\.[0-9a-f]{64}$/);
    assert.equal(checkLeadToken(secret, token, issued + LEAD_MIN_AGE_MS - 1), 'too-fast');
    assert.equal(checkLeadToken(secret, token, issued + LEAD_MIN_AGE_MS), 'ok');
    assert.equal(checkLeadToken(secret, token, issued + LEAD_MAX_AGE_MS), 'ok');
    assert.equal(checkLeadToken(secret, token, issued + LEAD_MAX_AGE_MS + 1), 'expired');
  });

  test('a forged, edited, foreign or malformed token is invalid', () => {
    const token = signLeadToken(secret, issued);
    const [time, signature] = token.split('.');
    const now = issued + 10_000;
    assert.equal(checkLeadToken('other-secret', token, now), 'invalid');
    assert.equal(checkLeadToken(secret, `${Number(time) - 60_000}.${signature}`, now), 'invalid', 'an earlier time with the old signature');
    assert.equal(checkLeadToken(secret, `${time}.${'0'.repeat(64)}`, now), 'invalid');
    assert.equal(checkLeadToken(secret, `${time}.${signature}.x`, now), 'invalid');
    for (const bad of ['', 'x', '1.2', undefined, null, 5, {}, `${'9'.repeat(200)}`]) assert.equal(checkLeadToken(secret, bad, now), 'invalid', String(bad));
  });
});

describe('the address hash and the secret', () => {
  test('is stable per address and secret, differs between them, and never contains the address', () => {
    const a = hashAddress('s1', '203.0.113.7');
    assert.equal(a, hashAddress('s1', '203.0.113.7'));
    assert.notEqual(a, hashAddress('s1', '203.0.113.8'));
    assert.notEqual(a, hashAddress('s2', '203.0.113.7'));
    assert.match(a, /^[0-9a-f]{64}$/);
    assert.ok(!a.includes('203'));
  });

  test('LEADS_SECRET wins, the service key is the fallback, nothing means no form', () => {
    assert.equal(leadsSecret({ LEADS_SECRET: ' own ', SUPABASE_SERVICE_ROLE_KEY: 'k' }), 'own');
    const derived = leadsSecret({ SUPABASE_SERVICE_ROLE_KEY: 'k' });
    assert.match(derived, /^[0-9a-f]{64}$/);
    assert.notEqual(derived, 'k', 'the service key itself is never used as the secret');
    assert.equal(derived, leadsSecret({ SUPABASE_SERVICE_ROLE_KEY: 'k' }));
    assert.equal(leadsSecret({}), null);
  });
});

describe('the company contact numbers', () => {
  test('an Indian mobile is accepted in every usual writing and nothing else is', () => {
    for (const written of ['9876543210', '98765 43210', '+91 98765 43210', '91-98765-43210', '09876543210', '(+91) 98765-43210']) {
      assert.equal(parseWhatsapp(written), '919876543210', written);
      assert.equal(parsePhone(written), '+919876543210', written);
    }
    // A digit too many or too few, a landline-looking start, letters, other countries and non-strings all become "no number".
    for (const bad of ['98765432101', '987654321', '5876543210', '98765 4321O', '+1 415 555 2671', '', '   ', null, undefined, 9876543210]) {
      assert.equal(parseWhatsapp(bad), null, String(bad));
      assert.equal(parsePhone(bad), null, String(bad));
    }
  });

  test('a missing number draws no link; a good one builds the wa.me and tel links', () => {
    assert.equal(whatsappHref('hi', null), null);
    assert.equal(telHref(null), null);
    assert.equal(whatsappHref('hi', 'not a number'), null);
    assert.equal(whatsappHref('Namaste, mera restaurant: A & B', '98765 43210'), `https://wa.me/919876543210?text=${encodeURIComponent('Namaste, mera restaurant: A & B')}`);
    assert.equal(telHref('98765 43210'), 'tel:+919876543210');
  });

  test('connecting the numbers is only the build settings: CONTACT reads them', async () => {
    const before = { ...process.env };
    try {
      delete process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
      delete process.env.NEXT_PUBLIC_CONTACT_PHONE;
      delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
      const none = await import('../../src/lib/site.ts?contact=none');
      assert.deepEqual(none.CONTACT, { whatsapp: null, phone: null, email: null });
      assert.equal(none.whatsappHref('x'), null);

      process.env.NEXT_PUBLIC_CONTACT_WHATSAPP = '98765 43210';
      process.env.NEXT_PUBLIC_CONTACT_PHONE = '+91 91234 56789';
      process.env.NEXT_PUBLIC_CONTACT_EMAIL = ' Hello@Restonu.in ';
      const set = await import('../../src/lib/site.ts?contact=set');
      assert.deepEqual(set.CONTACT, { whatsapp: '919876543210', phone: '+919123456789', email: 'hello@restonu.in' });
      assert.equal(set.whatsappHref('x'), 'https://wa.me/919876543210?text=x');
    } finally {
      for (const key of ['NEXT_PUBLIC_CONTACT_WHATSAPP', 'NEXT_PUBLIC_CONTACT_PHONE', 'NEXT_PUBLIC_CONTACT_EMAIL']) {
        if (before[key] === undefined) delete process.env[key];
        else process.env[key] = before[key];
      }
    }
  });
});
