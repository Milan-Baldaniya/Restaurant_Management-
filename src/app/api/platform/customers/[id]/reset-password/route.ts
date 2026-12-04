// POST /api/platform/customers/<id>/reset-password  { email?, mobile?, loginId? }
// A new temporary password for any ACTIVE member of this customer's team (the old one stops working). Company staff only. Refused with
// `shared-account` only for one of the company's own people (they use the Team page). A person who works at several restaurants CAN be reset
// here: the company is the one party trusted with all of them, and it is the only way back for someone with no email.
import { NextResponse, type NextRequest } from 'next/server';
import { classifyLoginIdentifier, parseMobile10, parseOptionalEmail } from '@/lib/credentials';
import { companyCaller, createServiceSupabase, fail, failFromAccount, failFromDatabase, isCompanyAddress, resetMemberPassword, sameOrigin, UUID } from '../../../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { email?: unknown; mobile?: unknown; loginId?: unknown } | null;

  const who = await companyCaller();
  if (who instanceof Response) return who;

  if (!UUID.test(id)) return fail('not-found', 404);

  const emailParsed = parseOptionalEmail(body?.email);
  if (!emailParsed.ok) return fail(emailParsed.error, 400);
  let targetEmail = emailParsed.email;

  const rawMobile = typeof body?.mobile === 'string' ? body.mobile.trim() : '';
  let targetMobile: string | null = null;
  if (rawMobile) {
    targetMobile = parseMobile10(rawMobile);
    if (!targetMobile) return fail('mobile-invalid', 400);
  }

  const rawLoginId = typeof body?.loginId === 'string' ? body.loginId.trim() : '';
  if (!targetEmail && !targetMobile && rawLoginId) {
    const classified = classifyLoginIdentifier(rawLoginId);
    if (classified.kind === 'email') targetEmail = classified.value;
    else if (classified.kind === 'mobile') targetMobile = classified.value;
    else return fail('invalid', 400);
  }

  if (!targetEmail && !targetMobile) return fail('invalid', 400);

  // The customer must exist and the member must be on its team; asking as the caller also proves they may see it.
  const known = await who.me.rpc('platform_customer', { p_restaurant: id });
  if (known.error) return failFromDatabase(known.error.message);
  const team = (
    known.data as {
      team?: { userId?: string; email?: string | null; mobile?: string | null; loginId?: string; isActive?: boolean }[];
    } | null
  )?.team ?? [];
  const member = team.find(
    (m) =>
      (targetEmail && m.email?.toLowerCase() === targetEmail) ||
      (targetMobile && m.mobile === targetMobile) ||
      (rawLoginId && m.loginId?.toLowerCase() === rawLoginId.toLowerCase()),
  );
  if (!member) return fail('not-found', 404);
  if (!member.isActive) return fail('forbidden', 403);

  if (member.email) {
    const isCompany = await isCompanyAddress(who.me, member.email.toLowerCase());
    if (isCompany === null) return fail('forbidden', 403);
    if (isCompany) return fail('email-company-staff', 409);
  }

  try {
    const credentials = await resetMemberPassword(
      createServiceSupabase(),
      {
        email: member.email ?? targetEmail,
        mobile: member.mobile ?? targetMobile,
        loginId: member.loginId ?? (rawLoginId || null),
        userId: member.userId ?? null,
      },
      id,
      { allowShared: true },
    );
    return NextResponse.json({ credentials });
  } catch (error) {
    return failFromAccount(error);
  }
}
