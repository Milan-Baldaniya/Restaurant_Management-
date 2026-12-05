// GET /auth/confirm?token_hash=…&type=invite|recovery&next=/admin/set-password
// The one-time links the staff routes mint end here. The token is exchanged for a signed-in session (cookies) and the person is sent
// on to choose a password. A used, expired or tampered link goes to the sign-in page with a message.
import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const TYPES: EmailOtpType[] = ['invite', 'recovery', 'magiclink', 'email'];

/** Only paths on this site, so the link cannot be used to bounce someone to another address. */
const safeNext = (value: string | null) => (value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/admin');

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;
  const to = request.nextUrl.clone();
  to.search = '';

  if (tokenHash && type && TYPES.includes(type)) {
    const { error } = await (await createServerSupabase()).auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      const next = new URL(safeNext(params.get('next')), request.nextUrl.origin);
      to.pathname = next.pathname;
      to.search = next.search;
      return NextResponse.redirect(to);
    }
  }
  to.pathname = '/admin/login';
  to.searchParams.set('error', 'link');
  return NextResponse.redirect(to);
}
