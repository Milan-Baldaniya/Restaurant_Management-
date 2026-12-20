'use client';

import * as React from 'react';
import { CtaButtons } from '@/site/cta/CtaButtons';
import styles from './shell.module.css';

const LINKS = [
  ['Yeh kaise chalta hai', '#faces'],
  ['Kya milta hai', '#features'],
  ['Screens dekhiye', '#screens'],
  ['Free ya Pro', '#plans'],
  ['Sawaal aur jawaab', '#faq'],
] as const;

export function MobileMenu({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.mobileMenuButton}
        aria-expanded={open}
        aria-controls="mobile-site-menu"
        data-testid="nav-menu-button"
        onClick={() => setOpen((value) => !value)}
      >
        <span>Menu</span>
        <span className={styles.menuGlyph} aria-hidden="true"><i /><i /></span>
      </button>

      {open ? (
        <div className={styles.menuOverlay} data-testid="nav-sheet" onClick={close}>
          <div
            id="mobile-site-menu"
            className={styles.menuSheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-site-menu-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.menuSheetTop}>
              <div>
                <span className={styles.menuKicker}>Restonu</span>
                <h2 id="mobile-site-menu-title">Pura restaurant, ek flow</h2>
              </div>
              <button type="button" className={styles.menuClose} onClick={close} aria-label="Menu band kijiye">Band</button>
            </div>
            <nav aria-label="Site sections" className={styles.menuLinks} data-testid="nav-links">
              {LINKS.map(([label, href], index) => (
                <a key={href} href={href} onClick={close}>
                  <span className={styles.menuIndex}>{String(index + 1).padStart(2, '0')}</span>
                  <span>{label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </nav>
            <div className={styles.menuActions}>
              <CtaButtons number={whatsappNumber} size="small" tracked={false} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
