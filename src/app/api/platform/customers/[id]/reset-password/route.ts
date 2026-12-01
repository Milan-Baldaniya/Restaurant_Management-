// POST /api/platform/customers/<id>/reset-password  { email }
// A new temporary password for any ACTIVE member of this customer's team (the old one stops working). Company staff only. Refused with
// `shared-account` when the person also belongs to another restaurant or is one of the company's own people: they reset their own password.
import { NextResponse, type NextRequest } from 'next/server';
import { companyCaller, createServiceSupabase, EMAIL, fail, failFromAccount, failFromDatabase, isCompanyAddress, MAX, resetMemberPassword, sameOrigin, UUID } from '../../../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = (typeof body?.email === 'string' ? body.email : '').trim().toLowerCase();

  if (!UUID.test(id)) return fail('not-found', 404);
  if (!EMAIL.test(email) || email.length > MAX.email) return fail('email-invalid', 400);

  const who = await companyCaller();
  if (who instanceof Response) return who;

  // The customer must exist and the address must be on its team; asking as the caller also proves they may see it.
  const known = await who.me.rpc('platform_customer', { p_restaurant: id });
  if (known.error) return failFromDatabase(known.error.message);
  const member = ((known.data as { team?: { email?: string; isActive?: boolean }[] } | null)?.team ?? []).find((m) => m.email?.toLowerCase() === email);
  if (!member) return fail('not-found', 404);
  if (!member.isActive) return fail('forbidden', 403);

  const isCompany = await isCompanyAddress(who.me, email);
  if (isCompany === null) return fail('forbidden', 403);
  if (isCompany) return fail('email-company-staff', 409);

  try {
    return NextResponse.json({ credentials: await resetMemberPassword(createServiceSupabase(), email, id) });
  } catch (error) {
    return failFromAccount(error);
  }
}
