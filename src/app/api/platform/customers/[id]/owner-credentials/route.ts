// POST /api/platform/customers/<id>/owner-credentials  { mobile, email?, name? }
// Gives a customer an owner login (loginId = email or 10-digit mobile, and password). A new person gets an account with
// `<lowercase-alphanumeric-name>@<last4>` and is added as an owner. Someone already on this customer's team gets a NEW random 12-char
// password (the old one stops working), unless they also belong to another restaurant (`shared-account`). Someone who already has an
// account elsewhere is added as owner with `credentials: null` and signs in with their own password. Company staff only.
import { NextResponse, type NextRequest } from 'next/server';
import { cleanAlphanumericName, generateCredentialPassword, parseMobile10, parseOptionalEmail } from '@/lib/credentials';
import {
  accountLookup,
  addMember,
  assertNoAccountConflict,
  companyCaller,
  createServiceSupabase,
  fail,
  failFromAccount,
  failFromDatabase,
  isCompanyAddress,
  isCompanyUser,
  MAX,
  resetMemberPassword,
  sameOrigin,
  UUID,
} from '../../../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { email?: unknown; mobile?: unknown; name?: unknown } | null;

  const who = await companyCaller();
  if (who instanceof Response) return who;

  if (!UUID.test(id)) return fail('not-found', 404);

  const rawMobile = typeof body?.mobile === 'string' ? body.mobile.trim() : '';
  if (!rawMobile) return fail('mobile-required', 400);
  const mobile10 = parseMobile10(rawMobile);
  if (!mobile10) return fail('mobile-invalid', 400);

  const emailParsed = parseOptionalEmail(body?.email);
  if (!emailParsed.ok) return fail(emailParsed.error, 400);
  const email = emailParsed.email;

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (name.length > MAX.ownerName) return fail('owner-name-required', 400);
  if (name && !cleanAlphanumericName(name)) return fail('name-invalid', 400);

  // The customer must exist; asking as the caller also proves they may see it.
  const known = await who.me.rpc('platform_customer', { p_restaurant: id });
  if (known.error) return failFromDatabase(known.error.message);
  const team = ((known.data as { team?: { userId?: string; email?: string | null; mobile?: string | null }[] } | null)?.team ?? []);

  if (email !== null) {
    const isCompany = await isCompanyAddress(who.me, email);
    if (isCompany === null) return fail('forbidden', 403);
    if (isCompany) return fail('email-company-staff', 409);
  }

  try {
    const admin = createServiceSupabase();
    const lookup = await accountLookup(admin, email, mobile10, id);
    assertNoAccountConflict(lookup, email, mobile10);

    if (lookup.emailMatch && (lookup.emailMatch.isCompanyUser || (await isCompanyUser(admin, lookup.emailMatch.userId)))) {
      return fail('email-company-staff', 409);
    }
    if (lookup.mobileMatch && (lookup.mobileMatch.isCompanyUser || (await isCompanyUser(admin, lookup.mobileMatch.userId)))) {
      return fail('mobile-company-staff', 409);
    }

    const existingOnTeam = team.find(
      (m) => (email && m.email?.toLowerCase() === email) || (m.mobile && m.mobile === mobile10),
    );
    if (existingOnTeam) {
      if (
        (email && existingOnTeam.email && existingOnTeam.email.toLowerCase() !== email) ||
        (existingOnTeam.mobile && existingOnTeam.mobile !== mobile10)
      ) {
        return fail('account-conflict', 409);
      }

      const targetEmail = existingOnTeam.email ?? email;
      const targetMobile = existingOnTeam.mobile ?? mobile10;
      const credentials = await resetMemberPassword(
        admin,
        { email: targetEmail, mobile: targetMobile, userId: existingOnTeam.userId ?? null },
        id,
      );

      let userId = existingOnTeam.userId;
      if (!userId) {
        userId = lookup.emailMatch?.userId ?? lookup.mobileMatch?.userId;
      }
      if (!userId) return fail('unknown', 500);

      const added = await admin.rpc('staff_add_member', {
        p_restaurant: id,
        p_user: userId,
        p_email: targetEmail,
        p_name: name,
        p_role: 'owner',
        p_invited_by: who.userId,
        p_mobile: targetMobile,
      });
      if (added.error) return fail('unknown', 500);
      return NextResponse.json({ credentials, existingAccount: false });
    }

    if (!name) return fail('owner-name-required', 400);
    const password = generateCredentialPassword(name, mobile10);
    const { credentials } = await addMember(admin, {
      email,
      mobile: mobile10,
      name,
      role: 'owner',
      restaurantId: id,
      invitedBy: who.userId,
      password,
    });
    return NextResponse.json({ credentials, existingAccount: credentials === null });
  } catch (error) {
    return failFromAccount(error);
  }
}
