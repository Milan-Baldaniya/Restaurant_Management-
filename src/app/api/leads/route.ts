// The public site's call-back form.
//   GET  /api/leads  ->  { token }   a short-lived token the form carries back (see src/lib/leads-token.ts)
//   POST /api/leads  { name, restaurant, city, mobile, consent: true, token, enquiry_ref }  ->  201 { ok: true }
// No sign-in: anyone may ask to be called. What keeps it from being a spam funnel: the same-origin check, a hidden field a person never
// fills, a token a script cannot get before the form is on screen (3 seconds to 2 hours old), the same checks the browser does, a throttle
// in the database (3 new requests per address per hour, 60 in all) and a body limit. The visitor's address is only ever stored as a keyed
// hash. Nothing the person typed is logged.
import { NextResponse, type NextRequest } from 'next/server';
import { fail, sameOrigin } from '@/app/api/admin/staff/_shared';
import { createServiceSupabase } from '@/lib/supabase/server';
import { LEAD_CONSENT_VERSION, LEAD_MAX_BODY_BYTES, LEAD_SOURCE, validateLead } from '@/lib/leads';
import { checkLeadToken, hashAddress, leadsSecret, signLeadToken } from '@/lib/leads-token';

export const dynamic = 'force-dynamic';

/** The short codes the database raises (operator_lead_submit) and the status each deserves. Anything else is "unknown". */
const DATABASE_STATUS: Record<string, number> = {
  invalid: 400,
  'name-required': 400,
  'restaurant-required': 400,
  'city-required': 400,
  'mobile-invalid': 400,
  'consent-required': 400,
  'field-too-long': 400,
  'too-many': 429,
  busy: 503,
};

const noStore = (response: NextResponse) => {
  response.headers.set('Cache-Control', 'no-store');
  return response;
};

/** Behind Vercel the first address of x-forwarded-for is the visitor's (the platform sets it); elsewhere it is whatever the caller sent. */
function visitorAddress(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function GET() {
  const secret = leadsSecret();
  if (!secret) return fail('not-configured', 503);
  return noStore(NextResponse.json({ token: signLeadToken(secret) }));
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const secret = leadsSecret();
  if (!secret) return fail('not-configured', 503);

  const raw = await request.text().catch(() => '');
  if (Buffer.byteLength(raw) > LEAD_MAX_BODY_BYTES) return fail('invalid', 413);
  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(raw);
    body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    body = null;
  }
  if (!body) return fail('invalid', 400);

  // A person never sees the hidden field (it is called `enquiry_ref`, a name no autofill or password manager fills in, because a real lead lost
  // here would be lost without a trace); a script that fills every input does. It is answered like a success, so it learns nothing. Only the
  // fact is logged, never what was sent, so a wave of real people being caught by it would show up in the logs.
  if (typeof body.enquiry_ref === 'string' && body.enquiry_ref.trim() !== '') {
    console.warn('[leads] hidden field filled: dropped');
    return noStore(NextResponse.json({ ok: true }, { status: 201 }));
  }

  const token = checkLeadToken(secret, body.token);
  if (token !== 'ok') return fail(token, 400);

  const checked = validateLead({ name: body.name, restaurant: body.restaurant, city: body.city, mobile: body.mobile, consent: body.consent });
  if (!checked.ok) return fail(checked.error, 400);

  let admin: ReturnType<typeof createServiceSupabase>;
  try {
    admin = createServiceSupabase();
  } catch {
    return fail('not-configured', 503);
  }
  const { error } = await admin.rpc('operator_lead_submit', {
    p_payload: { ...checked.lead, consent: true, consentVersion: LEAD_CONSENT_VERSION, source: LEAD_SOURCE, locale: 'hi-Latn' },
    p_ip_hash: hashAddress(secret, visitorAddress(request)),
  });
  if (error) {
    const code = error.message in DATABASE_STATUS ? error.message : 'unknown';
    // The code only: never the message of an unexpected failure (it could quote the data) and never the form's values.
    console.error('[leads] submit failed:', code);
    return fail(code, DATABASE_STATUS[code] ?? 500);
  }
  return noStore(NextResponse.json({ ok: true }, { status: 201 }));
}
