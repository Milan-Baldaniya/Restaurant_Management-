// Company sign-in. It is the same Supabase Auth as the restaurants, but a company person belongs to no restaurant, so the restaurant
// sign-in (which refuses an account with no membership) is not used. After the password is accepted the portal asks the database
// whether this person is company staff; anyone else is signed straight back out.
import { supabase } from '@/lib/supabase/client';
import { platform } from './service';
import type { CompanyRole, PlatformWho } from './types';

export type CompanySignInFailure = 'invalid-credentials' | 'not-company-staff' | 'rate-limited' | 'network' | 'unknown';
export type CompanySignInResult = { ok: true; who: PlatformWho } | { ok: false; reason: CompanySignInFailure };

/** Who this signed-in person is to the company, or null when they are not company staff. `undefined` means the question could not be asked. */
export async function readWho(): Promise<PlatformWho | null | undefined> {
  try {
    const answer = await platform.whoami();
    if (!answer.isStaff) return null;
    const email = answer.email ?? '';
    return { isStaff: true, role: (answer.role ?? 'support') as CompanyRole, name: answer.name || email.split('@')[0] || '', email };
  } catch {
    return undefined;
  }
}

export async function signInCompany(email: string, password: string): Promise<CompanySignInResult> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error || !data.user) {
    const e = error as { status?: number; code?: string; name?: string; message?: string } | null;
    if (e?.status === 429 || e?.code === 'over_request_rate_limit') return { ok: false, reason: 'rate-limited' };
    if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e?.message ?? '')) return { ok: false, reason: 'network' };
    if (e?.status === 400 || e?.code === 'invalid_credentials') return { ok: false, reason: 'invalid-credentials' };
    return { ok: false, reason: 'unknown' };
  }
  const who = await readWho();
  if (who === undefined) {
    await supabase.auth.signOut();
    return { ok: false, reason: 'network' };
  }
  if (who === null) {
    await supabase.auth.signOut();
    return { ok: false, reason: 'not-company-staff' };
  }
  return { ok: true, who };
}

export async function signOutCompany(): Promise<void> {
  await supabase.auth.signOut();
}
