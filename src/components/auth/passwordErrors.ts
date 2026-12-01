// What Supabase Auth's answer to "verify the password" or "change the password" means to the person, in words the screens can show.

export const MIN_PASSWORD_LENGTH = 10;

type AuthError = { status?: number; code?: string; name?: string; message?: string };

const isRateLimit = (e: AuthError) => e.status === 429 || e.code === 'over_request_rate_limit' || e.code === 'over_email_send_rate_limit';
const isNetwork = (e: AuthError) => e.name === 'AuthRetryableFetchError' || /failed to fetch|network/i.test(e.message ?? '');

export type PasswordFailure = 'weak' | 'same' | 'expired' | 'rate' | 'network' | 'unknown';

/** The answer to changing the password: too weak, the same as before, a session that has run out, too many tries, no network. */
export function classifyPasswordError(error: AuthError): PasswordFailure {
  if (error.code === 'weak_password' || error.name === 'AuthWeakPasswordError') return 'weak';
  if (error.code === 'same_password') return 'same';
  if (isRateLimit(error)) return 'rate';
  if (
    error.name === 'AuthSessionMissingError' ||
    error.code === 'session_not_found' ||
    error.code === 'refresh_token_not_found' ||
    error.code === 'bad_jwt' ||
    error.status === 401
  ) {
    return 'expired';
  }
  if (isNetwork(error)) return 'network';
  return 'unknown';
}

export type VerifyFailure = 'wrongCurrent' | 'rate' | 'network' | 'unknown';

/** The answer to signing in with the current password again, to prove the person typing it knows it. */
export function classifyVerifyError(error: AuthError): VerifyFailure {
  if (isRateLimit(error)) return 'rate';
  if (isNetwork(error)) return 'network';
  if (error.status === 400 || error.code === 'invalid_credentials') return 'wrongCurrent';
  return 'unknown';
}

/** Whether a request to send a reset email was refused for asking too often, or never reached the server. These two are the only ones the person is told about. */
export function classifyResetError(error: AuthError): 'rate' | 'network' | 'other' {
  if (isRateLimit(error)) return 'rate';
  if (isNetwork(error)) return 'network';
  return 'other';
}
