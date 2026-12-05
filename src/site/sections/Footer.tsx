import Image from 'next/image';
import Link from 'next/link';
import { COPY } from '@/site/copy/hinglish';
import { CTA_COPY } from '@/site/cta/copy';
import { NAV_COPY, NAV_LINKS } from '@/site/shell/nav';
import { whatsappPrefill } from '@/lib/leads';
import { CONTACT, telHref, whatsappHref } from '@/lib/site';
import { FOOTER_NEW } from './closingCopy';
import { showPhone } from './closingFormat';
import { FOOTER_COPY } from './copy';
import layout from './layout.module.css';
import styles from './footer.module.css';

// The footer (craft-details CR1 1.10, gap-audit G11), finished: sand, the Restonu logo with its one-line tagline, a hairline, three quiet columns (the page's five sections, who the
// product is for, and the company's own contact lines ONLY where the build has them), a base row with "© Restonu" and the Privacy page, and a GIANT GHOST WORDMARK "Restonu" in
// Imbue across the bottom, cropped by the footer's edge. No newsletter, no social row, no address: none of those exist.
//
//   - Words: the tagline is the approved hero headline (COPY.hero.headline), the two "who is it for" lines are approved facts (COPY.plans.facts), the five menu labels are the top bar's
//     (NAV_LINKS). New: the column headings "Kiske liye" and "Baat kijiye" and the menu landmark's name (closingCopy.ts).
//   - The links to the page's sections are `/#features` and so on, not `#features`: this footer is also drawn by the legal pages, where a bare hash would go nowhere.
//   - CONTACT in @/lib/site: a missing number or address draws no link at all, never a dead one. "© Restonu" has no year or range (none is invented).
//   - The ghost is decoration: aria-hidden, no selection, no pointer events, one line sized from the footer's own width (footer.module.css), cropped at the bottom.
//   - The Halka switch is the shell's (the hero places one under the CTA pair; SiteShell's own footer holds another when it is left on): none is added here.
//
// `<footer>` is the page's contentinfo landmark: place this component once, after `</main>` (the legal pages draw it themselves).

export function Footer() {
  const whatsapp = whatsappHref(whatsappPrefill());
  const tel = telHref();
  const hasContact = Boolean(whatsapp || (tel && CONTACT.phone) || CONTACT.email);

  return (
    <footer className={styles.footer} data-testid="site-footer">
      <div className={`${layout.wrap} ${styles.inner}`}>
        <div className={styles.brand}>
          <Image className={styles.logo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="113px" />
          <p className={`t-body ${styles.tagline}`}>{COPY.hero.headline}</p>
        </div>

        <div className={styles.cols}>
          <nav className={styles.col} aria-label={FOOTER_NEW.menuLabel}>
            <p className={`t-small ${styles.colHead}`}>{NAV_COPY.menu}</p>
            <ul className={styles.menu}>
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <Link href={`/${link.href}`} className={`t-body ${styles.link}`}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.col}>
            <p className={`t-small ${styles.colHead}`}>{FOOTER_NEW.forWhom}</p>
            <ul className={styles.facts}>
              <li className="t-body">{COPY.plans.facts[0]}</li>
              <li className="t-body">{COPY.plans.facts[1]}</li>
            </ul>
          </div>

          {hasContact ? (
            <div className={styles.col}>
              <p className={`t-small ${styles.colHead}`}>{FOOTER_NEW.reach}</p>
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
            </div>
          ) : null}
        </div>

        <div className={styles.base}>
          <p className={`t-small ${styles.rights}`}>{FOOTER_COPY.rights}</p>
          <nav aria-label={FOOTER_COPY.navLabel}>
            <Link href="/privacy" className={`t-body ${styles.link}`}>
              {FOOTER_COPY.privacy}
            </Link>
          </nav>
        </div>
      </div>

      <div className={styles.ghostBox} aria-hidden="true">
        <span className={styles.ghost}>Restonu</span>
      </div>
    </footer>
  );
}
