// POST /api/admin/revalidate-menu  { restaurantId }
// The back office calls this right after an owner saves something a guest sees (a dish, a category, an offer, the settings): the server-drawn guest menu keeps a copy of each
// restaurant's menu for 60 seconds (src/lib/guest/server-data.ts, tag `guest:<id>`), and this drops that copy so the next guest gets the new one at once. It never changes data,
// and nothing depends on it: the copy expires by itself within a minute, and the guest's browser refreshes the menu a few seconds after it opens.
//   200 {ok:true}     the caller belongs to the restaurant; its guest copy is dropped
//   401               not signed in
//   403 / 404         another restaurant's id (a person sees only the restaurants they belong to, so it looks the same as one that does not exist)
// "Belongs to" is proved by the database, not by this file: the restaurant row is read as the caller (row-level security lets a member see their own restaurant and no other).
import { NextResponse, type NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { guestTag } from '@/lib/guest/server-data';
import { UUID, caller, fail, sameOrigin } from '@/app/api/admin/staff/_shared';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const me = await caller();
  if (!me) return fail('unauthorized', 401);
  const body = (await request.json().catch(() => null)) as { restaurantId?: unknown } | null;
  const restaurantId = typeof body?.restaurantId === 'string' ? body.restaurantId : '';
  if (!UUID.test(restaurantId)) return fail('bad-request', 400);

  const { data, error } = await me.me.from('restaurants').select('id').eq('id', restaurantId).maybeSingle();
  if (error) return fail('unknown', 500);
  if (!data) return fail('not-found', 404);

  revalidateTag(guestTag(restaurantId));
  return NextResponse.json({ ok: true });
}
