import type { MessageKey } from '@/i18n';
import { LEAD_LIMITS, leadGreeting } from '@/lib/leads';
import { platformErrorCode, platformErrorText } from '@/lib/platform/errors';
import type { LeadRow } from '@/lib/platform/types';

/** "9876543210" as "98765 43210", the way a number is read out and copied. */
export const formatPhone = (phone: string) => (/^\d{10}$/.test(phone) ? `${phone.slice(0, 5)} ${phone.slice(5)}` : phone);

/** The dial link: an Indian mobile with its country code, so it also works from a phone that is roaming. */
export const callHref = (phone: string) => `tel:+91${phone}`;

/** A WhatsApp chat with the lead, opened with the company's greeting (Hinglish, like the site the lead came from). */
export const chatHref = (lead: Pick<LeadRow, 'name' | 'phone'>) => `https://wa.me/91${lead.phone}?text=${encodeURIComponent(leadGreeting(lead.name))}`;

/**
 * The portal's error sentences, except for the two codes that would name the wrong thing here: "not found" is a lead (the shared sentence
 * says customer) and "text invalid" is the notes (the shared sentence says translation).
 */
export function leadErrorText(t: (key: MessageKey, vars?: Record<string, string | number>) => string, error: unknown): string {
  const code = platformErrorCode(error);
  if (code === 'not-found') return t('platform.leads.errors.gone');
  if (code === 'text-invalid') return t('platform.leads.errors.notesTooLong', { max: LEAD_LIMITS.notes });
  return platformErrorText(t, error);
}
