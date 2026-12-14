// Shared by the staff routes. The service-role key is used only AFTER the caller has been checked as themselves (their own cookie,
// under row-level security), and only for what a browser cannot do: creating an account and setting its temporary password.
// Nothing here logs or stores a password; it is returned in the one response that hands it to the person who asked.
import 'server-only';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  classifyLoginIdentifier,
  EMAIL_PATTERN,
  parseMobile10,
  parseOptionalEmail,
  resolveLoginId,
  syntheticAuthEmail,
} from '@/lib/credentials';
import { classifyClaimsResult, userIdFromClaims } from '@/lib/auth/claims';
import { createServerSupabase, createServiceSupabase } from '@/lib/supabase/server';
import { generatePassword } from '@/lib/temporaryPassword';

export const ROLES = ['owner', 'manager', 'kitchen', 'waiter'] as const;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL = EMAIL_PATTERN;

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * These routes act with the signed-in person's cookie, so a page on another site must not be able to make a browser call them.
 * The cookie is SameSite=Lax (which already withholds it from cross-site POSTs); this is the second, explicit check: a request
 * that names an Origin must name this site. Requests with no Origin header (server tools) are allowed, since they carry no cookie.
 */
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * The signed-in person making this request, and a client that acts as them, FRESHLY CONFIRMED: the Auth server is asked (`getUser()`), so a
 * session that was revoked or a user who was deleted is refused at once. Use this for every route that goes on to use the service-role key
 * (invite, reset-password, the company routes): nothing in the database can notice a revoked session, because it checks the token's signature
 * and expiry only.
 */
export async function callerFresh(): Promise<{ me: SupabaseClient; userId: string } | null> {
  const me = await createServerSupabase();
  const { data } = await me.auth.getUser();
  return data.user ? { me, userId: data.user.id } : null;
}

/** The previous name of `callerFresh`, kept so a route that has not chosen explicitly gets the safe (Auth-server) check. */
export const caller = callerFresh;

/**
 * The signed-in person making this request from the token alone: its signature is checked LOCALLY against the project's public keys (no
 * Auth-server round trip), see `getClaims()` and src/lib/auth/claims.ts. Use it ONLY where everything the route then does is authorised by the
 * database under the person's own token (an RPC that checks membership, row-level security): a session revoked in the last hour (at most
 * `jwt_exp`) still passes here, exactly as it would pass to the database. If the keys cannot be reached it asks the Auth server once.
 */
export async function callerClaims(): Promise<{ me: SupabaseClient; userId: string } | null> {
  const me = await createServerSupabase();
  try {
    const result = await me.auth.getClaims();
    const verdict = classifyClaimsResult(result);
    if (verdict === 'signed-in') return { me, userId: userIdFromClaims(result.data?.claims) as string };
    if (verdict === 'signed-out') return null;
  } catch {
    /* fall through to the Auth server */
  }
  const { data } = await me.auth.getUser();
  return data.user ? { me, userId: data.user.id } : null;
}

/**
 * For a route that wants to overlap the Auth-server confirmation with its first database READS. The local check (`callerClaims`) already
 * refused anyone with no valid token, so an anonymous request costs no network; `fresh` then resolves to whether the Auth server still knows
 * this very session's user (never rejects). The route must `await` it before it ACTS on anything (a write, the service-role key) and answer
 * 401 when it is false; reads that ran meanwhile are discarded, so nothing leaks to a revoked session.
 */
export async function openCaller(): Promise<{ me: SupabaseClient; userId: string; fresh: Promise<boolean> } | null> {
  const first = await callerClaims();
  if (!first) return null;
  const fresh = first.me.auth.getUser().then(
    ({ data }) => data.user?.id === first.userId,
    () => false,
  );
  return { ...first, fresh };
}

/** The address of this site: the configured one, else the one this request came to (used for the guest link of a new customer). */
export function siteOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  if (configured) return configured;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  return host ? `${proto}://${host}` : request.nextUrl.origin;
}

export interface Credentials {
  loginId: string;
  email: string;
  mobile: string | null;
  hasEmail?: boolean;
  password: string;
}

export { generatePassword };

export interface AccountLookupMatch {
  userId: string;
  email: string;
  mobile: string | null;
  hasRealEmail: boolean;
  /** The person has confirmed the address or signed in at least once. */
  confirmed: boolean;
  /** The person has really signed in AND chosen their own password, so the one they were first given is no longer valid. */
  claimed: boolean;
  /** How many restaurants they belong to apart from the one asking. */
  otherMemberships: number;
  isCompanyUser: boolean;
}

export interface AccountLookupResult {
  emailMatch: AccountLookupMatch | null;
  mobileMatch: AccountLookupMatch | null;
}

export async function accountLookup(
  admin: SupabaseClient,
  email: string | null,
  mobile: string | null,
  exceptRestaurant: string | null,
): Promise<AccountLookupResult> {
  const { data, error } = await admin.rpc('operator_account_lookup', {
    p_email: email,
    p_mobile: mobile,
    p_except: exceptRestaurant,
  });
  if (error || !data) throw new Error(error?.message ?? 'account-status-failed');
  return {
    emailMatch: (data as AccountLookupResult).emailMatch ?? null,
    mobileMatch: (data as AccountLookupResult).mobileMatch ?? null,
  };
}

/** True for one of the company's own people. Fails closed: when it cannot be told, the answer is "yes, treat them as protected". */
export async function isCompanyUser(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('platform_staff').select('user_id').eq('user_id', userId).maybeSingle();
  return error ? true : data !== null;
}

/**
 * Enforces strict 1:1 mobile-to-auth-user resolution so an email and a 10-digit mobile never point to different accounts
 * or silently rewrite a mobile-only user's auth email.
 */
export function assertNoAccountConflict(
  lookup: AccountLookupResult,
  email: string | null,
  mobile10: string | null,
): void {
  const { emailMatch, mobileMatch } = lookup;
  if (emailMatch && mobileMatch && emailMatch.userId !== mobileMatch.userId) {
    throw new Error('account-conflict');
  }
  if (mobileMatch && email) {
    if ((mobileMatch.hasRealEmail && mobileMatch.email !== email) || !mobileMatch.hasRealEmail) {
      throw new Error('account-conflict');
    }
  }
  if (emailMatch && mobile10 && emailMatch.mobile && emailMatch.mobile !== mobile10) {
    throw new Error('account-conflict');
  }
}

/** Sets a new temporary password and marks the account so the sign-in screen asks the person to choose their own. */
async function setTemporaryPassword(
  admin: SupabaseClient,
  userId: string,
  options?: { mobile?: string | null; hasRealEmail?: boolean },
): Promise<string> {
  const password = generatePassword();
  const userMetadata: Record<string, unknown> = { must_change_password: true };
  if (options?.mobile) userMetadata.mobile = options.mobile;
  if (typeof options?.hasRealEmail === 'boolean') userMetadata.has_real_email = options.hasRealEmail;
  const { error } = await admin.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    user_metadata: userMetadata,
  });
  if (error) {
    console.error('[staff] updateUserById failed:', error.message);
    throw new Error('password-failed');
  }
  return password;
}

export interface Provisioned {
  userId: string;
  /** `null` when the person already had a working account: they are not given a password, they sign in with their own. */
  credentials: Credentials | null;
  /** The account did not exist before this call, so it can be taken back if the next step fails. */
  created: boolean;
}

/**
 * Makes the account for someone being added to a team, and gives them a temporary password when that is safe.
 *
 * Preserves `provisionMember(admin, email, exceptRestaurant, options?)` compatibility for `/api/platform/team` while
 * supporting mobile-first and mobile+optional-email provisioning with strict 1:1 mobile-to-auth-user conflict rules.
 *
 * A mobile number or email is only CLAIMED by whoever types it in, never verified, so the password a restaurant was handed for a person
 * who has not yet signed in and chosen their own is not a secret that restaurant alone holds. For an account that already exists:
 *   - one of the company's own people, or a person who has signed in and chosen their own password (`claimed`): added with no password;
 *   - not claimed, and a member of another restaurant: refused (`account-pending`), or that other restaurant's owner, who knows the
 *     temporary password, could sign in to this one;
 *   - not claimed, and a member of no other restaurant: a new random temporary password is set and handed over.
 * The password is always random (`generatePassword`); it is never built from a name or a phone number.
 */
export async function provisionMember(
  admin: SupabaseClient,
  email: string | null,
  exceptRestaurant: string | null = null,
  options?: { mobile?: string | null },
): Promise<Provisioned> {
  const parsedEmail = parseOptionalEmail(email);
  if (!parsedEmail.ok) throw new Error('email-invalid');
  const normalizedEmail = parsedEmail.email;
  const normalizedMobile = options?.mobile ? parseMobile10(options.mobile) : null;
  if (options?.mobile && !normalizedMobile) throw new Error('mobile-invalid');
  if (!normalizedEmail && !normalizedMobile) throw new Error('contact-required');

  const lookup = await accountLookup(admin, normalizedEmail, normalizedMobile, exceptRestaurant);
  assertNoAccountConflict(lookup, normalizedEmail, normalizedMobile);

  const existing = lookup.emailMatch ?? lookup.mobileMatch;
  if (existing) {
    if (existing.isCompanyUser || (await isCompanyUser(admin, existing.userId)) || existing.claimed) {
      return { userId: existing.userId, credentials: null, created: false };
    }
    if (existing.otherMemberships > 0) throw new Error('account-pending');
    const mobile = normalizedMobile ?? existing.mobile ?? null;
    const password = await setTemporaryPassword(admin, existing.userId, {
      mobile,
      hasRealEmail: existing.hasRealEmail,
    });
    const loginId = existing.hasRealEmail ? existing.email : (mobile ?? existing.email);
    return {
      userId: existing.userId,
      credentials: { loginId, email: loginId, mobile, hasEmail: existing.hasRealEmail, password },
      created: false,
    };
  }

  const password = generatePassword();
  const hasRealEmail = Boolean(normalizedEmail);
  const authEmail = normalizedEmail ?? syntheticAuthEmail(normalizedMobile!);
  const userMetadata: Record<string, unknown> = { must_change_password: true, has_real_email: hasRealEmail };
  if (normalizedMobile) userMetadata.mobile = normalizedMobile;

  const made = await admin.auth.admin.createUser({
    email: authEmail,
    password,
    email_confirm: true,
    user_metadata: userMetadata,
  });
  if (made.error || !made.data.user) {
    console.error('[staff] createUser failed:', made.error?.message ?? 'no user returned');
    // Someone made the account a moment ago: never overwrite it. It is theirs to hand over, so this request gets no password; and unless
    // the person has already chosen their own, it is not safe to add them here either (the other request holds the temporary one).
    const again = await accountLookup(admin, normalizedEmail, normalizedMobile, exceptRestaurant);
    assertNoAccountConflict(again, normalizedEmail, normalizedMobile);
    const raceUser = again.emailMatch ?? again.mobileMatch;
    if (raceUser) {
      if (raceUser.claimed || raceUser.isCompanyUser || (await isCompanyUser(admin, raceUser.userId))) {
        return { userId: raceUser.userId, credentials: null, created: false };
      }
      throw new Error('account-pending');
    }
    throw new Error('create-failed');
  }

  const loginId = normalizedEmail ?? normalizedMobile!;
  return {
    userId: made.data.user.id,
    credentials: { loginId, email: loginId, mobile: normalizedMobile, hasEmail: hasRealEmail, password },
    created: true,
  };
}

/** Takes back an account made a moment ago for a step that then failed, so the address is not left with a password nobody was given. */
export async function discardAccount(admin: SupabaseClient, userId: string): Promise<void> {
  await admin.auth.admin.deleteUser(userId).catch(() => undefined);
}

/**
 * Adds a person to a restaurant's team, creating their account with a temporary password when that is safe (see `provisionMember`).
 * If the team record cannot be written, an account made a moment ago is removed again.
 */
export async function addMember(
  admin: SupabaseClient,
  input: {
    email?: string | null;
    mobile?: string | null;
    name: string;
    role: string;
    restaurantId: string;
    invitedBy: string;
  },
): Promise<{ credentials: Credentials | null }> {
  const { userId, credentials, created } = await provisionMember(admin, input.email ?? null, input.restaurantId, {
    mobile: input.mobile ?? null,
  });
  const added = await admin.rpc('staff_add_member', {
    p_restaurant: input.restaurantId,
    p_user: userId,
    p_email: input.email ?? null,
    p_name: input.name,
    p_role: input.role,
    p_invited_by: input.invitedBy,
    p_mobile: input.mobile ?? null,
  });
  if (added.error) {
    console.error('[staff] staff_add_member failed:', added.error.message);
    if (created) await discardAccount(admin, userId);
    throw new Error('add-failed');
  }
  return { credentials };
}

export type ResetTarget =
  | string
  | { email?: string | null; mobile?: string | null; loginId?: string | null; userId?: string | null };

function normalizeResetTarget(target: ResetTarget): { email: string | null; mobile: string | null; userId: string | null } {
  if (typeof target === 'string') {
    const classified = classifyLoginIdentifier(target);
    if (classified.kind === 'email') return { email: classified.value, mobile: null, userId: null };
    if (classified.kind === 'mobile') return { email: null, mobile: classified.value, userId: null };
    return { email: null, mobile: null, userId: null };
  }
  const emailParsed = parseOptionalEmail(target.email);
  let email = emailParsed.ok ? emailParsed.email : null;
  let mobile = target.mobile ? parseMobile10(target.mobile) : null;
  if (!email && !mobile && target.loginId) {
    const classified = classifyLoginIdentifier(target.loginId);
    if (classified.kind === 'email') email = classified.value;
    else if (classified.kind === 'mobile') mobile = classified.value;
  }
  return { email, mobile, userId: target.userId ?? null };
}

/**
 * A new temporary password for someone already on a restaurant's team (they forgot theirs). Refused when the person also belongs to another
 * restaurant, or is one of the company's own people: the password would sign the holder in to those as well. They reset their own instead.
 */
export async function resetMemberPassword(
  admin: SupabaseClient,
  target: ResetTarget,
  restaurantId: string,
  options?: { allowShared?: boolean },
): Promise<Credentials> {
  const { email, mobile } = normalizeResetTarget(target);
  if (!email && !mobile) throw new Error('not-found');

  const lookup = await accountLookup(admin, email, mobile, restaurantId);
  assertNoAccountConflict(lookup, email, mobile);
  const match = lookup.emailMatch ?? lookup.mobileMatch;
  if (!match) throw new Error('not-found');

  const member = await admin
    .from('restaurant_users')
    .select('user_id, email, mobile')
    .eq('restaurant_id', restaurantId)
    .eq('user_id', match.userId)
    .maybeSingle();
  if (member.error || !member.data) throw new Error('not-found');

  // A person who works at several restaurants can be reset only by the COMPANY (`allowShared`), who is trusted with all of them: a restaurant
  // resetting a shared account would sign its owner in to the other restaurants too. The company's own people are never reset from here.
  if ((!options?.allowShared && match.otherMemberships > 0) || match.isCompanyUser || (await isCompanyUser(admin, match.userId))) {
    throw new Error('shared-account');
  }

  const resolvedMobile = member.data.mobile ?? mobile ?? match.mobile ?? null;
  const resolvedEmail = member.data.email ?? (match.hasRealEmail ? match.email : null);
  const password = await setTemporaryPassword(admin, match.userId, {
    mobile: resolvedMobile,
    hasRealEmail: Boolean(resolvedEmail),
  });
  const loginId = resolveLoginId(resolvedEmail, resolvedMobile ?? match.email);
  return {
    loginId,
    email: loginId,
    mobile: resolvedMobile,
    hasEmail: Boolean(resolvedEmail),
    password,
  };
}

/** A new temporary password for one of the company's own people, who must belong to no restaurant (or the password would open that too). */
export async function resetCompanyPassword(admin: SupabaseClient, email: string, userId: string): Promise<Credentials> {
  const normalizedEmail = email.trim().toLowerCase();
  const lookup = await accountLookup(admin, normalizedEmail, null, null);
  const match = lookup.emailMatch;
  if (!match || match.userId !== userId) throw new Error('not-found');
  if (match.otherMemberships > 0) throw new Error('shared-account');
  const password = await setTemporaryPassword(admin, userId, {
    mobile: match.mobile,
    hasRealEmail: true,
  });
  return { loginId: normalizedEmail, email: normalizedEmail, mobile: match.mobile, hasEmail: true, password };
}

/** The answer for a helper that threw: its short code when it is one the screens explain, else "unknown". Never a message from the auth server. */
export function failFromAccount(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  if (code === 'shared-account') return fail('shared-account', 409);
  if (code === 'account-conflict') return fail('account-conflict', 409);
  if (code === 'account-pending') return fail('account-pending', 409);
  if (code === 'not-found') return fail('not-found', 404);
  if (code === 'email-invalid' || code === 'mobile-invalid' || code === 'contact-required' || code === 'name-invalid') {
    return fail(code, 400);
  }
  if (code === 'create-failed' || code === 'password-failed' || code === 'add-failed') {
    return fail(code, 500);
  }
  return fail('unknown', 500);
}

export { createServiceSupabase };
