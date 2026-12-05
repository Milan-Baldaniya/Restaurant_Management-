'use client';

import * as React from 'react';
import Image from 'next/image';
import { COPY } from '@/site/copy/hinglish';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { CtaProvider } from '@/site/cta/CtaProvider';
import { HalkaSwitch } from './HalkaSwitch';
import { watchMotionPreference } from './motionMode';
import { Tracker } from './Tracker';
import { useTracker } from './useTracker';
import styles from './shell.module.css';

// =====================================================================================================================================================
// SiteShell: the fixed frame of the page at "/" (docs/website/design/design-system-site.md sections 5 and 6, D4.30 to D4.37, D4.45).
//
//   <SiteShell>                       owns the page's ONE <CtaProvider> (the call-back dialog): do not add another above the page's buttons.
//     <main id="main"> S1 ... S6 </main>
//   </SiteShell>
//
// WHAT THE SHELL DRAWS
//   - the skip link "Story chhodo, seedha baat karo": the first element in the DOM, visible on focus, goes to #cta;
//   - a fixed top bar (52 px, 64 from 768, 72 from 1024): the Restonu logo (an image, not a link), the order tracker as a `rail` from 768 px, and the
//     persistent CTA (the real <CtaButtons size="small" compact>: WhatsApp alone below 1280 px, both buttons from 1280);
//   - below 768 px the same tracker as a thumb `dock` fixed to the bottom (56 px + the safe area), with the CTA left in the top bar;
//   - a footer with the "Halka mode (animation kam)" switch (halka="none" leaves it out: put <HalkaSwitch /> in the hero under the CTA pair instead,
//     which is where D4.45 wants it, on the first screen);
//   - it renders no heading: the page has ONE <h1> (the hero's), then h2 for S2 to S6, h3 for the problem titles and the five chapter words.
//
// WHAT THE SECTION BUILDERS SET (plain attributes and ids; the shell looks them up, nothing is imported)
//   id="cta" and tabindex="-1"        the S6 wrapper: the skip link's target (tabindex so focus lands there, not only the scroll).
//   data-chapter="scan|order|kitchen|serve|bill"   the five S4 chapter wrappers, in order, in the flow. Use <TrackerSection id="scan"> (it sets
//                                     BOTH id and data-chapter; the tracker's links go to #scan ... #bill). The one that sits in a 5 % band at 40 to
//                                     45 % of the viewport is current; they must tile S4's scroll range, and their top / bottom edges also give
//                                     the range of the tracker's fill (--s4-start / --s4-end, written on <html>).
//   data-tracker-start                the S4 heading (the lead "Table 7 ka ek order, QR se bill tak"): the tracker appears when it reaches 80 % of the
//                                     viewport and stays through S5 and S6; scrolling back above S4 hides it. Without it the first chapter is used.
//   data-cta-pair                     set BY <CtaButtons> ITSELF on every non-compact pair (the hero's and S6's). The bar's CTA slides away while one is
//                                     10 % or more visible and comes back when none is. Nothing to do; just do not hide a pair with display:none.
//   (elements added after the first render, e.g. a lazily mounted stage, are picked up by a MutationObserver.)
//
// WHAT THE SHELL GIVES BACK
//   --bar-h (52 / 64 / 72 px) and --dock-h (56 px) in tokens.css, for sticky offsets; <div class=page> already pads the page by them. Bars are z-index 30,
//   the skip link 40. html { scroll-padding } keeps a jumped-to element out from under the bars. The tracker is hidden (visibility) until S4.
//   Test ids: skip-link, site-bar, bar-cta-slot, bar-cta-whatsapp, bar-cta-callback (the page's own pair keeps cta-whatsapp / cta-callback),
//   tracker-rail, tracker-dock, tracker-rail-scan ... tracker-dock-bill, halka-switch.
//
// MOTION. The tier is <html data-motion="full|static"> (set before first paint by MOTION_BOOT_SCRIPT in the layout; src/site/shell/motionMode.ts).
// Static = the visitor's Halka switch, the phone's reduced-motion setting, or no script: discrete tracker states, no fill animation, no slide, no tick.
// =====================================================================================================================================================

export interface SiteShellProps {
  children: React.ReactNode;
  /** Where the Halka switch lives: `footer` (default) or `none` (the page places <HalkaSwitch /> itself, e.g. in the hero). */
  halka?: 'footer' | 'none';
  /**
   * The WhatsApp number the bar's CTA and the dialog's fallback use instead of the company's (CONTACT in @/lib/site), for a page that previews one
   * before the real number exists. `null` draws no WhatsApp button. Left out, the company's number is used.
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
        <Image className={styles.logo} src="/brand/restonu-logo.png" alt="Restonu" width={1200} height={424} sizes="(min-width: 1024px) 91px, 79px" priority />
        <Tracker variant="rail" states={tracker.states} shown={tracker.shown} progress={tracker.progress} onJump={tracker.markJump} />
        <div className={`${styles.barCta} ${styles.presence}`} data-shown={tracker.barCtaShown ? 'true' : 'false'} data-testid="bar-cta-slot">
          <CtaButtons size="small" compact number={whatsappNumber} />
        </div>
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
