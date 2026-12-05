// GET or POST /api/leads/purge: deletes call-back requests older than 12 months (the retention the form's notice promises). Vercel Cron
// calls it weekly with `Authorization: Bearer $CRON_SECRET` (see vercel.json); it does nothing unless CRON_SECRET is set and sent.
import { NextResponse, type NextRequest } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { fail } from '@/app/api/admin/staff/_shared';
import { createServiceSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const RETENTION_MONTHS = 12;

function authorised(request: NextRequest): boolean | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

async function handle(request: NextRequest) {
  const ok = authorised(request);
  if (ok === null) {
    // Without CRON_SECRET nothing is ever deleted, and the notice under the form promises 12 months: say so in the logs, every week.
    console.warn('[leads] purge skipped: CRON_SECRET is not set on the server');
    return fail('not-configured', 503);
  }
  if (!ok) return fail('unauthorized', 401);
  const { data, error } = await createServiceSupabase().rpc('operator_leads_purge', { p_months: RETENTION_MONTHS });
  if (error) {
    console.error('[leads] purge failed:', error.message);
    return fail('unknown', 500);
  }
  return NextResponse.json({ purged: data as number });
}

export const GET = handle;
export const POST = handle;
