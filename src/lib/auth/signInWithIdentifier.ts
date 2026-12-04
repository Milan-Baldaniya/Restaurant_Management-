// Browser-side sign-in for an email or a 10-digit mobile number (restaurant staff, company staff and the change-password check).
//
// Why not always go through `/api/auth/login`: that route signs in from the server, so Supabase sees ONE address (the server) for every
// person, and its per-address sign-in rate limit is then shared by everybody: a few failed attempts could lock every user out. Signing
// in from the browser keeps the limit per person, as it is for any Supabase app.
//   - An email signs in directly from the browser.
//   - A mobile number first tries the synthetic address of a mobile-only account (`mobile-<10>@phone.restaurant.local`, the login of
//     accounts created without an email). Only when that is refused as wrong credentials does it ask the server, which alone may look
//     up an account that has a REAL email but signs in with its mobile (handing that email to the browser would leak it).
// A rate-limited or unreachable first attempt stops there: the fallback would only repeat it.
import { classifyLoginIdentifier, syntheticAuthEmail } from '@/lib/credentials';
import { supabase } from '@/lib/supabase/client';

export type SignInReason = 'invalid-credentials' | 'rate-limited' | 'network' | 'unknown';
export type SignInOutcome = { ok: true } | { ok: false; reason: SignInReason };

type AuthErrorLike = { status?: number; code?: string; name?: string; message?: string };

const NETWORK_MESSAGE = /failed to fetch|network|load failed/i;

/** What Supabase Auth's answer to "sign in with this password" means: too many tries, no connection, or wrong credentials. */
export function classifySignInError(error: AuthErrorLike): SignInReason {
  if (error.status === 429 || error.code === 'over_request_rate_limit') return 'rate-limited';
  if (error.name === 'AuthRetryableFetchError' || NETWORK_MESSAGE.test(error.message ?? '')) return 'network';
  if (error.status === 400 || error.status === 401 || error.code === 'invalid_credentials') return 'invalid-credentials';
  return 'unknown';
}

async function signInDirect(email: string, password: string): Promise<SignInOutcome> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, reason: classifySignInError(error as AuthErrorLike) };
    return data.user ? { ok: true } : { ok: false, reason: 'unknown' };
  } catch (thrown) {
    return { ok: false, reason: classifySignInError(thrown as AuthErrorLike) === 'network' ? 'network' : 'unknown' };
  }
}

/** The server's sign-in, for a mobile number that belongs to an account with a real email. It writes the session cookies itself. */
async function signInViaServer(mobile: string, password: string): Promise<SignInOutcome> {
  let response: Response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // `skipSynthetic`: the browser has just tried this mobile's own address, so the server need not repeat that for mobile-only accounts.
      body: JSON.stringify({ identifier: mobile, password, skipSynthetic: true }),
      credentials: 'same-origin',
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (response.ok && json?.ok) return { ok: true };
  if (response.status === 429 || json?.error === 'rate-limited') return { ok: false, reason: 'rate-limited' };
  if (response.status === 503 || json?.error === 'network') return { ok: false, reason: 'network' };
  if (response.status === 400 || response.status === 401 || json?.error === 'invalid-credentials') return { ok: false, reason: 'invalid-credentials' };
  return { ok: false, reason: 'unknown' };
}

/** Signs in with an email or a 10-digit mobile number and a password. On success the Supabase session is stored (cookies), as usual. */
export async function signInWithIdentifier(identifier: string, password: string): Promise<SignInOutcome> {
  const classified = classifyLoginIdentifier(identifier);
  if (classified.kind === 'invalid' || !password) return { ok: false, reason: 'invalid-credentials' };
  if (classified.kind === 'email') return signInDirect(classified.value, password);

  const first = await signInDirect(syntheticAuthEmail(classified.value), password);
  if (first.ok || first.reason !== 'invalid-credentials') return first;
  return signInViaServer(classified.value, password);
}
