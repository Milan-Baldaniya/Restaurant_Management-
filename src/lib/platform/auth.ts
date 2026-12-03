// Company sign-in. It uses the unified `/api/auth/login` route (supporting email ID or 10-digit mobile) and then asks
// the database whether this person is company staff; anyone else is signed straight back out.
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

function mapLoginError(code: string | undefined): CompanySignInFailure {
  if (code === 'rate-limited') return 'rate-limited';
  if (code === 'network') return 'network';
  if (code === 'invalid-credentials') return 'invalid-credentials';
  return 'unknown';
}

export async function signInCompany(identifier: string, password: string): Promise<CompanySignInResult> {
  let response: Response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: identifier.trim(), password }),
      credentials: 'same-origin',
    });
  } catch {
    return { ok: false, reason: 'network' };
  }
  const json = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!response.ok || !json?.ok) {
    return { ok: false, reason: mapLoginError(json?.error) };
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
