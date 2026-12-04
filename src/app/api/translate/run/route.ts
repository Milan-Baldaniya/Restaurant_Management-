// GET or POST /api/translate/run: translates whatever is waiting, for every restaurant. A scheduler calls it (Vercel Cron sends
// `Authorization: Bearer $CRON_SECRET`, see vercel.json) to pick up what a failed or interrupted save left behind. It does nothing
// unless CRON_SECRET is set on the server and the request carries it.
import { NextResponse, type NextRequest } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { createServiceSupabase } from '@/lib/supabase/server';
import { configuredEngines } from '@/lib/translate/engines/index';
import { runTranslationBatch } from '@/lib/translate/run';
import { fail } from '@/app/api/admin/staff/_shared';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function authorised(request: NextRequest): boolean | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  const given = request.headers.get('authorization') ?? '';
  const want = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(request: NextRequest) {
  const ok = authorised(request);
  if (ok === null) return fail('not-configured', 503);
  if (!ok) return fail('unauthorized', 401);
  const summary = await runTranslationBatch(createServiceSupabase(), { engines: configuredEngines(), batch: 50, budgetMs: 50_000 });
  return NextResponse.json(summary);
}

export const GET = handle;
export const POST = handle;
