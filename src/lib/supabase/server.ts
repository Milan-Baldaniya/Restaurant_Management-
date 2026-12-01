// Supabase for server code (route handlers and server components).
//   createServerSupabase()  acts AS the signed-in person, from their cookies: row-level security applies exactly as in the browser.
//   createServiceSupabase() uses the service-role key, which bypasses row-level security. It exists only for the few jobs that
//                           must act as the system (creating a staff account); callers must check the person's rights first.
import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function publicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.');
  return { url, key };
}

export async function createServerSupabase(): Promise<SupabaseClient> {
  const { url, key } = publicConfig();
  // `cookies()` is asynchronous from Next 15; awaiting it is also correct (and harmless) on Next 14.
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          /* called from a server component, which cannot set cookies: the middleware refreshes the session instead */
        }
      },
    },
  });
}

export function createServiceSupabase(): SupabaseClient {
  const { url } = publicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set on the server.');
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
