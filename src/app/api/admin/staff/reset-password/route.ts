// POST /api/admin/staff/reset-password  { restaurantId, memberId }
// A new temporary password for someone already on the team (they forgot theirs); the old one stops working. A manager may do this for
// everyone except an owner, since the password signs the holder in as that person. Refused (`shared-account`) when the person also
// belongs to another restaurant: they reset their own password with "Forgot password" instead.
import { NextResponse, type NextRequest } from 'next/server';
import { createServiceSupabase, fail, failFromAccount, openCaller, resetMemberPassword, sameOrigin, UUID } from '../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { restaurantId?: string; memberId?: string } | null;
  const restaurantId = body?.restaurantId ?? '';
  const memberId = body?.memberId ?? '';
  if (!UUID.test(restaurantId) || !UUID.test(memberId)) return fail('invalid', 400);

  const who = await openCaller();
  if (!who) return fail('unauthorized', 401);

  // The Auth server's confirmation of the session and the team read (under the person's own token) run together; the confirmation is
  // checked first and, if it fails, the team is thrown away. Nothing is written before both have passed.
  const [alive, { data: team, error }] = await Promise.all([who.fresh, who.me.rpc('staff_list', { p_restaurant: restaurantId })]);
  if (!alive) return fail('unauthorized', 401);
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
