import Link from 'next/link';
import { COPY } from '@/site/copy/hinglish';
import { CONTACT } from '@/lib/site';
import { Footer } from './Footer';
import { OWNER_INPUT, type LegalPart } from './legalCopy';
import layout from './layout.module.css';
import styles from './legal.module.css';

// The wrapper of /privacy and /terms: the site's own paper, type and footer, one <h1>, a way back to "/" at the top, the text in sections of h2 and paragraphs
// (a sticky heading column beside them from 1024 px). It is a SERVER component with no script and draws its own <main id="main"> and the footer: the legal pages are
// not wrapped in <SiteShell> (no bar, no tracker, no call-back dialog), so a visitor reads them in peace. The pages that use it set `robots: noindex`.
//
// <LegalPage title lead>
//   <LegalSection id heading> <LegalText parts={[...]} /> <LegalContact /> </LegalSection>
// </LegalPage>
//
// The way back reuses the approved microcopy: "Yeh parchi kahin kho gayi. Wapas chaliye?" gives "Wapas chaliye" (the question mark dropped for a link). NEW as a label.

const NOT_FOUND: string = COPY.micro.notFound;
const CUT = NOT_FOUND.indexOf('. ');
const BACK = (CUT === -1 ? NOT_FOUND : NOT_FOUND.slice(CUT + 2)).replace(/\?$/, '');

export interface LegalPageProps {
  title: string;
  lead: string;
  children: React.ReactNode;
}

export function LegalPage({ title, lead, children }: LegalPageProps) {
  return (
    <>
      <main id="main" className={styles.page} data-testid="legal-page">
        <div className={`${layout.wrap} ${styles.inner}`}>
          <div className={styles.head}>
            <Link href="/" className={`t-body ${styles.back}`} data-testid="legal-back">
              <svg className={styles.arrow} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
              {BACK}
            </Link>
            <h1 className={`t-display ${styles.title}`}>{title}</h1>
            <p className={`t-lead ${styles.lead}`}>{lead}</p>
          </div>
          <div className={styles.sections}>{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export interface LegalSectionProps {
  /** Unique on the page; also the anchor (`/privacy#kitne-din`). */
  id: string;
  heading: string;
  children: React.ReactNode;
}

export function LegalSection({ id, heading, children }: LegalSectionProps) {
  const headingId = `${id}-title`;
  return (
    <section id={id} className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={`t-lead ${styles.heading}`}>
        {heading}
      </h2>
      {children}
    </section>
  );
}

/** One paragraph: text and internal links in order. */
export function LegalText({ parts }: { parts: readonly LegalPart[] }) {
  return (
    <p className={`t-body ${styles.text}`}>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          part
        ) : (
          <Link key={index} href={part.href} className={styles.link}>
            {part.text}
          </Link>
        ),
      )}
    </p>
  );
}

/**
 * Where to write: the OWNER INPUT placeholder in brackets (the company's name, address and email are not known yet) and, when the build has the company's email,
 * a real mailto link under it. Never a dead link: no email set means no link.
 */
export function LegalContact() {
  return (
    <div className={styles.contact}>
      <p className={`t-body ${styles.placeholder}`} data-testid="owner-input">
        {OWNER_INPUT}
      </p>
      {CONTACT.email ? (
        <p className={`t-body ${styles.text}`}>
          <a href={`mailto:${CONTACT.email}`} className={styles.link}>
            {CONTACT.email}
          </a>
        </p>
      ) : null}
    </div>
  );
}
