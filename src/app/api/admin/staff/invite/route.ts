// POST /api/admin/staff/invite  { restaurantId, name, mobile, email?, role }
// Adds a person to a restaurant's team and returns the members and, for a new account, a login ID (email ID when provided,
// otherwise 10-digit mobile) and a random temporary password (12 characters; the person must choose their own at first sign-in).
// A person who already has an account is added with no password; one another restaurant added who has not yet signed in and chosen
// their own password is refused (`account-pending`), because that restaurant knows the temporary password.
// Order matters: caller & rights are checked before field validation so unauthorized requests never leak validation details.
import { NextResponse, type NextRequest } from 'next/server';
import { parseMobile10, parseOptionalEmail } from '@/lib/credentials';
import { addMember, createServiceSupabase, fail, failFromAccount, openCaller, ROLES, sameOrigin, UUID } from '../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as {
    restaurantId?: unknown;
    name?: unknown;
    mobile?: unknown;
    email?: unknown;
    role?: unknown;
  } | null;

  const restaurantId = typeof body?.restaurantId === 'string' ? body.restaurantId : '';
  const role = typeof body?.role === 'string' ? body.role : '';
  if (!UUID.test(restaurantId) || !(ROLES as readonly string[]).includes(role)) return fail('invalid', 400);

  const who = await openCaller();
  if (!who) return fail('unauthorized', 401);

  // Three independent answers asked together: the Auth server's confirmation of the session, the right to invite, and the current team (read
  // under the person's own token, so row-level security decides what it holds). The confirmation is checked FIRST, then the right, in the
  // same order as before; if either fails, what the other two returned is thrown away. Nothing is written until all of that has passed.
  const [alive, allowedResult, teamResult] = await Promise.all([
    who.fresh,
    who.me.rpc('staff_can_invite', { p_restaurant: restaurantId, p_role: role }),
    who.me.rpc('staff_list', { p_restaurant: restaurantId }),
  ]);
  if (!alive) return fail('unauthorized', 401);
  if (!allowedResult.data) return fail(role === 'owner' ? 'manager-cannot-change-owner' : 'forbidden', 403);

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 80) return fail('name-required', 400);

  const mobileRaw = typeof body?.mobile === 'string' ? body.mobile.trim() : '';
  if (!mobileRaw) return fail('mobile-required', 400);
  const mobile10 = parseMobile10(mobileRaw);
  if (!mobile10) return fail('mobile-invalid', 400);

  const emailParsed = parseOptionalEmail(body?.email);
  if (!emailParsed.ok) return fail(emailParsed.error, 400);
  const email = emailParsed.email;

  if (teamResult.error) return fail('forbidden', 403);
  const existing = (teamResult.data ?? []) as { email?: string | null; mobile?: string | null }[];
  if (existing.some((member) => member.mobile === mobile10)) return fail('mobile-duplicate', 409);
  if (email && existing.some((member) => member.email?.toLowerCase() === email)) return fail('email-duplicate', 409);

  try {
    const { credentials } = await addMember(createServiceSupabase(), {
      email,
      mobile: mobile10,
      name,
      role,
      restaurantId,
      invitedBy: who.userId,
    });
    const { data: members } = await who.me.rpc('staff_list', { p_restaurant: restaurantId });
    // `credentials` is null for a person who already has an account: they are on the team now and sign in with their own password.
    return NextResponse.json({ members, credentials, existingAccount: credentials === null });
  } catch (error) {
    return failFromAccount(error);
  }
}
