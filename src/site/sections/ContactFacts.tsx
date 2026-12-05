'use client';

import { whatsappPrefill } from '@/lib/leads';
import { CONTACT, parseWhatsapp, telHref, whatsappHref } from '@/lib/site';
import { useWhatsappNumber } from '@/site/cta/preview';
import { CONTACT_LABELS } from './closingCopy';
import { showPhone } from './closingFormat';
import styles from './closing.module.css';

// The row of contact facts under the closing band's buttons: WhatsApp, Call, Email, each with its real link, and ONLY the ones the company really has (CONTACT in @/lib/site comes
// from the build's environment). A missing value draws nothing at all: never a placeholder, never a dead link, and when none exists the whole row is absent (the page is in that
// state until the real numbers are connected, D-22). No office hours, no address, no "we reply in a day": none of that is a fact we have.
//
// A client component for one reason: `?wa=91XXXXXXXXXX` in the address previews a WhatsApp number that is not connected yet (src/site/cta/preview.ts), as it does for every WhatsApp
// button, so the WhatsApp fact must follow it. The server HTML and the first client render carry no preview (useSyncExternalStore's server snapshot), so there is no mismatch.

export function ContactFacts({ className }: { className?: string }) {
  const preview = useWhatsappNumber();
  const whatsappNumber = parseWhatsapp(preview ?? CONTACT.whatsapp);
  const whatsapp = whatsappNumber ? whatsappHref(whatsappPrefill(), whatsappNumber) : null;
  const tel = telHref();
  const phone = tel ? CONTACT.phone : null;
  const email = CONTACT.email;

  if (!whatsapp && !phone && !email) return null;

  return (
    <ul className={[styles.facts, className].filter(Boolean).join(' ')} data-testid="contact-facts">
      {whatsapp && whatsappNumber ? (
        <li>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={styles.fact}>
            <span className={`t-small ${styles.factLabel}`}>{CONTACT_LABELS.whatsapp}</span>
            <span className={styles.factValue}>{showPhone(`+${whatsappNumber}`)}</span>
          </a>
        </li>
      ) : null}
      {tel && phone ? (
        <li>
          <a href={tel} className={styles.fact}>
            <span className={`t-small ${styles.factLabel}`}>{CONTACT_LABELS.call}</span>
            <span className={styles.factValue}>{showPhone(phone)}</span>
          </a>
        </li>
      ) : null}
      {email ? (
        <li>
          <a href={`mailto:${email}`} className={styles.fact}>
            <span className={`t-small ${styles.factLabel}`}>{CONTACT_LABELS.email}</span>
            <span className={styles.factValue}>{email}</span>
          </a>
        </li>
      ) : null}
    </ul>
  );
}
