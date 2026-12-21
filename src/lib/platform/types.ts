// The company portal's data. These mirror what the platform_* database functions return (see
// supabase/migrations/20261202120000_plans_platform_invoices.sql); the portal is a global area, not part of any one restaurant's services.
import type { LocalizedText } from '@/i18n/types';
import type { LeadStatus } from '@/lib/leads';
import type { ModuleKey } from '@/lib/services/types';

export type Plan = 'free' | 'pro';
export const PLANS: readonly Plan[] = ['free', 'pro'];

export type CustomerStatus = 'lead' | 'trial' | 'active' | 'suspended' | 'churned';
export const STATUSES: readonly CustomerStatus[] = ['lead', 'trial', 'active', 'suspended', 'churned'];
/** The states a new customer can start in; the other two are for ending a relationship. */
export const STARTING_STATUSES: readonly CustomerStatus[] = ['active', 'trial', 'lead'];
/** Suspended and churned switch the restaurant off for its guests and staff. */
export const SWITCHES_OFF: readonly CustomerStatus[] = ['suspended', 'churned'];

export type CompanyRole = 'owner' | 'support';

export interface PlatformWho {
  isStaff: boolean;
  role: CompanyRole | null;
  name: string;
  email: string;
}

export interface PlatformOverview {
  customers: number;
  free: number;
  pro: number;
  active: number;
  trial: number;
  leads: number;
  /** Suspended and churned together. */
  suspended: number;
  newThisMonth: number;
  ordersLast30d: number;
  recent: { id: string; name: string; slug: string; plan: Plan; createdAt: string }[];
}

export interface CustomerFilters {
  q: string;
  plan: Plan | '';
  status: CustomerStatus | '';
  limit: number;
  offset: number;
}

export interface CustomerRow {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
  status: CustomerStatus;
  isActive: boolean;
  city: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  createdAt: string;
  owners: string[];
  orders30d: number;
  lastOrderAt: string | null;
}

export interface CustomerPage {
  total: number;
  customers: CustomerRow[];
}

export interface CustomerModule {
  key: ModuleKey;
  isEnabled: boolean;
  sortOrder: number;
  label: LocalizedText;
}

export interface CustomerTeamMember {
  userId?: string;
  name: string;
  email: string | null;
  mobile: string | null;
  loginId: string;
  role: 'owner' | 'manager' | 'kitchen' | 'waiter';
  isActive: boolean;
}

export interface CrmAccount {
  status: CustomerStatus;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  city: string | null;
  source: string | null;
  notes: string;
  trialEndsAt: string | null;
  updatedAt: string;
}

export interface CustomerDetail {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
  planChangedAt: string | null;
  isActive: boolean;
  createdAt: string;
  currency: string;
  timezone: string;
  logoUrl: string | null;
  account: CrmAccount;
  team: CustomerTeamMember[];
  modules: CustomerModule[];
  stats: { dishes: number; tables: number; ordersTotal: number; orders30d: number; revenue30d: number; lastOrderAt: string | null };
}

/** Any subset; a key set to null clears it (see platform_update_customer). */
export interface CustomerPatch {
  name?: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  city?: string | null;
  source?: string | null;
  notes?: string;
  trialEndsAt?: string | null;
}

export interface CompanyPerson {
  userId: string;
  role: CompanyRole;
  name: string | null;
  email: string;
}

export interface NewCustomerInput {
  name: string;
  slug: string;
  plan: Plan;
  contact: {
    contactName?: string;
    contactEmail?: string | null;
    contactPhone?: string;
    city?: string;
    source?: string;
    notes?: string;
    status?: CustomerStatus;
  };
  owner: { name: string; mobile: string; email?: string | null };
}

/** A login ID (email ID when provided, otherwise 10-digit mobile) and a temporary password, shown once. The person chooses their own on first sign-in. */
export interface LoginCredentials {
  /** Primary login ID shown to the user: email ID when provided, otherwise the 10-digit mobile number. */
  loginId: string;
  /** Backward-compatible alias equal to `loginId` (never synthetic internal email). */
  email: string;
  /** Normalized 10-digit mobile number when available. */
  mobile: string | null;
  /** True when the user also has a real email address (distinct from synthetic mobile-only auth). */
  hasEmail?: boolean;
  password: string;
}

export interface NewCustomerResult {
  id: string;
  slug: string;
  /** `null` when the person already has an account: they are the owner now and sign in with their own password. */
  credentials: LoginCredentials | null;
  existingAccount?: boolean;
  guestUrl: string;
}

/** What a route answers for a login that was made or reset. */
export interface CredentialsResult {
  credentials: LoginCredentials | null;
  existingAccount?: boolean;
}

/** The restaurant exists but its owner's account could not be set up; the detail page can finish the job. */
export interface PartialCustomer {
  id: string;
  slug: string;
  guestUrl: string;
}

/** The sources a customer can be recorded as coming from. Stored as these keys, shown in the person's language. */
export const SOURCES = ['referral', 'visit', 'call', 'website', 'social', 'event', 'other'] as const;
export type Source = (typeof SOURCES)[number];

// ── The shared translation memory (see supabase/migrations/20261206120000_translation_memory.sql) ─────────────────────────────
/** Who wrote a remembered wording: a translation engine ('engine', shown as Machine) or a company person ('staff', shown as Company). */
export type TranslationOrigin = 'engine' | 'staff';

/** What the list is narrowed to by review state. */
export type TranslationReview = 'all' | 'unchecked' | 'checked';

export interface TranslationFilters {
  q: string;
  review: TranslationReview;
  /** A language code, or '' for every language. */
  target: string;
  limit: number;
  offset: number;
}

export interface TranslationEntry {
  /** The tidied source text the entry is matched by; with the two languages it names the entry. */
  key: string;
  sourceLocale: string;
  targetLocale: string;
  sourceText: string;
  text: string;
  origin: TranslationOrigin;
  verified: boolean;
  uses: number;
  updatedAt: string;
}

export interface TranslationStats {
  entries: number;
  checked: number;
  unchecked: number;
  uses: number;
  charsSaved: number;
}

export interface TranslationPage {
  total: number;
  rows: TranslationEntry[];
  stats: TranslationStats;
}

/** What the save route takes. The checked flag is true unless a caller says otherwise (Save and mark as checked). */
export interface TranslationSaveInput {
  sourceLocale: string;
  targetLocale: string;
  sourceText: string;
  text: string;
  verified?: boolean;
}

/** The longest source text and translation the memory takes (the database enforces the same limits). */
export const TRANSLATION_MAX = { source: 120, text: 500 } as const;

// ── The call-back requests from the public site (see supabase/migrations/20261207120000_platform_leads.sql) ───────────────────
export { LEAD_STATUSES } from '@/lib/leads';
export type { LeadStatus };

/** What the list is narrowed to: one state, "open" (new + contacted, the work still to do) or everything. */
export type LeadFilterStatus = LeadStatus | 'open' | 'all';

export interface LeadFilters {
  q: string;
  status: LeadFilterStatus;
  limit: number;
  offset: number;
}

export interface LeadRow {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  restaurant: string;
  city: string;
  /** Ten digits. */
  phone: string;
  status: LeadStatus;
  notes: string;
  /** When it first moved to "contacted". */
  contactedAt: string | null;
  /** How many times the same number asked within a day (one row, counted). */
  repeatCount: number;
  convertedRestaurantId: string | null;
  source: string;
  locale: string;
}

export interface LeadStats {
  /** new + contacted */
  open: number;
  new: number;
  contacted: number;
  converted: number;
  spam: number;
  archived: number;
  total: number;
}

export interface LeadPage {
  total: number;
  rows: LeadRow[];
  stats: LeadStats;
}

// ── QR scans (platform_qr_scans, platform_qr_scans_live) ─────────────────────────────────────────────────────────────────────

export interface QrScanTotals {
  scans: number;
  /** Devices, counted per restaurant: a device at two restaurants is two. */
  visitors: number;
  activeRestaurants: number;
}

export interface QrScanAnalysis {
  range: { from: string; to: string; days: number };
  totals: QrScanTotals & { bestDay: { date: string; scans: number } | null };
  /** The same figures for the equal-length period just before the range. */
  previous: QrScanTotals;
  /** Every day of the range, oldest first, zero where nothing was scanned. */
  daily: { date: string; scans: number; visitors: number }[];
  /** The 12 months up to the range's last month, "YYYY-MM". */
  monthly: { month: string; scans: number }[];
  /** 24 hours of the day (India), summed over the range. */
  hourly: { hour: number; scans: number }[];
  byRestaurant: { id: string; slug: string; name: string; scans: number; visitors: number; tables: number }[];
  /** Only when one restaurant was asked for. */
  byTable: { table: number; scans: number }[];
}

export interface QrScanLive {
  now: string;
  today: number;
  lastHour: number;
  /** The last 30 minutes, oldest first. */
  perMinute: { minute: string; scans: number }[];
  /** The latest scans, newest first. */
  recent: { at: string; restaurant: string; slug: string; table: number }[];
}
