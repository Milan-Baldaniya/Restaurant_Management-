import Image from 'next/image';
import Link from 'next/link';
import { COPY } from '@/site/copy/hinglish';
import { CTA_COPY } from '@/site/cta/copy';
import { whatsappPrefill } from '@/lib/leads';
import { CONTACT, telHref, whatsappHref } from '@/lib/site';
import { FOOTER_COPY } from './copy';
import layout from './layout.module.css';
import styles from './footer.module.css';

// The footer (craft-details CR1 1.10, gap-audit G11): one quiet sand block, no social row. The Restonu logo (an image, not a link: the page is the one place it
// would point to), the two legal pages, the company's own contact lines ONLY where the build has them (CONTACT in @/lib/site: a missing number or address draws no
// link at all, never a dead one), the AI caption as plain text, and "© Restonu" with no year or range (none is invented). The Halka switch is the shell's (the
// hero places one under the CTA pair; SiteShell's own footer holds another when it is left on): none is added here.
//
// `<footer>` is the page's contentinfo landmark: place this component once, after `</main>` (the legal pages draw it themselves).

/** +91XXXXXXXXXX -> "+91 XXXXX XXXXX" (the number as people write it); anything else is shown as it is. */
function showPhone(phone: string): string {
  const match = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return match ? `+91 ${match[1]} ${match[2]}` : phone;
}

export function Footer() {
  const whatsapp = whatsappHref(whatsappPrefill());
  const tel = telHref();
  const hasContact = Boolean(whatsapp || (tel && CONTACT.phone) || CONTACT.email);

  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div className={`${layout.wrap} ${styles.inner}`}>
        <Image className={styles.logo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="113px" />

        <nav className={styles.legal} aria-label={FOOTER_COPY.navLabel}>
          <Link href="/privacy" className={`t-body ${styles.link}`}>
            {FOOTER_COPY.privacy}
          </Link>
        </nav>

        {hasContact ? (
          <ul className={styles.contact}>
            {whatsapp ? (
              <li>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`t-body ${styles.link}`}>
                  {CTA_COPY.whatsapp}
                </a>
              </li>
            ) : null}
            {tel && CONTACT.phone ? (
              <li>
                <a href={tel} className={`t-body ${styles.link}`}>
                  {showPhone(CONTACT.phone)}
                </a>
              </li>
            ) : null}
            {CONTACT.email ? (
              <li>
                <a href={`mailto:${CONTACT.email}`} className={`t-body ${styles.link}`}>
                  {CONTACT.email}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}

        <p className={`t-small ${styles.ai}`}>{COPY.micro.ai}</p>
        <p className={`t-small ${styles.rights}`}>{FOOTER_COPY.rights}</p>
      </div>
    </footer>
  );
}
