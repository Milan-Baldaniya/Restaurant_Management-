// POST /api/platform/team/reset-password  { userId }
// A new temporary password for one of the company's own people (the old one stops working). Only a company OWNER may, and never for
// themselves (they change their own password in their settings). Refused with `shared-account` when the person also belongs to a restaurant.
import { NextResponse, type NextRequest } from 'next/server';
import { companyOwnerCaller, createServiceSupabase, fail, failFromAccount, resetCompanyPassword, sameOrigin, UUID } from '../../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { userId?: unknown } | null;
  const userId = typeof body?.userId === 'string' ? body.userId : '';
  if (!UUID.test(userId)) return fail('invalid', 400);

  const who = await companyOwnerCaller();
  if (who instanceof Response) return who;
  if (who.userId === userId) return fail('forbidden', 403);

  // The person must be on the company team; asking as the caller also proves it.
  const { data, error } = await who.me.rpc('platform_team_list');
  if (error) return fail('forbidden', 403);
  const person = (data as { userId: string; email: string }[]).find((p) => p.userId === userId);
  if (!person?.email) return fail('not-found', 404);

  try {
    return NextResponse.json({ credentials: await resetCompanyPassword(createServiceSupabase(), person.email.toLowerCase(), userId) });
  } catch (error) {
    return failFromAccount(error);
  }
}
