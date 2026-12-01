// POST /api/admin/staff/invite  { restaurantId, name, email, role }
// Adds a person to a restaurant's team and returns the members and, for a new account, an ID (the email) and a temporary password to hand over
// (we cannot email yet). Order matters: the caller's own rights are checked first, as themselves. Someone who already has an account is added
// with `credentials: null`: they sign in with their own password.
import { NextResponse, type NextRequest } from 'next/server';
import { addMember, caller, createServiceSupabase, EMAIL, fail, failFromAccount, ROLES, sameOrigin, UUID } from '../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { restaurantId?: string; name?: string; email?: string; role?: string } | null;
  const restaurantId = body?.restaurantId ?? '';
  const email = (body?.email ?? '').trim().toLowerCase();
  const name = (body?.name ?? '').trim();
  const role = body?.role ?? '';

  if (!UUID.test(restaurantId) || !(ROLES as readonly string[]).includes(role)) return fail('invalid', 400);
  if (!name || name.length > 80) return fail('name-required', 400);
  if (!EMAIL.test(email) || email.length > 200) return fail('email-invalid', 400);

  const who = await caller();
  if (!who) return fail('unauthorized', 401);

  const { data: allowed } = await who.me.rpc('staff_can_invite', { p_restaurant: restaurantId, p_role: role });
  if (!allowed) return fail(role === 'owner' ? 'manager-cannot-change-owner' : 'forbidden', 403);

  const { data: team, error: teamError } = await who.me.rpc('staff_list', { p_restaurant: restaurantId });
  if (teamError) return fail('forbidden', 403);
  if ((team as { email: string }[]).some((member) => member.email?.toLowerCase() === email)) return fail('email-duplicate', 409);

  try {
    const { credentials } = await addMember(createServiceSupabase(), { email, name, role, restaurantId, invitedBy: who.userId });
    const { data: members } = await who.me.rpc('staff_list', { p_restaurant: restaurantId });
    // `credentials` is null for a person who already has an account: they are on the team now and sign in with their own password.
    return NextResponse.json({ members, credentials, existingAccount: credentials === null });
  } catch (error) {
    return failFromAccount(error);
  }
}
