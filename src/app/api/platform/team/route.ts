// POST /api/platform/team  { email, name, role: 'owner' | 'support' }
// Adds one of the company's own people: makes their account with an ID (the email) and a temporary password, then lists them as company
// staff. Only a company OWNER may. An address that already has an account is refused (`account-exists`, also when it is one a restaurant
// added whose person has not yet signed in): this screen never hands out access to an account that is somebody else's.
import { NextResponse, type NextRequest } from 'next/server';
import { companyOwnerCaller, createServiceSupabase, discardAccount, EMAIL, fail, failFromAccount, MAX, provisionMember, sameOrigin } from '../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { email?: unknown; name?: unknown; role?: unknown } | null;
  const email = (typeof body?.email === 'string' ? body.email : '').trim().toLowerCase();
  const name = (typeof body?.name === 'string' ? body.name : '').trim();
  const role = body?.role;

  if (role !== 'owner' && role !== 'support') return fail('invalid', 400);
  if (!name || name.length > MAX.name) return fail('name-required', 400);
  if (!EMAIL.test(email) || email.length > MAX.email) return fail('email-invalid', 400);

  const who = await companyOwnerCaller();
  if (who instanceof Response) return who;

  try {
    const admin = createServiceSupabase();
    const { userId, credentials, created } = await provisionMember(admin, email, null);
    if (!credentials) return fail('account-exists', 409);
    const added = await admin.rpc('operator_add_platform_staff', { p_user: userId, p_role: role, p_name: name });
    if (added.error) {
      if (created) await discardAccount(admin, userId);
      return fail('unknown', 500);
    }
    return NextResponse.json({ credentials }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'account-pending') return fail('account-exists', 409);
    return failFromAccount(error);
  }
}
