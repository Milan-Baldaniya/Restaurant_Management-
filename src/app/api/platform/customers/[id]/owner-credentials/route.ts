// POST /api/platform/customers/<id>/owner-credentials  { email, name? }
// Gives a customer an owner login (an ID and a temporary password). A new person gets an account and is added as an owner. Someone already
// on this customer's team gets a NEW password for it (the old one stops working), unless they also belong to another restaurant
// (`shared-account`). Someone who already has an account elsewhere is added as owner with `credentials: null` and signs in with their own
// password. Company staff only.
import { NextResponse, type NextRequest } from 'next/server';
import { addMember, companyCaller, createServiceSupabase, EMAIL, fail, failFromAccount, failFromDatabase, isCompanyAddress, MAX, resetMemberPassword, sameOrigin, UUID } from '../../../_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { email?: unknown; name?: unknown } | null;
  const email = (typeof body?.email === 'string' ? body.email : '').trim().toLowerCase();
  const name = (typeof body?.name === 'string' ? body.name : '').trim();

  if (!UUID.test(id)) return fail('not-found', 404);
  if (!EMAIL.test(email) || email.length > MAX.email) return fail('email-invalid', 400);
  if (name.length > MAX.ownerName) return fail('owner-name-required', 400);

  const who = await companyCaller();
  if (who instanceof Response) return who;

  // The customer must exist; asking as the caller also proves they may see it.
  const known = await who.me.rpc('platform_customer', { p_restaurant: id });
  if (known.error) return failFromDatabase(known.error.message);
  const team = ((known.data as { team?: { email?: string }[] } | null)?.team ?? []).map((m) => m.email?.toLowerCase());

  const isCompany = await isCompanyAddress(who.me, email);
  if (isCompany === null) return fail('forbidden', 403);
  if (isCompany) return fail('email-company-staff', 409);

  try {
    const admin = createServiceSupabase();
    if (team.includes(email)) {
      const credentials = await resetMemberPassword(admin, email, id);
      // Whoever it is ends up an active owner of this customer.
      const member = await admin.from('restaurant_users').select('user_id').eq('restaurant_id', id).eq('email', email).maybeSingle();
      if (member.error || !member.data) return fail('unknown', 500);
      const added = await admin.rpc('staff_add_member', { p_restaurant: id, p_user: member.data.user_id, p_email: email, p_name: name, p_role: 'owner', p_invited_by: who.userId });
      if (added.error) return fail('unknown', 500);
      return NextResponse.json({ credentials, existingAccount: false });
    }
    const { credentials } = await addMember(admin, { email, name, role: 'owner', restaurantId: id, invitedBy: who.userId });
    return NextResponse.json({ credentials, existingAccount: credentials === null });
  } catch (error) {
    return failFromAccount(error);
  }
}
