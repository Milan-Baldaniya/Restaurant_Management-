// The stable error codes of the back office's team, table and settings screens, and the currencies a restaurant can choose. Neutral on
// purpose: the screens read them for every restaurant, live ones included, and must not pull the demo database in with them
// (the demo service, services/mock/admin-venue.ts, raises the same codes and re-exports this file).
export const VENUE_ERRORS = {
  lastOwner: 'last-owner',
  managerOwner: 'manager-cannot-change-owner',
  deactivateSelf: 'cannot-deactivate-self',
  nameRequired: 'name-required',
  nameInvalid: 'name-invalid',
  mobileRequired: 'mobile-required',
  mobileInvalid: 'mobile-invalid',
  mobileDuplicate: 'mobile-duplicate',
  emailInvalid: 'email-invalid',
  emailDuplicate: 'email-duplicate',
  accountConflict: 'account-conflict',
  accountPending: 'account-pending',
  cannotDeleteParcel: 'cannot-delete-parcel',
  notFound: 'not-found',
  gstInvalid: 'gst-invalid',
  colourInvalid: 'colour-invalid',
  languagesInvalid: 'languages-invalid',
  currencyInvalid: 'currency-invalid',
  timezoneInvalid: 'timezone-invalid',
  // The live service reports these too (the database and the staff routes); the demo never raises them but the screens read both.
  forbidden: 'forbidden',
  unauthorized: 'unauthorized',
  imageTooLarge: 'image-too-large',
  imageType: 'image-type',
  unknown: 'unknown',
} as const;

export type VenueErrorCode = (typeof VENUE_ERRORS)[keyof typeof VENUE_ERRORS];

/**
 * The stable code carried by an error thrown from this service, or null for any other failure. A live error is a `ServiceError`
 * whose message is the code; one that arrives only as a Postgres or PostgREST code (a row-level-security refusal, an expired
 * token) is mapped to the nearest one so the screen can still say something useful.
 */
export function venueErrorCode(error: unknown): VenueErrorCode | null {
  const message = error instanceof Error ? error.message : '';
  if ((Object.values(VENUE_ERRORS) as string[]).includes(message)) return message as VenueErrorCode;
  const code = error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code ?? '') : '';
  if (code === '42501') return VENUE_ERRORS.forbidden;
  if (code === 'PGRST301' || code === '401' || /jwt/i.test(message)) return VENUE_ERRORS.unauthorized;
  return null;
}

export const CURRENCIES = ['INR', 'USD', 'EUR', 'AED'] as const;
