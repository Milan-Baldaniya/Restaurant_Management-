// Shared by the staff routes. The service-role key is used only AFTER the caller has been checked as themselves (their own cookie,
// under row-level security), and only for what a browser cannot do: creating an account and setting its temporary password.
// Nothing here logs or stores a password; it is returned in the one response that hands it to the person who asked.
import 'server-only';
import { randomInt } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerSupabase, createServiceSupabase } from '@/lib/supabase/server';

export const ROLES = ['owner', 'manager', 'kitchen', 'waiter'] as const;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/** The signed-in person making this request, and a client that acts as them. */
export async function caller(): Promise<{ me: SupabaseClient; userId: string } | null> {
  const me = await createServerSupabase();
  const { data } = await me.auth.getUser();
  return data.user ? { me, userId: data.user.id } : null;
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
  email: string;
  password: string;
}

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const ANY = UPPER + LOWER + DIGITS;
const PASSWORD_LENGTH = 12;

/**
 * A temporary password: 12 characters from an alphabet with nothing easily mistaken (no 0 O 1 l I), at least one capital, one small letter
 * and one digit, drawn with the operating system's random numbers. It is given to the person who asked and is never logged or kept.
 */
export function generatePassword(): string {
  const pick = (set: string) => set[randomInt(set.length)];
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)];
  while (chars.length < PASSWORD_LENGTH) chars.push(pick(ANY));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

interface AccountStatus {
  userId: string | null;
  /** The person has confirmed the address or signed in at least once. */
  confirmed: boolean;
  /** How many restaurants they belong to apart from the one asking. */
  otherMemberships: number;
}

async function accountStatus(admin: SupabaseClient, email: string, exceptRestaurant: string | null): Promise<AccountStatus> {
  const { data, error } = await admin.rpc('operator_account_status', { p_email: email, p_except: exceptRestaurant });
  if (error || !data) throw new Error(error?.message ?? 'account-status-failed');
  return data as AccountStatus;
}

/** True for one of the company's own people. Fails closed: when it cannot be told, the answer is "yes, treat them as protected". */
async function isCompanyUser(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('platform_staff').select('user_id').eq('user_id', userId).maybeSingle();
  return error ? true : data !== null;
}

/** Sets a new temporary password and marks the account so the sign-in screen asks the person to choose their own. */
async function setTemporaryPassword(admin: SupabaseClient, userId: string): Promise<string> {
  const password = generatePassword();
  const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true, user_metadata: { must_change_password: true } });
  if (error) throw new Error('password-failed');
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
 * A password signs whoever holds it in as that account, so one is made ONLY for an address that is new, or was invited but never used and belongs
 * to no other restaurant (and is not one of the company's own people). Someone who already has a working account (above all a person who works at
 * several restaurants) gets `credentials: null`: they are added to the team and sign in with their own password. Without this rule any restaurant
 * could add a stranger's address and take over their account. `exceptRestaurant` is the restaurant doing the adding, so its own earlier
 * invitation does not count against the person.
 */
export async function provisionMember(admin: SupabaseClient, email: string, exceptRestaurant: string | null = null): Promise<Provisioned> {
  const status = await accountStatus(admin, email, exceptRestaurant);
  if (status.userId) {
    if (status.confirmed || status.otherMemberships > 0 || (await isCompanyUser(admin, status.userId))) return { userId: status.userId, credentials: null, created: false };
    return { userId: status.userId, credentials: { email, password: await setTemporaryPassword(admin, status.userId) }, created: false };
  }

  const password = generatePassword();
  const made = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { must_change_password: true } });
  if (made.error || !made.data.user) {
    // Someone made the account a moment ago: treat it as an existing one (no password), never overwrite it.
    const again = await accountStatus(admin, email, exceptRestaurant);
    if (again.userId) return { userId: again.userId, credentials: null, created: false };
    throw new Error('create-failed');
  }
  return { userId: made.data.user.id, credentials: { email, password }, created: true };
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
  input: { email: string; name: string; role: string; restaurantId: string; invitedBy: string },
): Promise<{ credentials: Credentials | null }> {
  const { userId, credentials, created } = await provisionMember(admin, input.email, input.restaurantId);
  const added = await admin.rpc('staff_add_member', {
    p_restaurant: input.restaurantId,
    p_user: userId,
    p_email: input.email,
    p_name: input.name,
    p_role: input.role,
    p_invited_by: input.invitedBy,
  });
  if (added.error) {
    if (created) await discardAccount(admin, userId);
    throw new Error('add-failed');
  }
  return { credentials };
}

/**
 * A new temporary password for someone already on a restaurant's team (they forgot theirs). Refused when the person also belongs to another
 * restaurant, or is one of the company's own people: the password would sign the holder in to those as well. They reset their own instead.
 */
export async function resetMemberPassword(admin: SupabaseClient, email: string, restaurantId: string): Promise<Credentials> {
  const status = await accountStatus(admin, email, restaurantId);
  if (!status.userId) throw new Error('not-found');
  const member = await admin.from('restaurant_users').select('user_id').eq('restaurant_id', restaurantId).eq('user_id', status.userId).maybeSingle();
  if (member.error || !member.data) throw new Error('not-found');
  if (status.otherMemberships > 0 || (await isCompanyUser(admin, status.userId))) throw new Error('shared-account');
  return { email, password: await setTemporaryPassword(admin, status.userId) };
}

/** A new temporary password for one of the company's own people, who must belong to no restaurant (or the password would open that too). */
export async function resetCompanyPassword(admin: SupabaseClient, email: string, userId: string): Promise<Credentials> {
  const status = await accountStatus(admin, email, null);
  if (status.userId !== userId) throw new Error('not-found');
  if (status.otherMemberships > 0) throw new Error('shared-account');
  return { email, password: await setTemporaryPassword(admin, userId) };
}

/** The answer for a helper that threw: its short code when it is one the screens explain, else "unknown". Never a message from the auth server. */
export function failFromAccount(error: unknown) {
  const code = error instanceof Error ? error.message : '';
  if (code === 'shared-account') return fail('shared-account', 409);
  if (code === 'not-found') return fail('not-found', 404);
  return fail('unknown', 500);
}

export { createServiceSupabase };
