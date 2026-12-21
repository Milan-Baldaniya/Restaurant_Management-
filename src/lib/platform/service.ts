// The company portal's own small service. It talks to the platform_* database functions from the browser (the functions check that the
// caller is company staff, so a customer's owner calling them gets `forbidden`) and to a few server routes for the one thing a browser
// cannot do: create an account and set its temporary password. The password is returned once and only ever held in component state.
import type { LocalizedText } from '@/i18n/types';
import { callRpc } from '@/lib/services/supabase/rpc';
import type { ModuleKey } from '@/lib/services/types';
import { PlatformError, platformErrorCode, type PlatformCode } from './errors';
import type {
  CompanyPerson,
  CompanyRole,
  CredentialsResult,
  CustomerDetail,
  CustomerFilters,
  CustomerPage,
  CustomerPatch,
  CustomerStatus,
  LeadFilters,
  LeadPage,
  LeadRow,
  LeadStatus,
  NewCustomerInput,
  NewCustomerResult,
  PartialCustomer,
  PlatformOverview,
  Plan,
  QrScanAnalysis,
  QrScanLive,
  TranslationFilters,
  TranslationPage,
  TranslationSaveInput,
} from './types';

/** Re-throws a database failure as one of ours, so the code travels with it and nothing else leaks to the screen. */
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  try {
    return await callRpc<T>(fn, args);
  } catch (error) {
    throw new PlatformError(platformErrorCode(error));
  }
}

interface RouteFailure {
  error?: string;
  id?: string;
  slug?: string;
  guestUrl?: string;
}

async function post<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
  } catch {
    throw new PlatformError('network');
  }
  const data = (await response.json().catch(() => null)) as (T & RouteFailure) | null;
  if (!response.ok || !data) {
    const code = platformErrorCode(data?.error ?? '');
    throw new PartialCustomerError(code, data?.id && data.slug && data.guestUrl ? { id: data.id, slug: data.slug, guestUrl: data.guestUrl } : null);
  }
  return data;
}

/** A failed create. When `partial` is set the restaurant itself was made and only the owner's account is missing. */
export class PartialCustomerError extends PlatformError {
  constructor(code: PlatformCode, readonly partial: PartialCustomer | null) {
    super(code);
  }
}

export const platform = {
  whoami: () => rpc<{ isStaff: boolean; role?: 'owner' | 'support'; name?: string; email?: string }>('platform_whoami'),

  overview: () => rpc<PlatformOverview>('platform_overview'),

  /** How often the table QR codes were scanned over a range of days (India), for every restaurant or one. */
  qrScans: (range: { from: string; to: string }, restaurantId: string | null) => rpc<QrScanAnalysis>('platform_qr_scans', { p_from: range.from, p_to: range.to, p_restaurant: restaurantId }),

  /** The last half hour minute by minute and the latest scans: asked again every few seconds by the live panel. */
  qrScansLive: () => rpc<QrScanLive>('platform_qr_scans_live'),

  customers: (filters: CustomerFilters) =>
    rpc<CustomerPage>('platform_customers', {
      p_filters: { q: filters.q.trim() || undefined, plan: filters.plan || undefined, status: filters.status || undefined, limit: filters.limit, offset: filters.offset },
    }),

  customer: (id: string) => rpc<CustomerDetail>('platform_customer', { p_restaurant: id }),

  updateCustomer: (id: string, patch: CustomerPatch) => rpc<CustomerDetail>('platform_update_customer', { p_restaurant: id, p_patch: patch }),

  setPlan: (id: string, plan: Plan) => rpc<CustomerDetail>('platform_set_plan', { p_restaurant: id, p_plan: plan }),

  setStatus: (id: string, status: CustomerStatus) => rpc<CustomerDetail>('platform_set_status', { p_restaurant: id, p_status: status }),

  /** `label` null leaves the module's name as it is; an object (even empty) replaces it. */
  setModule: (id: string, key: ModuleKey, enabled: boolean, label: LocalizedText | null = null) =>
    rpc<CustomerDetail>('platform_set_module', { p_restaurant: id, p_key: key, p_enabled: enabled, p_label: label }),

  team: () => rpc<CompanyPerson[]>('platform_team_list'),

  createCustomer: (input: NewCustomerInput) => post<NewCustomerResult>('/api/platform/customers', input),

  /** Gives a customer an owner login, or a new password to the owner already on its team. */
  ownerCredentials: (id: string, input: { email?: string | null; mobile?: string; name?: string }) => post<CredentialsResult>(`/api/platform/customers/${id}/owner-credentials`, input),

  /** A new temporary password for one member of a customer's team. */
  resetMemberPassword: (id: string, target: string | { email?: string | null; mobile?: string | null; loginId?: string }) =>
    post<CredentialsResult>(`/api/platform/customers/${id}/reset-password`, typeof target === 'string' ? { email: target } : target),

  /** Adds one of the company's own people (company owners only). */
  addTeamMember: (input: { email: string; name: string; role: CompanyRole }) => post<CredentialsResult>('/api/platform/team', input),

  /** A new temporary password for one of the company's own people (company owners only, never for themselves). */
  resetTeamPassword: (userId: string) => post<CredentialsResult>('/api/platform/team/reset-password', { userId }),

  /** The shared translation memory: a page of entries (most reused first) and the totals. All company staff may read it. */
  translations: (filters: TranslationFilters) =>
    rpc<TranslationPage>('platform_translation_memory', {
      p_filters: { q: filters.q.trim() || undefined, review: filters.review === 'all' ? undefined : filters.review, target: filters.target || undefined, limit: filters.limit, offset: filters.offset },
    }),

  /**
   * Writes or corrects one entry. It goes through the server (which checks the wording first: right script, same numbers, a length that
   * fits) and answers how many automatic translations in restaurants' menus were refreshed.
   */
  saveTranslation: (input: TranslationSaveInput) => post<{ refreshed: number }>('/api/platform/translations', input),

  /** "This wording is right." */
  verifyTranslation: (entry: { sourceLocale: string; targetLocale: string; key: string }) =>
    rpc<void>('platform_translation_memory_verify', { p_source_locale: entry.sourceLocale, p_target_locale: entry.targetLocale, p_key: entry.key }),

  /** Forgets an entry. Menus that already use it keep their text; the text is asked of an engine again next time. */
  deleteTranslation: (entry: { sourceLocale: string; targetLocale: string; key: string }) =>
    rpc<void>('platform_translation_memory_delete', { p_source_locale: entry.sourceLocale, p_target_locale: entry.targetLocale, p_key: entry.key }),

  /** The call-back requests from the public site, newest first. All company staff may read them. */
  leads: (filters: LeadFilters) =>
    rpc<LeadPage>('platform_leads', {
      p_filters: { q: filters.q.trim() || undefined, status: filters.status === 'all' ? undefined : filters.status, limit: filters.limit, offset: filters.offset },
    }),

  /** Moves a lead to another state and/or rewrites its notes. A null `status` keeps the state, a null `notes` keeps the notes. Answers the updated lead. */
  setLeadStatus: (id: string, status: LeadStatus | null, notes: string | null = null) => rpc<LeadRow>('platform_lead_set_status', { p_id: id, p_status: status, p_notes: notes }),
};
