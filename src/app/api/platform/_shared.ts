// Shared by the company portal's routes. Same pattern and the same care as the staff routes (src/app/api/admin/staff): the caller is
// checked first, as themselves, under row-level security; the service key is used only AFTER that, and only for what a browser cannot
// do (creating an account, setting a temporary password, attaching the owner). Nothing here logs a password.
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fail, openCaller } from '../admin/staff/_shared';

export {
  accountLookup,
  addMember,
  assertNoAccountConflict,
  caller,
  callerClaims,
  callerFresh,
  createServiceSupabase,
  discardAccount,
  EMAIL,
  fail,
  failFromAccount,
  isCompanyUser,
  openCaller,
  provisionMember,
  resetCompanyPassword,
  resetMemberPassword,
  sameOrigin,
  siteOrigin,
  UUID,
} from '../admin/staff/_shared';

/** The short codes the database raises, and the HTTP status each one deserves. Anything else is ours to hide behind "unknown". */
const STATUS: Record<string, number> = {
  forbidden: 403,
  'slug-taken': 409,
  'slug-invalid': 400,
  'plan-invalid': 400,
  'status-invalid': 400,
  'name-required': 400,
  'mobile-invalid': 400,
  'not-found': 404,
  // The translation memory (platform_translation_memory_save).
  'locale-invalid': 400,
  'source-invalid': 400,
  'text-invalid': 400,
};

export function failFromDatabase(message: string | undefined) {
  const code = message && message in STATUS ? message : 'unknown';
  return fail(code, STATUS[code] ?? 500);
}

export type CompanyRole = 'owner' | 'support';

/** The signed-in company person making this request, or the response to send instead. */
export async function companyCaller(): Promise<{ me: SupabaseClient; userId: string; role: CompanyRole } | Response> {
  const who = await openCaller();
  if (!who) return fail('unauthorized', 401);
  // The Auth server's confirmation of the session (these routes use the service key afterwards) and the company-staff check run together.
  // The confirmation is checked first; if it fails the answer of platform_whoami is thrown away. Nothing acts on either before both passed.
  const [alive, whoami] = await Promise.all([who.fresh, who.me.rpc('platform_whoami')]);
  if (!alive) return fail('unauthorized', 401);
  const { data, error } = whoami;
  const found = data as { isStaff?: boolean; role?: CompanyRole } | null;
  if (error || !found?.isStaff) return fail('forbidden', 403);
  return { me: who.me, userId: who.userId, role: found.role === 'owner' ? 'owner' : 'support' };
}

/** The same, for the few things only a company OWNER may do (adding or resetting the company's own people). */
export async function companyOwnerCaller(): Promise<{ me: SupabaseClient; userId: string; role: CompanyRole } | Response> {
  const who = await companyCaller();
  if (who instanceof Response) return who;
  return who.role === 'owner' ? who : fail('forbidden', 403);
}

/**
 * A temporary password for an address that already has an account would be a way into that account. The company's own people are the
 * one set of accounts a customer-onboarding screen must never be able to reach, so their addresses are refused.
 */
export async function isCompanyAddress(me: SupabaseClient, email: string | null): Promise<boolean | null> {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const { data, error } = await me.rpc('platform_team_list');
  if (error) return null;
  return (data as { email?: string }[]).some((person) => person.email?.toLowerCase() === normalized);
}

export const MAX = { name: 80, ownerName: 80, email: 200, phone: 40, city: 60, source: 60, notes: 5000 } as const;
