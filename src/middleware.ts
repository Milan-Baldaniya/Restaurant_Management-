// Route guard for the staff areas (/admin, /kitchen and /platform). It does one thing: a request with no valid sign-in is sent to the sign-in
// page before any of the page is served. WHO a person is and WHAT they may do is decided by the database's row-level security,
// not here, so a bug in this file can never expose another restaurant's data.
//
// The demo restaurant's accounts exist only in the browser, so demo sign-in also leaves a harmless `rm-demo` cookie that lets a
// demo visitor through to the page's own check. It grants no access to live data.
//
// How the check is done (speed program S2, docs/perf/PROGRESS.md):
//  - the sign-in pages are open: they return before any Supabase client exists;
//  - a request with no Supabase session cookie cannot be signed in: no Supabase call at all;
//  - otherwise `getClaims()` verifies the token's signature LOCALLY against the project's public key set (ES256, fetched once and kept for
//    10 minutes by the isolate), instead of asking the Auth server about it on every request (`getUser()`, a network round trip each time,
//    also for every prefetch). A token that cannot be checked locally (symmetric key, no key id) is still checked by the Auth server inside
//    `getClaims()`, and if the key set or the Auth server cannot be reached the old check, ONE `getUser()`, is used instead of failing closed.
//  - a verified signature is not enough: the public anon key is signed too. `isSignedInClaims` (src/lib/auth/claims.ts) requires a `sub`,
//    role and aud `authenticated`, not anonymous, not expired.
//
// The one trade-off: a session that was revoked, or a user who was deleted, still gets through THIS guard until its access token expires
// (at most `jwt_exp`, 3600 s on this project), because a local check cannot see the Auth server's session list. That is a route guard only:
// every data request still goes to the database under the person's own token, where row-level security re-checks membership
// (`restaurant_users.is_active`) each time, and the staff screens ask the Auth server once per boot (StaffProvider) and sign out a revoked session.
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { classifyClaimsResult, isAuthCookieName } from '@/lib/auth/claims';

const OPEN_PATHS = new Set(['/admin/login', '/platform/login', '/admin/forgot-password', '/platform/forgot-password']);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // The sign-in pages are open to everybody: nothing to check, so nothing is asked of Supabase.
  if (OPEN_PATHS.has(pathname)) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  let signedIn = false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // No session cookie, no sign-in: there is nothing to verify, so Supabase is not asked.
  if (url && key && request.cookies.getAll().some((cookie) => isAuthCookieName(cookie.name))) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    let verdict: ReturnType<typeof classifyClaimsResult> = 'recheck';
    try {
      verdict = classifyClaimsResult(await supabase.auth.getClaims());
    } catch {
      verdict = 'recheck';
    }
    if (verdict === 'recheck') {
      // The key set or the Auth server could not be reached: fall back to the previous check, once. A forged or revoked cookie does not count.
      try {
        signedIn = Boolean((await supabase.auth.getUser()).data.user);
      } catch {
        signedIn = false;
      }
    } else {
      signedIn = verdict === 'signed-in';
    }
  }

  // The demo marker only ever opens the restaurant back office, never the company portal.
  const isPlatform = pathname.startsWith('/platform');
  if (!signedIn && (isPlatform || !request.cookies.get('rm-demo'))) {
    const to = request.nextUrl.clone();
    to.pathname = isPlatform ? '/platform/login' : '/admin/login';
    to.search = '';
    to.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = { matcher: ['/admin/:path*', '/kitchen/:path*', '/platform/:path*'] };
