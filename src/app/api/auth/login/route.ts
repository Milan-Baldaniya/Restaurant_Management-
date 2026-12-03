// POST /api/auth/login  { identifier, password }
// Unified sign-in endpoint for both restaurant staff and company operators. Accepts either an email ID or a 10-digit mobile
// number, resolves a mobile number to its internal Supabase Auth email server-side via service_role, and calls signInWithPassword
// on the SSR server client so session cookies are written to the response.
import { NextResponse, type NextRequest } from 'next/server';
import { classifyLoginIdentifier } from '@/lib/credentials';
import { createServerSupabase, createServiceSupabase } from '@/lib/supabase/server';
import { fail, sameOrigin } from '@/app/api/admin/staff/_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const body = (await request.json().catch(() => null)) as { identifier?: unknown; password?: unknown } | null;
  const password = typeof body?.password === 'string' ? body.password : '';
  const classified = classifyLoginIdentifier(body?.identifier);

  if (classified.kind === 'invalid' || !password) {
    return fail('invalid-credentials', 400);
  }

  let authEmail: string;
  if (classified.kind === 'email') {
    authEmail = classified.value;
  } else {
    const admin = createServiceSupabase();
    const { data, error } = await admin.rpc('operator_resolve_login_email', { p_mobile: classified.value });
    if (error) return fail('unknown', 500);
    if (typeof data !== 'string' || !data) return fail('invalid-credentials', 401);
    authEmail = data;
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
  if (error || !data.user) {
    const e = error as { status?: number; code?: string; name?: string; message?: string } | null;
    if (e?.status === 429 || e?.code === 'over_request_rate_limit') return fail('rate-limited', 429);
    if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e?.message ?? '')) return fail('network', 503);
    if (e?.status === 400 || e?.code === 'invalid_credentials') return fail('invalid-credentials', 401);
    return fail('unknown', 500);
  }

  return NextResponse.json({ ok: true });
}
