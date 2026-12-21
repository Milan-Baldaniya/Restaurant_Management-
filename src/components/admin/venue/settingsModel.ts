// The settings form as plain text and flags, apart from the screen: what the person is editing (the draft), the rules a draft must
// pass before it can be saved, how it turns into the settings the service stores, and whether it differs from what is stored.
//
// The rules repeat the ones the database enforces, so the screen can say what is wrong in friendly words before anything is sent.
import { normalizeGoogleReviewLink } from '@/lib/reviews/google-link';
import { BRAND_SEED, isSeedHex } from '@/design-system/theme/seed-presets';
import type { Locale } from '@/i18n';
import type { RestaurantSettings } from '@/lib/services/types';

/** 15 characters: two digits (state), five letters, four digits, a letter, a non-zero digit or letter, "Z", then a check character. */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const PINCODE_PATTERN = /^\d{6}$/;
export const FSSAI_PATTERN = /^\d{14}$/;
export const PREFIX_PATTERN = /^[A-Z0-9]{1,3}$/;
const GST_PATTERN = /^\d{1,2}(\.\d{1,2})?$/;

export type SectionId = 'general' | 'appearance' | 'languages' | 'currency' | 'business' | 'security' | 'account' | 'plan';

/** What the person is editing. Everything a text field holds is text, so half-typed values can exist without being saved. */
export interface SettingsDraft {
  name: string;
  logoUrl: string | null;
  /** The colour field's text: a valid "#RRGGBB" or whatever the person is in the middle of typing. */
  brand: string;
  enabledLocales: Locale[];
  defaultLocale: Locale;
  currency: string;
  /** GST in percent as typed: "5" or "12.5". */
  gst: string;
  timezone: string;
  requireTableToken: boolean;
  legalName: string;
  gstin: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  fssai: string;
  invoicePrefix: string;
  /** What the owner pasted: a Place ID, or a Google review link. Saved as the one https link it stands for. */
  googleLink: string;
}

/** Which fields cannot be saved as they stand. */
export type DraftErrors = Partial<Record<'name' | 'brand' | 'gst' | 'gstin' | 'pincode' | 'fssai' | 'invoicePrefix' | 'googleLink', true>>;

/** The section each rule belongs to, so the navigation can point at the one that needs attention. */
export const ERROR_SECTION: Record<keyof DraftErrors, SectionId> = {
  name: 'general',
  brand: 'appearance',
  gst: 'currency',
  gstin: 'business',
  pincode: 'business',
  fssai: 'business',
  invoicePrefix: 'business',
  googleLink: 'general',
};

/** "5" or "12.5" as basis points (500, 1250), or null when it is not a rate from 0 to 28 with at most two decimals. */
export function gstToBps(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (!GST_PATTERN.test(clean)) return null;
  const rate = Number(clean);
  return rate >= 0 && rate <= 28 ? Math.round(rate * 100) : null;
}

const bpsToGst = (bps: number) => String(bps / 100);

export function toDraft(s: RestaurantSettings): SettingsDraft {
  return {
    name: s.name,
    logoUrl: s.logoUrl,
    brand: (s.brandSeed ?? BRAND_SEED).toUpperCase(),
    enabledLocales: s.enabledLocales,
    defaultLocale: s.defaultLocale,
    currency: s.currency,
    gst: bpsToGst(s.taxRateBps),
    timezone: s.timezone,
    requireTableToken: s.requireTableToken,
    legalName: s.legalName ?? '',
    gstin: s.gstin ?? '',
    addressLine: s.addressLine ?? '',
    city: s.city ?? '',
    state: s.state ?? '',
    pincode: s.pincode ?? '',
    fssai: s.fssaiNumber ?? '',
    invoicePrefix: s.invoicePrefix || 'INV',
    googleLink: s.googleReviewUrl ?? '',
  };
}

/** The empty details of a business are fine; a filled one must be in the right shape. */
const optional = (value: string, pattern: RegExp) => value.trim() === '' || pattern.test(value.trim());

export function validate(d: SettingsDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (!d.name.trim()) errors.name = true;
  if (!isSeedHex(d.brand)) errors.brand = true;
  if (gstToBps(d.gst) === null) errors.gst = true;
  if (!optional(d.gstin.toUpperCase(), GSTIN_PATTERN)) errors.gstin = true;
  if (!optional(d.pincode, PINCODE_PATTERN)) errors.pincode = true;
  if (!optional(d.fssai, FSSAI_PATTERN)) errors.fssai = true;
  if (!PREFIX_PATTERN.test(d.invoicePrefix.trim().toUpperCase())) errors.invoicePrefix = true;
  if (!normalizeGoogleReviewLink(d.googleLink).ok) errors.googleLink = true;
  return errors;
}

/** The sections that hold at least one field that cannot be saved. */
export function sectionsWithErrors(errors: DraftErrors): Set<SectionId> {
  return new Set((Object.keys(errors) as (keyof DraftErrors)[]).map((key) => ERROR_SECTION[key]));
}

const orNull = (value: string) => value.trim() || null;

/** The settings to save for a valid draft. `base` supplies what the form never edits (the address name of the guest link). */
export function toSettings(d: SettingsDraft, base: RestaurantSettings): RestaurantSettings {
  const google = normalizeGoogleReviewLink(d.googleLink);
  return {
    ...base,
    name: d.name.trim(),
    logoUrl: d.logoUrl,
    brandSeed: isSeedHex(d.brand) ? d.brand.toUpperCase() : base.brandSeed,
    enabledLocales: d.enabledLocales,
    defaultLocale: d.defaultLocale,
    currency: d.currency,
    taxRateBps: gstToBps(d.gst) ?? base.taxRateBps,
    timezone: d.timezone,
    requireTableToken: d.requireTableToken,
    legalName: orNull(d.legalName),
    gstin: orNull(d.gstin.toUpperCase()),
    addressLine: orNull(d.addressLine),
    city: orNull(d.city),
    state: orNull(d.state),
    pincode: orNull(d.pincode),
    fssaiNumber: orNull(d.fssai),
    invoicePrefix: d.invoicePrefix.trim().toUpperCase(),
    googleReviewUrl: google.ok ? google.url : base.googleReviewUrl,
  };
}

/** A draft in one comparable shape: trimmed, in capitals where capitals are the rule, and the colour and rate as they would be stored. */
function canonical(d: SettingsDraft) {
  const bps = gstToBps(d.gst);
  return {
    ...d,
    name: d.name.trim(),
    brand: isSeedHex(d.brand) ? d.brand.toUpperCase() : String(d.brand).trim(),
    gst: bps === null ? d.gst.trim() : String(bps),
    legalName: d.legalName.trim(),
    gstin: d.gstin.trim().toUpperCase(),
    addressLine: d.addressLine.trim(),
    city: d.city.trim(),
    state: d.state.trim(),
    pincode: d.pincode.trim(),
    fssai: d.fssai.trim(),
    invoicePrefix: d.invoicePrefix.trim().toUpperCase(),
    googleLink: d.googleLink.trim(),
  };
}

/** True when the two drafts would save the same thing. */
export const sameDraft = (a: SettingsDraft, b: SettingsDraft) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
