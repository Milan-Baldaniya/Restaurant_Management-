// POST /api/auth/login  { identifier, password }
// The server fallback of the sign-in. The browser signs in to Supabase itself (an email, or the synthetic address of a mobile-only
// account; see `signInWithIdentifier`), so this route is reached only for a 10-digit mobile number that belongs to an account with a
// REAL email: the server alone may look that email up (returning it to the browser would leak it). It resolves the mobile number to
// the account's Supabase Auth email via service_role and calls signInWithPassword on the SSR server client, so the session cookies are
// written to the response. An email identifier is still accepted (older clients, scripts).
//
// Every call made here reaches Supabase from the server's one address, so Supabase's per-address sign-in limit is shared by everybody.
// A small throttle per identifier keeps one person's guessing (or one attacker's) from using up that shared allowance.
import { NextResponse, type NextRequest } from 'next/server';
import { classifyLoginIdentifier, isSyntheticAuthEmail } from '@/lib/credentials';
import { createServerSupabase, createServiceSupabase } from '@/lib/supabase/server';
import { fail, sameOrigin } from '@/app/api/admin/staff/_shared';

export const dynamic = 'force-dynamic';

// Best effort and per server instance (a restart or another instance starts from zero): it blunts guessing, it is not a lock-out.
const WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const MAX_TRACKED = 5000;
const attempts = new Map<string, { count: number; resetAt: number }>();

/** Counts one attempt for this identifier. Returns the seconds to wait when the allowance is used up, else `null`. */
function takeAttempt(key: string, now = Date.now()): number | null {
  const entry = attempts.get(key);
  if (entry && entry.resetAt > now) {
    if (entry.count >= MAX_ATTEMPTS) return Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    entry.count += 1;
    return null;
  }
  if (entry) attempts.delete(key);
  if (attempts.size >= MAX_TRACKED) {
    for (const [other, value] of attempts) if (value.resetAt <= now) attempts.delete(other);
    // Still full of live entries: drop the oldest ones (a Map iterates in insertion order) to stay bounded.
    for (const oldest of attempts.keys()) {
      if (attempts.size < MAX_TRACKED) break;
      attempts.delete(oldest);
    }
  }
  attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  return null;
}

function rateLimited(retryAfterSeconds: number) {
  const response = fail('rate-limited', 429);
  response.headers.set('Retry-After', String(retryAfterSeconds));
  return response;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { identifier?: unknown; password?: unknown; skipSynthetic?: unknown } | null;
  const password = typeof body?.password === 'string' ? body.password : '';
  const classified = classifyLoginIdentifier(body?.identifier);

  if (classified.kind === 'invalid' || !password) {
    return fail('invalid-credentials', 400);
  }

  const key = `${classified.kind}:${classified.value}`;
  const wait = takeAttempt(key);
  if (wait !== null) return rateLimited(wait);

  let authEmail: string;
  if (classified.kind === 'email') {
    authEmail = classified.value;
  } else {
    const admin = createServiceSupabase();
    const { data, error } = await admin.rpc('operator_resolve_login_email', { p_mobile: classified.value });
    if (error) return fail('unknown', 500);
    // Same answer as a wrong password, so this route cannot be used to find out which mobile numbers have an account.
    if (typeof data !== 'string' || !data) return fail('invalid-credentials', 401);
    // The browser has already tried these exact details against a mobile-only account's own address; trying again from here would only
    // spend the server's shared Supabase allowance on every wrong password.
    if (body?.skipSynthetic === true && isSyntheticAuthEmail(data)) return fail('invalid-credentials', 401);
    authEmail = data;
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
  if (error || !data.user) {
    const e = error as { status?: number; code?: string; name?: string; message?: string } | null;
    if (e?.status === 429 || e?.code === 'over_request_rate_limit') return fail('rate-limited', 429);
    if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e?.message ?? '')) return fail('network', 503);
    if (e?.status === 400 || e?.code === 'invalid_credentials') return fail('invalid-credentials', 401);
    return fail('unknown', 500);
  }

  attempts.delete(key);
  return NextResponse.json({ ok: true });
}
