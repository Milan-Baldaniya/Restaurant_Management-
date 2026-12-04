// Company sign-in. It signs in from the browser like the restaurant sign-in does (an email directly, a 10-digit mobile via
// `signInWithIdentifier`) and then asks the database whether this person is company staff; anyone else is signed straight back out.
import { signInWithIdentifier } from '@/lib/auth/signInWithIdentifier';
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

export async function signInCompany(identifier: string, password: string): Promise<CompanySignInResult> {
  const signedIn = await signInWithIdentifier(identifier, password);
  if (!signedIn.ok) return { ok: false, reason: signedIn.reason };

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
