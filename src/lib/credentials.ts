// Pure TypeScript/ESM contact validation and credential generation helpers.
// Shared across client forms, server API routes, and Node unit tests (no @/ aliases, server-only, or browser globals).

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_MAX_LENGTH = 200;
export const MOBILE_PATTERN = /^[0-9]{10}$/;
export const SYNTHETIC_AUTH_EMAIL_DOMAIN = 'phone.restaurant.local';

/**
 * Normalizes and validates a 10-digit mobile number.
 * Allows spaces, parentheses, and hyphens as separators, rejects letters/other symbols,
 * and requires the extracted digits to be exactly 10 characters (no silent truncation).
 */
export function parseMobile10(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (!/^[\d\s()-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  return MOBILE_PATTERN.test(digits) ? digits : null;
}

export function isValidMobile10(input: unknown): boolean {
  return parseMobile10(input) !== null;
}

/**
 * Normalizes and validates an optional email address.
 * Empty/null/undefined returns `{ ok: true, email: null }`.
 * Non-empty values are trimmed, lowercased, and validated against EMAIL_PATTERN and max length 200.
 */
export function parseOptionalEmail(
  input: unknown,
): { ok: true; email: string | null } | { ok: false; error: 'email-invalid' } {
  if (input == null) return { ok: true, email: null };
  if (typeof input !== 'string') return { ok: false, error: 'email-invalid' };
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return { ok: true, email: null };
  if (!EMAIL_PATTERN.test(trimmed) || trimmed.length > EMAIL_MAX_LENGTH) {
    return { ok: false, error: 'email-invalid' };
  }
  return { ok: true, email: trimmed };
}

/**
 * Strips spaces and all non-alphanumeric characters, returning lowercase ASCII alphanumerics.
 */
export function cleanAlphanumericName(name: string): string {
  if (typeof name !== 'string') return '';
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Generates `<lowercase-alphanumeric-name>@<last-4-digits-of-mobile>`.
 * Example: `("Rahul Sharma", "9876543210")` -> `"rahulsharma@3210"`.
 */
export function generateCredentialPassword(name: string, mobile10: string): string {
  const clean = cleanAlphanumericName(name);
  if (!clean) throw new Error('name-invalid');
  const normalizedMobile = parseMobile10(mobile10);
  if (!normalizedMobile) throw new Error('mobile-invalid');
  return `${clean}@${normalizedMobile.slice(-4)}`;
}

/**
 * Returns the primary user-facing Login ID: email ID when provided, otherwise the 10-digit mobile number.
 */
export function resolveLoginId(email: string | null | undefined, mobile10: string): string {
  const trimmed = typeof email === 'string' ? email.trim().toLowerCase() : '';
  return trimmed || mobile10;
}

/**
 * Internal synthetic email used solely for Supabase `auth.users.email` when no real email was provided.
 * Never persisted in `restaurant_users.email` and never displayed in the UI.
 */
export function syntheticAuthEmail(mobile10: string): string {
  const normalizedMobile = parseMobile10(mobile10);
  if (!normalizedMobile) throw new Error('mobile-invalid');
  return `mobile-${normalizedMobile}@${SYNTHETIC_AUTH_EMAIL_DOMAIN}`;
}

export function isSyntheticAuthEmail(email: string | null | undefined): boolean {
  if (typeof email !== 'string') return false;
  return new RegExp(`^mobile-[0-9]{10}@${SYNTHETIC_AUTH_EMAIL_DOMAIN.replace(/\./g, '\\.')}$`, 'i').test(
    email.trim(),
  );
}

/**
 * Classifies a sign-in identifier as either an email address, a 10-digit mobile number, or invalid.
 */
export function classifyLoginIdentifier(
  input: unknown,
): { kind: 'email'; value: string } | { kind: 'mobile'; value: string } | { kind: 'invalid' } {
  if (typeof input !== 'string') return { kind: 'invalid' };
  const trimmed = input.trim();
  if (!trimmed) return { kind: 'invalid' };
  if (EMAIL_PATTERN.test(trimmed)) {
    return trimmed.length <= EMAIL_MAX_LENGTH
      ? { kind: 'email', value: trimmed.toLowerCase() }
      : { kind: 'invalid' };
  }
  const mobile = parseMobile10(trimmed);
  if (mobile) return { kind: 'mobile', value: mobile };
  return { kind: 'invalid' };
}
