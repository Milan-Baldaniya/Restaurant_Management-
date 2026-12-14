// POST /api/admin/translate  { restaurantId, retry? }   GET /api/admin/translate?restaurantId=...
// The back office calls POST right after a save: it answers at once ("queued") and translates the restaurant's waiting texts in the
// background (`after`), so saving never waits for an engine. `retry: true` first puts failed and skipped translations back in the queue
// and queues any language that is missing ("translate what is missing"). GET says whether translation is switched on and what is waiting.
// Only a restaurant's owners and managers may call it; the database function that checks that is the same one the screens rely on.
import { NextResponse, after, type NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceSupabase } from '@/lib/supabase/server';
import { configuredEngines } from '@/lib/translate/engines/index';
import { runTranslationBatch } from '@/lib/translate/run';
import { UUID, callerClaims, callerFresh, fail, sameOrigin } from '@/app/api/admin/staff/_shared';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Counts = Partial<Record<'pending' | 'working' | 'done' | 'failed' | 'skipped', number>>;

async function status(me: { me: SupabaseClient }, restaurantId: string): Promise<Counts | null> {
  const { data, error } = await me.me.rpc('translation_status', { p_restaurant: restaurantId });
  return error ? null : ((data ?? {}) as Counts);
}

export async function GET(request: NextRequest) {
  // Read-only, and translation_status checks membership itself under the person's own token, so the local token check is enough (no Auth-server round trip).
  const me = await callerClaims();
  if (!me) return fail('unauthorized', 401);
  const restaurantId = request.nextUrl.searchParams.get('restaurantId') ?? '';
  if (!UUID.test(restaurantId)) return fail('bad-request', 400);
  const counts = await status(me, restaurantId);
  if (!counts) return fail('forbidden', 403);
  const engines = configuredEngines();
  return NextResponse.json({ enabled: engines.length > 0, engines: engines.map((e) => e.name), counts });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  // POST goes on to use the service-role key (the background translation), so the Auth server confirms the session; reading the body meanwhile costs nothing.
  const [me, body] = await Promise.all([
    callerFresh(),
    request.json().catch(() => null) as Promise<{ restaurantId?: unknown; retry?: unknown } | null>,
  ]);
  if (!me) return fail('unauthorized', 401);
  const restaurantId = typeof body?.restaurantId === 'string' ? body.restaurantId : '';
  if (!UUID.test(restaurantId)) return fail('bad-request', 400);

  if (body?.retry === true) {
    const { error } = await me.me.rpc('translation_fill_missing', { p_restaurant: restaurantId });
    if (error) return fail(/forbidden|42501/i.test(`${error.message} ${error.code ?? ''}`) ? 'forbidden' : 'unknown', /forbidden|42501/i.test(`${error.message} ${error.code ?? ''}`) ? 403 : 500);
  }
  const counts = await status(me, restaurantId);
  if (!counts) return fail('forbidden', 403);

  const engines = configuredEngines();
  if (engines.length === 0) return NextResponse.json({ enabled: false, engines: [], counts }, { status: 200 });

  after(async () => {
    try {
      await runTranslationBatch(createServiceSupabase(), { engines, restaurantId, budgetMs: 50_000 });
    } catch (error) {
      console.error('translation run failed', error instanceof Error ? error.message : error);
    }
  });
  return NextResponse.json({ enabled: true, engines: engines.map((e) => e.name), counts }, { status: 202 });
}
