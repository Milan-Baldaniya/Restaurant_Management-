// Pure decisions about a Supabase access token's claims, shared by the route guard (src/middleware.ts) and the API routes.
// No imports, no browser or server globals: it runs in the Edge runtime, in Node, and in the unit tests (tests/unit/claims.test.mjs).
//
// `getClaims()` (auth-js 2.119.2) hands back the claims of a token whose signature it has already checked against the project's
// public key set (ES256, JWKS cached 10 minutes), or, for a symmetric / key-less token, whose validity the Auth server confirmed. The
// signature only proves WHO SIGNED the token, not WHAT it describes: the project's public anon key is also a validly signed token
// (role `anon`, no `sub`, ten years long). So a request counts as signed in only if the claims describe a real, current, non-anonymous
// person: `sub` present, `role` and `aud` both `authenticated`, `is_anonymous` not true, `exp` in the future.

export interface ClaimsResult {
  data?: { claims?: unknown } | null;
  error?: { name?: string; status?: number } | null;
}

/** True when these (already verified) claims describe a signed-in, non-anonymous person whose token has not expired. */
export function isSignedInClaims(claims: unknown, nowSeconds: number = Math.floor(Date.now() / 1000)): boolean {
  if (!claims || typeof claims !== 'object') return false;
  const c = claims as Record<string, unknown>;
  if (typeof c.sub !== 'string' || c.sub.length === 0) return false;
  if (c.role !== 'authenticated') return false;
  if (c.aud !== 'authenticated') return false;
  if (c.is_anonymous === true) return false;
  if (typeof c.exp !== 'number' || !(c.exp > nowSeconds)) return false;
  return true;
}

/** The person's user id from verified claims, or null when the claims do not describe a signed-in person (see `isSignedInClaims`). */
export function userIdFromClaims(claims: unknown, nowSeconds?: number): string | null {
  return isSignedInClaims(claims, nowSeconds) ? (claims as { sub: string }).sub : null;
}

/**
 * What to do with the answer of `getClaims()`:
 *  - `signed-in`  the claims describe a signed-in person;
 *  - `signed-out` there is no session, the token is bad (signature, expiry, rejected by the Auth server), or the claims are not a person's;
 *  - `recheck`    the answer says nothing about the person (the key set or the Auth server could not be reached): ask `getUser()` once.
 */
export function classifyClaimsResult(result: ClaimsResult | null | undefined, nowSeconds?: number): 'signed-in' | 'signed-out' | 'recheck' {
  if (!result) return 'recheck';
  const { data, error } = result;
  if (data?.claims !== undefined && data?.claims !== null) return isSignedInClaims(data.claims, nowSeconds) ? 'signed-in' : 'signed-out';
  if (!error) return 'signed-out'; // no session at all
  const unreachable = error.name === 'AuthRetryableFetchError' || error.name === 'AuthUnknownError' || (typeof error.status === 'number' && error.status >= 500) || error.status === 0;
  return unreachable ? 'recheck' : 'signed-out';
}

/** Whether a cookie name is one of Supabase's session cookies (`sb-<ref>-auth-token`, or its chunks `sb-<ref>-auth-token.0`, `.1`, ...). */
export function isAuthCookieName(name: string): boolean {
  return /^sb-.+-auth-token(\.\d+)?$/.test(name);
}
