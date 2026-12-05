'use client';

import * as React from 'react';
import Image from 'next/image';
import { COPY } from '@/site/copy/hinglish';
import { CTA_COPY } from '@/site/cta/copy';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { HalkaSwitch } from './HalkaSwitch';
import { NAV_COPY, NAV_LINKS, type NavLink } from './nav';
import styles from './nav.module.css';

// The phone's menu (below 768 px): a full-width sheet in a native <dialog> opened with showModal(), so the browser traps focus, closes on Escape,
// gives focus back to the Menu button and makes the page behind inert. It holds the five links in large Imbue type, the two call-to-action
// buttons full width (the same real <CtaButtons>, not counted as one of the page's in-page pairs: `tracked={false}`), the Halka switch and the
// approved AI line. A link closes the sheet and the browser does the jump (smooth in the full tier, instant otherwise: the page's own scroll-behavior).
// It is drawn in the page's HTML (closed, so display:none) and only the Menu button opens it; from 768 px it is closed for good (SiteNav).

function Arrow() {
  return (
    <svg className={styles.arrow} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg className={styles.menuIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export interface MobileMenuProps {
  /** The <dialog>, so the Menu button can open it. */
  dialogRef: React.RefObject<HTMLDialogElement>;
  /** The sheet closed, by any means (a link, the close button, Escape): the state and the focus are the parent's. */
  onClosed: () => void;
  active: NavLink['id'] | null;
  /** A link was used: an anchor jump begins (the order tracker's chapters it passes get no tick). */
  onJump: () => void;
  whatsappNumber?: string | null;
}

export function MobileMenu({ dialogRef, onClosed, active, onJump, whatsappNumber }: MobileMenuProps) {
  const close = () => dialogRef.current?.close();
  return (
    <dialog ref={dialogRef} id="nav-sheet" className={styles.sheet} aria-label={NAV_COPY.menu} data-testid="nav-sheet" onClose={onClosed}>
      <div className={styles.sheetInner}>
        <div className={styles.sheetHead}>
          <Image className={styles.sheetLogo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="79px" />
          <button type="button" className={styles.closeButton} onClick={close} data-testid="nav-sheet-close">
            <CloseGlyph />
            <span>{CTA_COPY.close}</span>
          </button>
        </div>

        <nav className={styles.sheetNav} aria-label={NAV_COPY.menu}>
          <ol className={styles.sheetList} role="list">
            {NAV_LINKS.map((link, index) => (
              <li key={link.id} className={styles.sheetItem} style={{ '--i': index } as React.CSSProperties}>
                <a
                  href={link.href}
                  className={styles.sheetLink}
                  aria-current={active === link.id ? 'true' : undefined}
                  data-testid={`nav-sheet-link-${link.id}`}
                  onClick={() => {
                    onJump();
                    close();
                  }}
                >
                  <span className={`t-headline ${styles.sheetLabel}`}>{link.label}</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className={styles.sheetFoot}>
          <CtaButtons size="large" number={whatsappNumber} testIdPrefix="nav-sheet-cta" tracked={false} className={styles.sheetCta} />
          <HalkaSwitch testId="nav-halka-switch" />
          <p className={`t-small ${styles.sheetNote}`}>{COPY.micro.ai}</p>
        </div>
      </div>
    </dialog>
  );
}
