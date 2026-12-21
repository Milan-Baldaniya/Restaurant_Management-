import type { MessageKey } from '@/i18n';
import { VENUE_ERRORS, venueErrorCode } from '@/lib/venue-errors';

/** What the team and settings screens turn an error code into: the key of the sentence, in the person's language. */
type Translate = (key: MessageKey) => string;

/** The sentence for any change that did not happen and has no sentence of its own: no permission, signed out, or the generic one. */
export function changeErrorText(t: Translate, error: unknown): string {
  switch (venueErrorCode(error)) {
    case VENUE_ERRORS.forbidden:
      return t('adminVenue.staff.forbidden');
    case VENUE_ERRORS.unauthorized:
      return t('adminVenue.staff.unauthorized');
    case VENUE_ERRORS.cannotDeleteParcel:
      return t('adminVenue.tables.cannotDeleteParcel');
    default:
      return t('adminVenue.shared.saveFailed');
  }
}

/**
 * The sentence for a team change that did not happen. `link` is for the "Sign-in link" action, where the owner rule reads
 * differently. A code with no sentence of its own (an unknown failure, a dropped connection) gets the generic one.
 */
export function staffErrorText(t: Translate, error: unknown, subject: 'change' | 'link' = 'change'): string {
  switch (venueErrorCode(error)) {
    case VENUE_ERRORS.lastOwner:
      return t('adminVenue.staff.lastOwner');
    case VENUE_ERRORS.managerOwner:
      return t(subject === 'link' ? 'adminVenue.staff.linkOwnerOnly' : 'adminVenue.staff.lockedOwner');
    case VENUE_ERRORS.deactivateSelf:
      return t('adminVenue.staff.selfDeactivate');
    case VENUE_ERRORS.mobileRequired:
      return t('adminVenue.staff.mobileRequired');
    case VENUE_ERRORS.mobileInvalid:
      return t('adminVenue.staff.mobileInvalid');
    case VENUE_ERRORS.mobileDuplicate:
      return t('adminVenue.staff.mobileDuplicate');
    case VENUE_ERRORS.emailDuplicate:
      return t('adminVenue.staff.emailDuplicate');
    case VENUE_ERRORS.emailInvalid:
      return t('adminVenue.staff.emailInvalid');
    case VENUE_ERRORS.nameRequired:
      return t('adminVenue.staff.nameRequired');
    case VENUE_ERRORS.nameInvalid:
      return t('adminVenue.staff.nameInvalid');
    case VENUE_ERRORS.accountConflict:
      return t('adminVenue.staff.accountConflict');
    case VENUE_ERRORS.accountPending:
      return t('adminVenue.staff.accountPending');
    default:
      return changeErrorText(t, error);
  }
}

/** The sentence for settings that did not save. */
export function settingsErrorText(t: Translate, error: unknown): string {
  // The business details have codes of their own, which the shared list of venue codes does not carry.
  switch (error instanceof Error ? error.message : '') {
    case 'gstin-invalid':
      return t('adminVenue.settings.gstinInvalid');
    case 'pincode-invalid':
      return t('adminVenue.settings.pincodeInvalid');
    case 'fssai-invalid':
      return t('adminVenue.settings.fssaiInvalid');
    case 'invoice-prefix-invalid':
      return t('adminVenue.settings.prefixInvalid');
    case 'google-link-invalid':
      return t('adminVenue.settings.googleInvalid');
  }
  switch (venueErrorCode(error)) {
    case VENUE_ERRORS.timezoneInvalid:
      return t('adminVenue.settings.errorTimezone');
    case VENUE_ERRORS.nameRequired:
      return t('adminVenue.settings.nameRequired');
    case VENUE_ERRORS.gstInvalid:
      return t('adminVenue.settings.gstInvalid');
    case VENUE_ERRORS.colourInvalid:
      return t('adminVenue.settings.hexInvalid');
    case VENUE_ERRORS.languagesInvalid:
      return t('adminVenue.settings.errorLanguages');
    case VENUE_ERRORS.currencyInvalid:
      return t('adminVenue.settings.errorCurrency');
    case VENUE_ERRORS.imageTooLarge:
      return t('adminVenue.settings.errorImageLarge');
    case VENUE_ERRORS.imageType:
      return t('adminVenue.settings.errorImageType');
    default:
      return changeErrorText(t, error);
  }
}
