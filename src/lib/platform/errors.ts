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
  'name-invalid',
  'module-invalid',
  'not-found',
  'email-invalid',
  'email-company-staff',
  'mobile-required',
  'mobile-invalid',
  'mobile-duplicate',
  'mobile-company-staff',
  'account-conflict',
  'account-pending',
  'shared-account',
  'account-exists',
  'owner-name-required',
  'contact-invalid',
  'owner-failed',
  // The translation memory: the database's codes, then the reasons the server gives when a translation fails its checks (see
  // src/lib/translate/validate.ts), so a wording that would be wrong in a menu is refused with a sentence, not stored.
  'locale-invalid',
  'source-invalid',
  'text-invalid',
  'empty',
  'wrong-script',
  'numbers-changed',
  'too-long',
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
  // Milestone 3 adds these keys to src/i18n/messages/modules/platform.ts; cast keeps MessageKey strict until M3 lands.
  'name-invalid': 'platform.errors.nameInvalid' as MessageKey,
  'module-invalid': 'platform.errors.moduleInvalid',
  'not-found': 'platform.errors.notFound',
  'email-invalid': 'platform.errors.emailInvalid',
  'email-company-staff': 'platform.errors.emailCompanyStaff',
  'mobile-required': 'platform.errors.mobileRequired' as MessageKey,
  'mobile-invalid': 'platform.errors.mobileInvalid' as MessageKey,
  'mobile-duplicate': 'platform.errors.mobileDuplicate' as MessageKey,
  'mobile-company-staff': 'platform.errors.mobileCompanyStaff' as MessageKey,
  'account-conflict': 'platform.errors.accountConflict' as MessageKey,
  'account-pending': 'platform.errors.accountPending' as MessageKey,
  'shared-account': 'credentials.errors.sharedAccount',
  'account-exists': 'credentials.errors.accountExists',
  'owner-name-required': 'platform.errors.ownerNameRequired',
  'contact-invalid': 'platform.errors.contactInvalid',
  'owner-failed': 'platform.errors.ownerFailed',
  'locale-invalid': 'platform.errors.localeInvalid',
  'source-invalid': 'platform.errors.sourceInvalid',
  'text-invalid': 'platform.errors.textInvalid',
  empty: 'platform.errors.translationEmpty',
  'wrong-script': 'platform.errors.translationWrongScript',
  'numbers-changed': 'platform.errors.translationNumbersChanged',
  'too-long': 'platform.errors.translationTooLong',
  network: 'platform.errors.network',
  unknown: 'platform.errors.unknown',
};

export function platformErrorText(t: (key: MessageKey) => string, error: unknown): string {
  return t(KEY[platformErrorCode(error)]);
}

/**
 * The same for the Translations page, where two codes need their own wording: "not found" there is an entry that is already gone (not a
 * customer), and a wrong script is clearer with the language named.
 */
export function translationErrorText(t: (key: MessageKey, vars?: Record<string, string | number>) => string, error: unknown, language?: string): string {
  const code = platformErrorCode(error);
  if (code === 'not-found') return t('platform.translations.errors.gone');
  if (code === 'wrong-script' && language) return t('platform.translations.errors.wrongScriptFor', { language });
  return t(KEY[code]);
}
