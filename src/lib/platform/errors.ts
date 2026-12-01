// The portal's errors. The database and the server routes both answer with short, stable codes ("slug-taken"); screens turn a code
// into a sentence in the person's language. Anything with no sentence of its own gets the generic friendly one.
import type { MessageKey } from '@/i18n';

export const PLATFORM_CODES = [
  'forbidden',
  'unauthorized',
  'slug-taken',
  'slug-invalid',
  'plan-invalid',
  'status-invalid',
  'name-required',
  'module-invalid',
  'not-found',
  'email-invalid',
  'email-company-staff',
  'shared-account',
  'account-exists',
  'owner-name-required',
  'contact-invalid',
  'owner-failed',
  'network',
] as const;
export type PlatformCode = (typeof PLATFORM_CODES)[number] | 'unknown';

export class PlatformError extends Error {
  constructor(readonly code: PlatformCode, message?: string) {
    super(message ?? code);
    this.name = 'PlatformError';
  }
}

/** The code inside any failure: ours, the database's (carried as the message) or a dropped connection. */
export function platformErrorCode(error: unknown): PlatformCode {
  if (error instanceof PlatformError) return error.code;
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if ((PLATFORM_CODES as readonly string[]).includes(message)) return message as PlatformCode;
  if (/failed to fetch|network|load failed/i.test(message)) return 'network';
  return 'unknown';
}

const KEY: Record<PlatformCode, MessageKey> = {
  forbidden: 'platform.errors.forbidden',
  unauthorized: 'platform.errors.unauthorized',
  'slug-taken': 'platform.errors.slugTaken',
  'slug-invalid': 'platform.errors.slugInvalid',
  'plan-invalid': 'platform.errors.planInvalid',
  'status-invalid': 'platform.errors.statusInvalid',
  'name-required': 'platform.errors.nameRequired',
  'module-invalid': 'platform.errors.moduleInvalid',
  'not-found': 'platform.errors.notFound',
  'email-invalid': 'platform.errors.emailInvalid',
  'email-company-staff': 'platform.errors.emailCompanyStaff',
  'shared-account': 'credentials.errors.sharedAccount',
  'account-exists': 'credentials.errors.accountExists',
  'owner-name-required': 'platform.errors.ownerNameRequired',
  'contact-invalid': 'platform.errors.contactInvalid',
  'owner-failed': 'platform.errors.ownerFailed',
  network: 'platform.errors.network',
  unknown: 'platform.errors.unknown',
};

export function platformErrorText(t: (key: MessageKey) => string, error: unknown): string {
  return t(KEY[platformErrorCode(error)]);
}
