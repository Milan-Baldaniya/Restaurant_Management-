// S2 probe: runs the middleware's exact decision (createServerClient + getClaims + classifyClaimsResult, getUser on "recheck") in Node against the
// live project, for a real session and for forged ones, and counts the Auth-server calls each one makes. No token is printed.
//   node --experimental-strip-types --no-warnings docs/perf/staff-boot/guard-probe.mjs
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { classifyClaimsResult } from '../../../src/lib/auth/claims.ts';

const env = {};
for (const f of ['.env', '.env.local']) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Za-z_]\w*)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const ref = new URL(url).hostname.split('.')[0];

// Count what reaches the Auth server.
const calls = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const u = typeof input === 'string' ? input : input.url;
  if (u.startsWith(url)) calls.push(new URL(u).pathname.replace('/auth/v1', 'auth'));
  return realFetch(input, init);
};

const b64url = (v) => Buffer.from(v).toString('base64url');
const cookieFor = (session) => ({ name: `sb-${ref}-auth-token`, value: `base64-${b64url(JSON.stringify(session))}` });

async function guard(cookies) {
  calls.length = 0;
  const supabase = createServerClient(url, anon, { cookies: { getAll: () => cookies, setAll: () => undefined } });
  const t = performance.now();
  let verdict = 'recheck';
  try { verdict = classifyClaimsResult(await supabase.auth.getClaims()); } catch { verdict = 'recheck'; }
  let signedIn;
  let via = 'claims';
  if (verdict === 'recheck') { via = 'getUser'; try { signedIn = Boolean((await supabase.auth.getUser()).data.user); } catch { signedIn = false; } }
  else signedIn = verdict === 'signed-in';
  return { verdict, via, signedIn, ms: Math.round(performance.now() - t), authCalls: [...calls] };
}

// A real staff session (as the browser would hold it).
const real = createClient(url, anon, { auth: { persistSession: false } });
const { data: s, error } = await real.auth.signInWithPassword({ email: 'owner@e2e-live.test', password: env.E2E_PASSWORD });
if (error) throw error;
const session = s.session;
const now = Math.floor(Date.now() / 1000);
const header = (h) => b64url(JSON.stringify(h));
const forged = (h) => `${header(h)}.${b64url(JSON.stringify({ sub: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', exp: now + 3600, iat: now }))}.${b64url(Buffer.alloc(64, 7))}`;
const kid = JSON.parse(Buffer.from(session.access_token.split('.')[0], 'base64url').toString()).kid;
const fake = (accessToken) => ({ access_token: accessToken, refresh_token: 'forged', token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated' } });

const out = {
  realSession_cold: await guard([cookieFor(session)]),
  realSession_warm: await guard([cookieFor(session)]),
  realSession_warm_again: await guard([cookieFor(session)]),
  noCookie: await guard([]),
  forgedES256_realKid_noiseSignature: await guard([cookieFor(fake(forged({ alg: 'ES256', typ: 'JWT', kid })))]),
  forgedES256_unknownKid: await guard([cookieFor(fake(forged({ alg: 'ES256', typ: 'JWT', kid: '00000000-0000-4000-8000-0000000000aa' })))]),
  forgedHS256: await guard([cookieFor(fake(forged({ alg: 'HS256', typ: 'JWT' })))]),
  anonKeyOnly: await guard([cookieFor(fake(anon))]),
  notAToken: await guard([cookieFor(fake('not-a-jwt'))]),
};
console.log(JSON.stringify(out, null, 2));
fs.writeFileSync('docs/perf/staff-boot/guard-probe-result.json', JSON.stringify(out, null, 2));
process.exit(0);
