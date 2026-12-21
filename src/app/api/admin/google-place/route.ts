// POST /api/admin/google-place  { link }
// Settings sends the "Google review link" the owner pasted when it is a Google Maps Share link (maps.app.goo.gl/...) or the address of a place on Maps. A short link has to be
// followed to the place it names before the business's Place ID can be read, and a browser cannot do that (Google's redirect has no CORS), so the server does, and answers
// with Google's own write-a-review link for that business, which opens the review form directly.
//   200 {url, name}   the review link, and the business's name on Google (so the owner can see it is theirs)
//   400               not a Google Maps link, or it names no business
//   401 / 403         not signed in / another origin
//   502               Google did not answer
// Only Google Maps addresses are followed, at most six hops, eight seconds in all, and only for a signed-in staff member: it is not an open fetcher.
import { NextResponse, type NextRequest } from 'next/server';
import { caller, fail, sameOrigin } from '@/app/api/admin/staff/_shared';
import { isAllowedMapsHop, isMapsShareLink, placeFromMapsUrl } from '@/lib/reviews/google-place';
import { writeReviewUrl } from '@/lib/reviews/google-link';

export const dynamic = 'force-dynamic';

const MAX_HOPS = 6;

async function resolve(start: string, signal: AbortSignal): Promise<string> {
  let url = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (!isAllowedMapsHop(url)) throw new Error('not-maps');
    if (placeFromMapsUrl(url)) return url;
    const res = await fetch(url, { redirect: 'manual', signal, headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' } });
    const next = res.headers.get('location');
    if (!next) return url;
    url = new URL(next, url).toString();
  }
  return url;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail('forbidden', 403);
  const me = await caller();
  if (!me) return fail('unauthorized', 401);
  const body = (await request.json().catch(() => null)) as { link?: unknown } | null;
  const link = typeof body?.link === 'string' ? body.link.trim() : '';
  if (!isMapsShareLink(link)) return fail('not-a-maps-link', 400);

  let finalUrl: string;
  try {
    finalUrl = await resolve(link, AbortSignal.timeout(8000));
  } catch (error) {
    return fail(error instanceof Error && error.message === 'not-maps' ? 'not-a-maps-link' : 'google-unreachable', error instanceof Error && error.message === 'not-maps' ? 400 : 502);
  }
  const place = placeFromMapsUrl(finalUrl);
  if (!place) return fail('no-business-in-link', 400);
  return NextResponse.json({ url: writeReviewUrl(place.placeId), name: place.name });
}
