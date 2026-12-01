// POST /api/platform/customers  { name, slug, plan, contact{...}, owner{ name, email } }
// Creates a restaurant customer: the restaurant (as the signed-in company person, whom the database checks itself), the owner's
// account and its ID (the email) with a temporary password to hand over. The restaurant is created first; if a later step fails the answer
// still carries its id, so the screen can offer "Create owner login" on the customer's page instead of leaving a half-made customer.
// An owner who already has an account is added with `credentials: null`: they sign in with their own password.
import { NextResponse, type NextRequest } from 'next/server';
import {
  companyCaller,
  createServiceSupabase,
  EMAIL,
  fail,
  failFromDatabase,
  isCompanyAddress,
  MAX,
  addMember,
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
  owner?: { name?: unknown; email?: unknown } | null;
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || typeof body !== 'object') return fail('invalid', 400);

  const name = text(body.name);
  const slug = text(body.slug).toLowerCase();
  const plan = body.plan;
  const ownerName = text(body.owner?.name);
  const ownerEmail = text(body.owner?.email).toLowerCase();
  const contactIn = body.contact && typeof body.contact === 'object' ? body.contact : {};

  if (!name || name.length > MAX.name) return fail('name-required', 400);
  if (!SLUG.test(slug) || slug.length < 3 || slug.length > 40) return fail('slug-invalid', 400);
  if (plan !== 'free' && plan !== 'pro') return fail('plan-invalid', 400);
  if (!ownerName || ownerName.length > MAX.ownerName) return fail('owner-name-required', 400);
  if (!EMAIL.test(ownerEmail) || ownerEmail.length > MAX.email) return fail('email-invalid', 400);

  const contact = {
    // The owner is the customer's first contact unless the screen says otherwise.
    contactName: text(contactIn.contactName) || ownerName,
    contactEmail: (text(contactIn.contactEmail) || ownerEmail).toLowerCase(),
    contactPhone: text(contactIn.contactPhone),
    city: text(contactIn.city),
    source: text(contactIn.source),
    notes: typeof contactIn.notes === 'string' ? contactIn.notes : '',
    status: text(contactIn.status) || 'active',
  };
  if (
    contact.contactName.length > 120 ||
    contact.contactEmail.length > MAX.email ||
    contact.contactPhone.length > MAX.phone ||
    contact.city.length > MAX.city ||
    contact.source.length > MAX.source ||
    contact.notes.length > MAX.notes
  ) {
    return fail('contact-invalid', 400);
  }
  if (!STARTING.includes(contact.status)) return fail('status-invalid', 400);

  const who = await companyCaller();
  if (who instanceof Response) return who;

  // Before anything is made: the owner's address must not be one of the company's own people.
  const isCompany = await isCompanyAddress(who.me, ownerEmail);
  if (isCompany === null) return fail('forbidden', 403);
  if (isCompany) return fail('email-company-staff', 409);

  const created = await who.me.rpc('platform_create_customer', { p_name: name, p_slug: slug, p_plan: plan, p_contact: contact });
  if (created.error) return failFromDatabase(created.error.message);
  const { id, slug: madeSlug } = created.data as { id: string; slug: string };

  const origin = siteOrigin(request);
  const guestUrl = `${origin}/r/${madeSlug}`;
  try {
    const admin = createServiceSupabase();
    const { credentials } = await addMember(admin, { email: ownerEmail, name: ownerName, role: 'owner', restaurantId: id, invitedBy: who.userId });
    return NextResponse.json({ id, slug: madeSlug, credentials, existingAccount: credentials === null, guestUrl }, { status: 201 });
  } catch {
    // The restaurant exists; only the owner's account is missing. Say so, with everything the screen needs to finish the job.
    return NextResponse.json({ error: 'owner-failed', id, slug: madeSlug, guestUrl }, { status: 502 });
  }
}
