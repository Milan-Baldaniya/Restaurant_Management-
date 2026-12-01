// The browser's Supabase client. Sessions live in cookies (so the server's route guard sees the same sign-in), the public key is the
// only key that ever reaches the browser, and a guest simply has no session. Everything a guest may do goes through the guest_*
// database functions, which check their own input; there is no customer header any more.
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set (see .env.example).');
    client = createBrowserClient(url, key);
  }
  return client;
}

// Created on first use, so importing this file never touches the network or the environment (server rendering imports it too).
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const instance = getSupabase();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});
