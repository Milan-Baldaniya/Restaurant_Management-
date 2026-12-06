'use client';

import * as React from 'react';
import Image from 'next/image';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { MobileMenu } from './MobileMenu';
import { NAV_COPY, NAV_LINKS } from './nav';
import { useActiveSection } from './useActiveSection';
import shell from './shell.module.css';
import styles from './nav.module.css';

// The top navigation (docs/website/design/design-system-site.md section 5): it draws the INSIDE of the fixed bar, in this order, which is also the
// tab order: the logo (a link to the top), the five section links from 768 px, the persistent WhatsApp / call-back buttons, and below 768 px the
// Menu button with its sheet (MobileMenu). The bar itself, the order tracker's strip and the dock belong to SiteShell.
//
//   - A link is a plain <a href="#id"> (the browser jumps; smooth only in the full tier, by the page's scroll-behavior). The one whose section
//     is being read has aria-current="true" and a 2 px ink underline (useActiveSection): the state is never colour alone.
//   - The buttons are the real <CtaButtons compact> (test ids bar-cta-whatsapp / bar-cta-callback) and are always on screen: they no longer slide
//     away while the hero's own pair is in view. Below 768 px the WhatsApp one is a 44 px glyph (label kept for assistive technology).
//   - The Menu button (aria-expanded, aria-controls="nav-sheet") opens a native modal <dialog>; from 768 px the sheet is closed for good.

export interface SiteNavProps {
  /** A link was used: an anchor jump begins (see useTracker.markJump). */
  onJump: () => void;
  /** Passed to the bar's CtaButtons (see CtaButtonsProps.number); left out, the `?wa=` preview or the company's number is used. */
  whatsappNumber?: string | null;
}

function MenuGlyph() {
  return (
    <svg className={styles.menuIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 8h16M4 16h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SiteNav({ onJump, whatsappNumber }: SiteNavProps) {
  const active = useActiveSection();
  const [open, setOpen] = React.useState(false);
  const sheetRef = React.useRef<HTMLDialogElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const openSheet = () => {
    const sheet = sheetRef.current;
    if (!sheet || sheet.open) return;
    sheet.showModal();
    setOpen(true);
  };

  const onClosed = React.useCallback(() => {
    setOpen(false);
    // The browser gives focus back by itself where it can; this makes it certain (Safari).
    buttonRef.current?.focus({ preventScroll: true });
  }, []);

  // A phone turned sideways or a window widened past 768 px: the sheet has no place any more.
  React.useEffect(() => {
    const query = window.matchMedia('(min-width: 768px)');
    const onChange = () => {
      if (query.matches && sheetRef.current?.open) sheetRef.current.close();
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return (
    <>
      <a href="#top" className={shell.logoLink} onClick={onJump} data-testid="nav-logo">
        <Image className={shell.logo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="(min-width: 1024px) 125px, (min-width: 768px) 85px, 102px" priority />
      </a>

      <nav className={styles.nav} aria-label={NAV_COPY.menu} data-testid="nav-links">
        <ul className={styles.list} role="list">
          {NAV_LINKS.map((link) => (
            <li key={link.id}>
              <a
                href={link.href}
                className={styles.link}
                aria-current={active === link.id ? 'true' : undefined}
                data-testid={`nav-link-${link.id}`}
                onClick={onJump}
              >
                <span className={styles.linkLabel}>{link.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className={shell.barCta} data-testid="bar-cta-slot">
        <CtaButtons size="small" compact number={whatsappNumber} />
      </div>

      <button
        ref={buttonRef}
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls="nav-sheet"
        aria-haspopup="dialog"
        onClick={openSheet}
        data-testid="nav-menu-button"
      >
        <MenuGlyph />
        <span>{NAV_COPY.menu}</span>
      </button>

      <MobileMenu dialogRef={sheetRef} onClosed={onClosed} active={active} onJump={onJump} whatsappNumber={whatsappNumber} />
    </>
  );
}
