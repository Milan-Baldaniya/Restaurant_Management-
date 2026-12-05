// The call-back route against the real server and the real database: a request is stored only with a fresh token and a valid form, bots
// and other sites get nothing, and the visitor's address is never stored. The lead it makes is deleted at the end. No browser is needed
// (this is the data path, so it runs once, on the laptop project). Needs the e2e fixtures: node scripts/tenants.mjs e2e-setup
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { LIVE_READY, LIVE_SKIP_REASON } from './helpers/live';

function env(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const file of ['.env', '.env.local']) {
    const full = path.join(process.cwd(), file);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_]\w*)=(.*)$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test.describe('call-back route', () => {
  test.skip(!LIVE_READY, LIVE_SKIP_REASON);
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'laptop', 'data path only, no viewport involved');
  });
  test.setTimeout(60_000);

  test('stores a request only with a fresh token and a valid form; bots and other sites get nothing', async ({ request }) => {
    const e = env();
    const admin = createClient(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const tag = Math.random().toString(36).slice(2, 10);
    // A made-up visitor address for this run, so the throttle never counts a real visitor (or an earlier run).
    const address = `203.0.113.${1 + Math.floor(Math.random() * 250)}`;
    const headers = { 'x-forwarded-for': address };
    const mobile = `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`;
    const form = { name: `Route Test ${tag}`, restaurant: `Route Dhaba ${tag}`, city: 'Surat', mobile, consent: true, enquiry_ref: '' };
    const stored = async () => (await admin.from('platform_leads').select('*').eq('phone', mobile)).data ?? [];

    try {
      const issued = await request.get('/api/leads');
      expect(issued.status()).toBe(200);
      expect(issued.headers()['cache-control']).toContain('no-store');
      const { token } = (await issued.json()) as { token: string };
      expect(token).toMatch(/^\d{13}\.[0-9a-f]{64}$/);

      // A script that posts the moment it has a token is too fast.
      const fast = await request.post('/api/leads', { headers, data: { ...form, token } });
      expect(fast.status()).toBe(400);
      expect(await fast.json()).toEqual({ error: 'too-fast' });

      await wait(3300);

      // Another site, a forged token, a missing token, a bad body.
      const cross = await request.post('/api/leads', { headers: { ...headers, origin: 'https://evil.example' }, data: { ...form, token } });
      expect(cross.status()).toBe(403);
      const forged = await request.post('/api/leads', { headers, data: { ...form, token: token.replace(/.$/, (c) => (c === '0' ? '1' : '0')) } });
      expect([forged.status(), (await forged.json()).error]).toEqual([400, 'invalid']);
      const missing = await request.post('/api/leads', { headers, data: { ...form } });
      expect([missing.status(), (await missing.json()).error]).toEqual([400, 'invalid']);
      const junk = await request.post('/api/leads', { headers, data: '[1,2,3]' });
      expect(junk.status()).toBe(400);
      const huge = await request.post('/api/leads', { headers, data: { ...form, token, padding: 'x'.repeat(5000) } });
      expect(huge.status()).toBe(413);

      // The same checks as the form: each wrong field gets its own code and nothing is stored.
      for (const [change, code] of [
        [{ mobile: '12345' }, 'mobile-invalid'],
        [{ consent: false }, 'consent-required'],
        [{ name: '   ' }, 'name-required'],
        [{ city: '' }, 'city-required'],
      ] as const) {
        const response = await request.post('/api/leads', { headers, data: { ...form, ...change, token } });
        expect([response.status(), (await response.json()).error], code).toEqual([400, code]);
      }

      // A bot that fills the hidden field is answered like a success and stored nowhere.
      const bot = await request.post('/api/leads', { headers, data: { ...form, enquiry_ref: 'http://spam.example', token } });
      expect([bot.status(), await bot.json()]).toEqual([201, { ok: true }]);
      expect(await stored()).toHaveLength(0);

      // The real thing.
      const sent = await request.post('/api/leads', { headers, data: { ...form, token } });
      expect([sent.status(), await sent.json()]).toEqual([201, { ok: true }]);
      const rows = await stored();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ name: form.name, restaurant: form.restaurant, city: 'Surat', status: 'new', source: 'callback-form', locale: 'hi-Latn', repeat_count: 1 });
      expect(rows[0].consent_version).toMatch(/^callback-/);
      expect(rows[0].ip_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(rows[0])).not.toContain(address);

      // The same number again is one lead, counted, and the visitor is told the same thing.
      const again = await request.post('/api/leads', { headers, data: { ...form, token } });
      expect([again.status(), await again.json()]).toEqual([201, { ok: true }]);
      const counted = await stored();
      expect(counted).toHaveLength(1);
      expect(counted[0].repeat_count).toBe(2);
    } finally {
      await admin.from('platform_leads').delete().eq('phone', mobile);
    }
  });
});
