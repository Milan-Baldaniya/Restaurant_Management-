// The route guard's decision about a verified token (src/lib/auth/claims.ts). A signature only proves who signed a token: the public anon
// key is signed too, so the claims themselves must describe a real, current, non-anonymous person.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { classifyClaimsResult, isAuthCookieName, isSignedInClaims, userIdFromClaims } from '../../src/lib/auth/claims.ts';

const NOW = 1_800_000_000;
// The claim names a real staff token carries (docs/perf/DIAGNOSTICS.md S1), values made up.
const staff = () => ({
  iss: 'https://example.supabase.co/auth/v1',
  sub: '2b0c8a0e-5b6e-4c53-9f4b-0f6d0d2a9b11',
  aud: 'authenticated',
  exp: NOW + 3600,
  iat: NOW,
  email: 'owner@example.test',
  phone: '',
  app_metadata: { provider: 'email' },
  user_metadata: {},
  role: 'authenticated',
  aal: 'aal1',
  amr: [{ method: 'password', timestamp: NOW }],
  session_id: 'a1b2c3',
  is_anonymous: false,
});

describe('isSignedInClaims', () => {
  test('accepts the claims of a signed-in staff person', () => {
    assert.equal(isSignedInClaims(staff(), NOW), true);
  });

  test('the public anon key (role anon, no sub, ten years long) is not a person', () => {
    const anon = { iss: 'supabase', ref: 'abcdefghijklmnop', role: 'anon', iat: NOW, exp: NOW + 315_576_000 };
    assert.equal(isSignedInClaims(anon, NOW), false);
  });

  test('an anon key that was given a sub and an authenticated aud is still not "authenticated" by role', () => {
    assert.equal(isSignedInClaims({ ...staff(), role: 'anon' }, NOW), false);
  });

  test('a service-role token is never a signed-in person', () => {
    const service = { iss: 'supabase', ref: 'abcdefghijklmnop', role: 'service_role', iat: NOW, exp: NOW + 315_576_000 };
    assert.equal(isSignedInClaims(service, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), role: 'service_role' }, NOW), false);
  });

  test('an anonymous sign-in (is_anonymous true) does not count', () => {
    assert.equal(isSignedInClaims({ ...staff(), is_anonymous: true }, NOW), false);
  });

  test('is_anonymous absent is fine, it is only true that is refused', () => {
    const { is_anonymous: _omit, ...claims } = staff();
    assert.equal(isSignedInClaims(claims, NOW), true);
    assert.equal(isSignedInClaims({ ...staff(), is_anonymous: 'true' }, NOW), true, 'only the boolean true marks an anonymous user');
  });

  test('an expired token does not count, and neither does one expiring this second', () => {
    assert.equal(isSignedInClaims({ ...staff(), exp: NOW - 1 }, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), exp: NOW }, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), exp: NOW + 1 }, NOW), true);
  });

  test('a missing or non-numeric exp does not count', () => {
    const { exp: _omit, ...noExp } = staff();
    assert.equal(isSignedInClaims(noExp, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), exp: String(NOW + 3600) }, NOW), false);
  });

  test('a missing or different aud does not count', () => {
    const { aud: _omit, ...noAud } = staff();
    assert.equal(isSignedInClaims(noAud, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), aud: 'other' }, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), aud: ['authenticated'] }, NOW), false);
  });

  test('a missing, empty or non-string sub does not count', () => {
    const { sub: _omit, ...noSub } = staff();
    assert.equal(isSignedInClaims(noSub, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), sub: '' }, NOW), false);
    assert.equal(isSignedInClaims({ ...staff(), sub: 42 }, NOW), false);
  });

  test('anything that is not an object does not count', () => {
    for (const bad of [null, undefined, 'authenticated', 7, true, []]) assert.equal(isSignedInClaims(bad, NOW), false);
  });
});

describe('userIdFromClaims', () => {
  test('gives the user id only for a signed-in person', () => {
    assert.equal(userIdFromClaims(staff(), NOW), staff().sub);
    assert.equal(userIdFromClaims({ ...staff(), role: 'anon' }, NOW), null);
    assert.equal(userIdFromClaims({ ...staff(), exp: NOW - 5 }, NOW), null);
    assert.equal(userIdFromClaims(null, NOW), null);
  });
});

describe('classifyClaimsResult', () => {
  test('verified staff claims are signed in', () => {
    assert.equal(classifyClaimsResult({ data: { claims: staff() }, error: null }, NOW), 'signed-in');
  });

  test('verified claims that are not a person are signed out (no second look)', () => {
    assert.equal(classifyClaimsResult({ data: { claims: { role: 'anon', exp: NOW + 100 } }, error: null }, NOW), 'signed-out');
    assert.equal(classifyClaimsResult({ data: { claims: { ...staff(), is_anonymous: true } }, error: null }, NOW), 'signed-out');
  });

  test('no session (no cookie, or a refresh that failed) is signed out', () => {
    assert.equal(classifyClaimsResult({ data: null, error: null }, NOW), 'signed-out');
  });

  test('a bad token is signed out: invalid signature, expired, or refused by the Auth server', () => {
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthInvalidJwtError', status: 401 } }, NOW), 'signed-out');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthApiError', status: 403 } }, NOW), 'signed-out');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthApiError', status: 401 } }, NOW), 'signed-out');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthSessionMissingError', status: 400 } }, NOW), 'signed-out');
  });

  test('an unreachable key set or Auth server asks for one getUser() instead of failing closed', () => {
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthRetryableFetchError', status: 0 } }, NOW), 'recheck');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthRetryableFetchError', status: 503 } }, NOW), 'recheck');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthUnknownError' } }, NOW), 'recheck');
    assert.equal(classifyClaimsResult({ data: null, error: { name: 'AuthApiError', status: 500 } }, NOW), 'recheck');
  });

  test('no answer at all asks for one getUser()', () => {
    assert.equal(classifyClaimsResult(undefined, NOW), 'recheck');
    assert.equal(classifyClaimsResult(null, NOW), 'recheck');
  });
});

describe('isAuthCookieName', () => {
  test('matches the session cookie and its chunks, nothing else', () => {
    assert.equal(isAuthCookieName('sb-kmqdezdtwlzwziajcpyg-auth-token'), true);
    assert.equal(isAuthCookieName('sb-kmqdezdtwlzwziajcpyg-auth-token.0'), true);
    assert.equal(isAuthCookieName('sb-kmqdezdtwlzwziajcpyg-auth-token.12'), true);
    assert.equal(isAuthCookieName('sb-kmqdezdtwlzwziajcpyg-auth-token-code-verifier'), false);
    assert.equal(isAuthCookieName('rm-demo'), false);
    assert.equal(isAuthCookieName('auth-token'), false);
  });
});
