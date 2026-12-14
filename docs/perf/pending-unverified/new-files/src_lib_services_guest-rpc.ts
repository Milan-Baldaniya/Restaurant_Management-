// The guest's way to call a database function: one plain `fetch` to PostgREST, no @supabase/supabase-js. The guest menu only ever calls the anonymous
// guest_* functions (they validate their own input; there is no session and no customer header), so the 70 KB client is not needed there. The results and
// the errors are mapped exactly like callRpc (supabase/rpc.ts) maps what supabase-js hands it, which in turn mirrors postgrest-js's response handling:
//   2xx with a body        -> the parsed JSON (a body that is not JSON is the error message); 2xx with an empty body -> null
//   non-2xx with a JSON body -> ServiceError(body.message, body.code ?? null) (an empty 404 is "no data", a JSON array on a 404 is [])
//   non-2xx with a text body -> ServiceError(<the text>, null)
//   the request itself failing (offline, DNS, abort) -> ServiceError("<Name>: <message>", "")
// This module must stay free of the browser Supabase client, admin.ts and kitchen.ts: tests/unit/guest-services-closure.test.mjs walks its imports.
import { ServiceError } from './service-error';

export { ServiceError };

export async function guestRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set (see .env.example).');

  let res: Response;
  try {
    res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
  } catch (cause) {
    const failure = cause as { name?: string; message?: string } | null;
    throw new ServiceError(`${failure?.name ?? 'FetchError'}: ${failure?.message}`, '');
  }

  const body = await res.text();
  if (res.ok) {
    if (body === '') return null as T;
    try {
      return JSON.parse(body) as T;
    } catch {
      throw new ServiceError(body, null);
    }
  }
  let error: { message?: string; code?: string | null } | null;
  try {
    const parsed: unknown = JSON.parse(body);
    if (Array.isArray(parsed) && res.status === 404) return [] as T;
    error = parsed as { message?: string; code?: string | null } | null;
  } catch {
    if (res.status === 404 && body === '') return null as T;
    error = { message: body };
  }
  if (error) throw new ServiceError(error.message as string, error.code ?? null);
  return null as T;
}
