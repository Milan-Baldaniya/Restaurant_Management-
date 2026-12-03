// POST /api/admin/staff/reset-password  { restaurantId, memberId }
// A new temporary password for someone already on the team (they forgot theirs); the old one stops working. A manager may do this for
// everyone except an owner, since the password signs the holder in as that person. Refused (`shared-account`) when the person also
// belongs to another restaurant: they reset their own password with "Forgot password" instead.
import { NextResponse, type NextRequest } from 'next/server';
import { caller, createServiceSupabase, fail, failFromAccount, resetMemberPassword, sameOrigin, UUID } from '../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { restaurantId?: string; memberId?: string } | null;
  const restaurantId = body?.restaurantId ?? '';
  const memberId = body?.memberId ?? '';
  if (!UUID.test(restaurantId) || !UUID.test(memberId)) return fail('invalid', 400);

  const who = await caller();
  if (!who) return fail('unauthorized', 401);

  const { data: team, error } = await who.me.rpc('staff_list', { p_restaurant: restaurantId });
  if (error) return fail('forbidden', 403);
  const member = (
    team as {
      id: string;
      userId?: string;
      email?: string | null;
      mobile?: string | null;
      loginId?: string;
      role: string;
      isActive: boolean;
    }[]
  ).find((m) => m.id === memberId);
  if (!member || (!member.email && !member.mobile)) return fail('not-found', 404);
  if (!member.isActive) return fail('forbidden', 403);

  if (member.role === 'owner') {
    const { data: isOwner } = await who.me.rpc('staff_can_invite', { p_restaurant: restaurantId, p_role: 'owner' });
    if (!isOwner) return fail('manager-cannot-change-owner', 403);
  }

  try {
    const credentials = await resetMemberPassword(
      createServiceSupabase(),
      {
        email: member.email ?? null,
        mobile: member.mobile ?? null,
        loginId: member.loginId ?? null,
        userId: member.userId ?? null,
      },
      restaurantId,
    );
    return NextResponse.json({ credentials });
  } catch (error) {
    return failFromAccount(error);
  }
}
