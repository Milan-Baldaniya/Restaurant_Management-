// Route guard for the staff areas (/admin and /kitchen). It does one thing: a request with no valid sign-in is sent to the sign-in
// page before any of the page is served. WHO a person is and WHAT they may do is decided by the database's row-level security,
// not here, so a bug in this file can never expose another restaurant's data.
//
// The demo restaurant's accounts exist only in the browser, so demo sign-in also leaves a harmless `rm-demo` cookie that lets a
// demo visitor through to the page's own check. It grants no access to live data.
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const OPEN_PATHS = new Set(['/admin/login', '/platform/login', '/admin/forgot-password', '/platform/forgot-password']);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response = NextResponse.next({ request });

  let signedIn = false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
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
    try {
      // getUser() asks the auth server to validate the token, so a forged or revoked cookie does not count.
      signedIn = Boolean((await supabase.auth.getUser()).data.user);
    } catch {
      signedIn = false;
    }
  }

  // The demo marker only ever opens the restaurant back office, never the company portal.
  const isPlatform = pathname.startsWith('/platform');
  if (!signedIn && !OPEN_PATHS.has(pathname) && (isPlatform || !request.cookies.get('rm-demo'))) {
    const to = request.nextUrl.clone();
    to.pathname = isPlatform ? '/platform/login' : '/admin/login';
    to.search = '';
    to.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = { matcher: ['/admin/:path*', '/kitchen/:path*', '/platform/:path*'] };
