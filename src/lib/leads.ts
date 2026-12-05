// The call-back form's rules in one place: the form in the browser, the route on the server and the unit tests in Node all read this file, so it
// takes no aliases, no `server-only` and no browser globals. The database checks the same limits again (operator_lead_submit in
// supabase/migrations/20261207120000_platform_leads.sql). The wording people see lives with the site (src/site/cta/copy.ts), not here.
import { parseMobile10 } from './credentials.ts';

export const LEAD_LIMITS = { name: 80, restaurant: 120, city: 60, notes: 2000 } as const;

/** Which wording of the consent line and notice the person saw. Bump it whenever either changes: it is stored with every lead. */
export const LEAD_CONSENT_VERSION = 'callback-2026-12-b';

/** Where a lead came from. Stored as the `source` column. */
export const LEAD_SOURCE = 'callback-form';

/**
 * A form may be sent no sooner than this after the page asked for its token (four fields take a person longer; a script does not) and no
 * later than the maximum (a token left in an open tab for a day is not a person at the form).
 */
export const LEAD_MIN_AGE_MS = 3000;
export const LEAD_MAX_AGE_MS = 2 * 60 * 60 * 1000;

/** The most the route reads from a request: a form of four short fields is far below this. */
export const LEAD_MAX_BODY_BYTES = 4096;

export const LEAD_STATUSES = ['new', 'contacted', 'converted', 'spam', 'archived'] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type LeadField = 'name' | 'restaurant' | 'city' | 'mobile' | 'consent';
export type LeadErrorCode = 'name-required' | 'restaurant-required' | 'city-required' | 'mobile-invalid' | 'consent-required' | 'field-too-long';

export interface LeadClean {
  name: string;
  restaurant: string;
  city: string;
  /** Exactly ten digits. */
  mobile: string;
}

export type LeadCheck = { ok: true; lead: LeadClean } | { ok: false; error: LeadErrorCode; field: LeadField };

/** One line of text: tidied spaces, no control characters. Anything that is not a string is empty. */
export function tidy(value: unknown): string {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
}

/**
 * The form's checks, in the order the fields appear, so the first message is about the first thing to fix. Everything is required (the
 * person is asking to be called about THEIR restaurant), and consent must be an explicit `true`, never a default.
 */
export function validateLead(input: { name?: unknown; restaurant?: unknown; city?: unknown; mobile?: unknown; consent?: unknown } | null | undefined): LeadCheck {
  const name = tidy(input?.name);
  const restaurant = tidy(input?.restaurant);
  const city = tidy(input?.city);
  if (!name) return { ok: false, error: 'name-required', field: 'name' };
  if (name.length > LEAD_LIMITS.name) return { ok: false, error: 'field-too-long', field: 'name' };
  if (!restaurant) return { ok: false, error: 'restaurant-required', field: 'restaurant' };
  if (restaurant.length > LEAD_LIMITS.restaurant) return { ok: false, error: 'field-too-long', field: 'restaurant' };
  if (!city) return { ok: false, error: 'city-required', field: 'city' };
  if (city.length > LEAD_LIMITS.city) return { ok: false, error: 'field-too-long', field: 'city' };
  const mobile = parseMobile10(input?.mobile);
  if (!mobile) return { ok: false, error: 'mobile-invalid', field: 'mobile' };
  if (input?.consent !== true) return { ok: false, error: 'consent-required', field: 'consent' };
  return { ok: true, lead: { name, restaurant, city, mobile } };
}

/**
 * The message a WhatsApp chat opens with. The approved wording (D-21) with the blanks left for the person to fill in, or filled in when the
 * form already knows them (the fallback after a failed send).
 */
export function whatsappPrefill(restaurant?: string, city?: string): string {
  const r = tidy(restaurant) || '___';
  const c = tidy(city) || '___';
  return `Namaste, mujhe Restonu ke baare mein poochna hai. Mera restaurant: ${r}, shehar: ${c}.`;
}

/** The greeting the company's own people open a chat with when they answer a lead (Hinglish, like the site the lead came from). */
export function leadGreeting(name: string): string {
  return `Namaste ${tidy(name) || 'ji'}, Restonu se baat kar rahe hain. Aapne call-back maanga tha.`;
}
