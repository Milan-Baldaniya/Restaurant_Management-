// POST /api/platform/customers  { name, slug, plan, contact{...}, owner{ name, mobile, email? } }
// Creates a restaurant customer: validates caller rights first, runs pre-flight account & company-staff checks BEFORE creating the
// restaurant (preventing orphan restaurants on 409), then creates the restaurant and provisions the owner login with a random
// 12-character temporary password. An owner who already has an account is added without a password; one that another restaurant added
// and who has not yet signed in and chosen their own password is refused (`account-pending`).
import { NextResponse, type NextRequest } from 'next/server';
import { parseMobile10, parseOptionalEmail } from '@/lib/credentials';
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
  sameOrigin,
  siteOrigin,
} from '../_shared';

export const dynamic = 'force-dynamic';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const STARTING = ['lead', 'trial', 'active'];

interface Body {
  name?: unknown;
  slug?: unknown;
  plan?: unknown;
  contact?: Record<string, unknown> | null;
  owner?: { name?: unknown; mobile?: unknown; email?: unknown } | null;
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || typeof body !== 'object') return fail('invalid', 400);

  const who = await companyCaller();
  if (who instanceof Response) return who;

  const name = text(body.name);
  const slug = text(body.slug).toLowerCase();
  const plan = body.plan;
  const ownerName = text(body.owner?.name);
  const contactIn = body.contact && typeof body.contact === 'object' ? body.contact : {};

  if (!name || name.length > MAX.name) return fail('name-required', 400);
  if (!SLUG.test(slug) || slug.length < 3 || slug.length > 40) return fail('slug-invalid', 400);
  if (plan !== 'free' && plan !== 'pro') return fail('plan-invalid', 400);
  if (!ownerName || ownerName.length > MAX.ownerName) return fail('owner-name-required', 400);

  const rawMobile = text(body.owner?.mobile) || text(contactIn.contactPhone);
  if (!rawMobile) return fail('mobile-required', 400);
  const mobile10 = parseMobile10(rawMobile);
  if (!mobile10) return fail('mobile-invalid', 400);

  const ownerEmailParsed = parseOptionalEmail(body.owner?.email);
  if (!ownerEmailParsed.ok) return fail(ownerEmailParsed.error, 400);
  const ownerEmail = ownerEmailParsed.email;

  const contactEmailParsed = parseOptionalEmail(contactIn.contactEmail);
  if (!contactEmailParsed.ok) return fail('contact-invalid', 400);
  const contactEmail = contactEmailParsed.email ?? ownerEmail;
  const rawContactPhone = text(contactIn.contactPhone);
  const contactPhone = rawContactPhone ? (parseMobile10(rawContactPhone) ?? rawContactPhone) : mobile10;

  const contact = {
    // The owner is the customer's first contact unless the screen says otherwise.
    contactName: text(contactIn.contactName) || ownerName,
    contactEmail,
    contactPhone,
    city: text(contactIn.city),
    source: text(contactIn.source),
    notes: typeof contactIn.notes === 'string' ? contactIn.notes : '',
    status: text(contactIn.status) || 'active',
  };
  if (
    contact.contactName.length > 120 ||
    (contact.contactEmail !== null && contact.contactEmail.length > MAX.email) ||
    contact.contactPhone.length > MAX.phone ||
    contact.city.length > MAX.city ||
    contact.source.length > MAX.source ||
    contact.notes.length > MAX.notes
  ) {
    return fail('contact-invalid', 400);
  }
  if (!STARTING.includes(contact.status)) return fail('status-invalid', 400);

  // Pre-flight checks BEFORE creating the restaurant so 409 conflicts never leave orphan restaurants.
  if (ownerEmail !== null) {
    const isCompany = await isCompanyAddress(who.me, ownerEmail);
    if (isCompany === null) return fail('forbidden', 403);
    if (isCompany) return fail('email-company-staff', 409);
  }

  // Keep service-client configuration failures inside the route. Without this guard a missing or
  // malformed Vercel service key escapes Next's handler and becomes the blank 500 shown by the
  // browser, which gives the operator no actionable response and no server-side context.
  let admin: ReturnType<typeof createServiceSupabase>;
  try {
    admin = createServiceSupabase();
    const lookup = await accountLookup(admin, ownerEmail, mobile10, null);
    assertNoAccountConflict(lookup, ownerEmail, mobile10);
    if (lookup.emailMatch && (lookup.emailMatch.isCompanyUser || (await isCompanyUser(admin, lookup.emailMatch.userId)))) {
      return fail('email-company-staff', 409);
    }
    if (lookup.mobileMatch && (lookup.mobileMatch.isCompanyUser || (await isCompanyUser(admin, lookup.mobileMatch.userId)))) {
      return fail('mobile-company-staff', 409);
    }
    // An account another restaurant added that has not yet signed in and chosen its own password cannot be shared: that restaurant
    // knows the temporary password. Refused here, before the restaurant exists, so none is left without an owner.
    const pending = [lookup.emailMatch, lookup.mobileMatch].some((match) => match && !match.claimed && match.otherMemberships > 0);
    if (pending) return fail('account-pending', 409);
  } catch (error) {
    console.error('[platform/customers] service/account preflight failed:', error instanceof Error ? error.message : error);
    return failFromAccount(error);
  }

  let created: Awaited<ReturnType<typeof who.me.rpc>>;
  try {
    created = await who.me.rpc('platform_create_customer', { p_name: name, p_slug: slug, p_plan: plan, p_contact: contact });
  } catch (error) {
    console.error('[platform/customers] customer RPC failed:', error instanceof Error ? error.message : error);
    return fail('unknown', 500);
  }
  if (created.error) return failFromDatabase(created.error.message);
  const { id, slug: madeSlug } = created.data as { id: string; slug: string };

  const origin = siteOrigin(request);
  const guestUrl = `${origin}/r/${madeSlug}?menu=v2`;
  try {
    const { credentials } = await addMember(admin, {
      email: ownerEmail,
      mobile: mobile10,
      name: ownerName,
      role: 'owner',
      restaurantId: id,
      invitedBy: who.userId,
    });
    return NextResponse.json({ id, slug: madeSlug, credentials, existingAccount: credentials === null, guestUrl }, { status: 201 });
  } catch (error) {
    console.error('[platform/customers] owner provisioning failed:', error);
    const code = error instanceof Error ? error.message : '';
    if (code === 'account-conflict' || code === 'shared-account' || code === 'account-pending') {
      return NextResponse.json({ error: code, id, slug: madeSlug, guestUrl }, { status: 409 });
    }
    // The restaurant exists; only the owner's account is missing. Say so, with everything the screen needs to finish the job.
    return NextResponse.json({ error: 'owner-failed', id, slug: madeSlug, guestUrl }, { status: 502 });
  }
}
