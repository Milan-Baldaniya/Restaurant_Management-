// One way to call a database function from the browser. The functions raise short, stable messages ("last-owner",
// "slug-taken", "forbidden") that the screens translate, so the message is kept exactly and the Postgres code rides along.
import { supabase } from '@/lib/supabase/client';

export class ServiceError extends Error {
  constructor(message: string, readonly code: string | null = null) {
    super(message);
    this.name = 'ServiceError';
  }
}

export async function callRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new ServiceError(error.message, error.code ?? null);
  return data as T;
}

/** Unwraps a plain query result, keeping the database's message. */
export function unwrap<T>(result: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (result.error) throw new ServiceError(result.error.message, result.error.code ?? null);
  return result.data as T;
}
