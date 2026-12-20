'use client';

import * as React from 'react';
import { SeasonalBrandImage } from '@/site/SeasonalBrandImage';
import { COPY } from '@/site/copy/hinglish';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { CtaProvider } from '@/site/cta/CtaProvider';
import { HalkaSwitch } from './HalkaSwitch';
import { MobileMenu } from './MobileMenu';
import { watchMotionPreference } from './motionMode';
import { NAV_LINKS } from './nav';
import { Tracker } from './Tracker';
import { useTracker } from './useTracker';
import styles from './shell.module.css';

// =====================================================================================================================================================
// SiteShell: the fixed frame of the page at "/" (docs/website/design/design-system-site.md sections 5 and 6, D4.30 to D4.37, D4.45).
//
//   <SiteShell>                       owns the page's ONE <CtaProvider> (the call-back dialog): do not add another above the page's buttons.
//     <main id="main"> content sections </main>
//   </SiteShell>
//
// WHAT THE SHELL DRAWS
//   - the skip link: the first element in the DOM, visible on focus, goes to #cta;
//   - a fixed top bar (52 px, 64 from 768, 72 from 1024) with the Restonu logo, the V1 order-tracker rail from 768 px, and the persistent CTA;
//     below 768 px the same tracker becomes a bottom dock;
//   - a footer with the "Halka mode (animation kam)" switch (halka="none" leaves it out: put <HalkaSwitch /> in the hero under the CTA pair instead,
//     which is where D4.45 wants it, on the first screen);
//   - it renders no heading: the first content section owns the page's single <h1>.
//
// WHAT THE SECTION BUILDERS SET (plain attributes and ids; the shell looks them up, nothing is imported)
//   id="cta" and tabindex="-1"        the S6 wrapper: the skip link's target (tabindex so focus lands there, not only the scroll).
//   data-chapter="scan|order|kitchen|serve|bill"   the five S4 chapter wrappers, in order, in the flow. Use <TrackerSection id="scan"> (it sets
//                                     BOTH id and data-chapter; the tracker's links go to #scan ... #bill). The one that sits in a 5 % band at 40 to
//                                     45 % of the viewport is current; they must tile S4's scroll range, and their top / bottom edges also give
//                                     the range of the tracker's fill (--s4-start / --s4-end, written on <html>).
//   data-tracker-start                the S4 heading (the lead "Table 7 ka ek order, QR se bill tak"): the tracker appears when it reaches 80 % of the
//                                     viewport and stays through S5 and S6; scrolling back above S4 hides it. Without it the first chapter is used.
//   data-cta-pair                     set BY <CtaButtons> ITSELF on every non-compact pair (the hero's and S6's). The shell still watches them, but
//                                     the bar's CTA no longer hides while one is visible (the owner wants the WhatsApp button in the nav from the first
//                                     screen); nothing to do.
//   (elements added after the first render, e.g. a lazily mounted stage, are picked up by a MutationObserver.)
//
// WHAT THE SHELL GIVES BACK
//   In tokens.css: --bar-h (52 / 64 / 72 px) and --dock-h (56 px) are what a pinned stage or sticky offset must clear. Bars are z-index 30,
//   the skip link 40. html { scroll-padding-top } is --bar-h + 16 px, so a jumped-to or focused element stays clear of the bar. The tracker is hidden
//   (visibility) until S4. Test ids: skip-link, site-bar, bar-cta-slot, bar-cta-whatsapp, bar-cta-callback, tracker-rail, tracker-dock,
//   tracker-rail-scan ... tracker-dock-bill,
//   halka-switch (the footer's or the hero's).
//
// PREVIEWING THE WHATSAPP NUMBER. Without NEXT_PUBLIC_CONTACT_WHATSAPP no WhatsApp button is drawn. Open the page with `?wa=91XXXXXXXXXX` and every
// WhatsApp button (bar, hero, closing, the call-back dialog's fallback) uses that number in that tab (src/site/cta/preview.ts); an explicit
// `whatsappNumber` prop on <SiteShell> still wins.
//
// MOTION. The tier is <html data-motion="full|static"> (set before first paint by MOTION_BOOT_SCRIPT in the layout; src/site/shell/motionMode.ts).
// Static = the visitor's Halka switch, the phone's reduced-motion setting, or no script: discrete tracker states, no fill animation, no slide, no tick.
// =====================================================================================================================================================

export interface SiteShellProps {
  children: React.ReactNode;
  /** Where the Halka switch lives: `footer` (default) or `none` (the page places <HalkaSwitch /> itself, e.g. in the hero). */
  halka?: 'footer' | 'none';
  /**
   * The WhatsApp number the bar's CTA uses instead of the company's (CONTACT in @/lib/site), for a page that previews one before the real number exists.
   * `null` draws no WhatsApp button. Left out, the company's number is used.
   */
  whatsappNumber?: string | null;
}

export function SiteShell({ children, halka = 'footer', whatsappNumber }: SiteShellProps) {
  const tracker = useTracker();

  // The visitor's choice in another tab, and the phone's setting while the visitor has made no choice.
  React.useEffect(() => watchMotionPreference(), []);

  return (
    <CtaProvider whatsappNumber={whatsappNumber}>
      <a href="#cta" className={styles.skip} data-testid="skip-link" onClick={tracker.markJump}>
        {COPY.micro.skip}
      </a>

      <header className={styles.bar} data-testid="site-bar">
        <SeasonalBrandImage className={styles.logo} alt="Restonu" sizes="(min-width: 1024px) 91px, 79px" priority />
        <nav className={styles.desktopNav} aria-label="Main navigation" data-testid="desktop-nav">
          {NAV_LINKS.map((link) => (
            <a key={link.id} href={link.href}>{link.label}</a>
          ))}
        </nav>
        <Tracker variant="rail" states={tracker.states} shown={tracker.shown} progress={tracker.progress} onJump={tracker.markJump} />
        <div className={`${styles.barCta} ${styles.presence}`} data-shown={tracker.barCtaShown ? 'true' : 'false'} data-testid="bar-cta-slot">
          <CtaButtons size="small" compact number={whatsappNumber} />
        </div>
        <MobileMenu whatsappNumber={whatsappNumber} />
        <Tracker variant="dock" states={tracker.states} shown={tracker.shown} progress={tracker.progress} onJump={tracker.markJump} />
      </header>

      <div className={styles.page}>
        {children}
        {halka === 'footer' ? (
          <footer className={styles.footer}>
            <HalkaSwitch />
          </footer>
        ) : null}
      </div>
    </CtaProvider>
  );
}
