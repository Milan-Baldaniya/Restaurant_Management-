'use client';

import * as React from 'react';
import { COPY } from '@/site/copy/hinglish';
import { CtaProvider } from '@/site/cta/CtaProvider';
import { HalkaSwitch } from './HalkaSwitch';
import { watchMotionPreference } from './motionMode';
import { SiteNav } from './SiteNav';
import { SmoothScroll } from './SmoothScroll';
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
//   - a fixed top bar (52 px, 64 from 768, 72 from 1024, = --bar-row-h) with the real navigation (SiteNav.tsx): the Restonu logo (a link to the top),
//     from 768 px the five section links "Features, Screens, Kaise kaam karta hai, Plans, FAQ" (anchors #features #screens #scan #plans #faq; the one
//     in view has aria-current="true" and a 2 px ink underline), and the persistent CTA (the real <CtaButtons size="small" compact>: WhatsApp alone
//     below 1280 px, both buttons from 1280; ALWAYS on screen, it no longer slides away while the hero's pair is visible). Below 768 px the bar is the
//     logo, a 44 px WhatsApp glyph and a "Menu" button that opens a full-width native-<dialog> sheet (MobileMenu.tsx): the five links in large Imbue
//     type, the two CTA buttons full width, the Halka switch and the AI line; Escape closes it, focus returns to the button, the page is inert;
//   - the order tracker (Scan ... Bill) as a slim 45 px `rail` strip fixed directly UNDER the bar from 768 px (it never meets the links), appearing
//     from S4 on as before; below 768 px it is the thumb `dock` fixed to the bottom (56 px + the safe area);
//   - a footer with the "Halka mode (animation kam)" switch (halka="none" leaves it out: put <HalkaSwitch /> in the hero under the CTA pair instead,
//     which is where D4.45 wants it, on the first screen);
//   - it renders no heading: the page has ONE <h1> (the hero's), then h2 for S2 to S6, h3 for the problem titles and the five chapter words.
//
// WHAT THE SECTION BUILDERS SET (plain attributes and ids; the shell looks them up, nothing is imported)
//   id="features", id="screens"       the wrappers of those two sections: the nav's first two links go to them (and light up while one is read).
//                                     id="plans" and id="faq" are already on Plans and Faq; "Kaise kaam karta hai" goes to #scan, the first chapter.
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
//   In tokens.css: --bar-row-h (the bar itself: 52 / 64 / 72 px), --strip-h (the tracker's strip, its hairline included: 0 below 768, 45 from 768),
//   --bar-h = both (what a pinned stage or a sticky offset must clear: 52 / 109 / 117) and --dock-h (56 px). <div class=page> pads the page by --bar-row-h only (the strip
//   overlays the page from S4 on). Bars are z-index 30, the skip link 40. html { scroll-padding-top } is --bar-h + 16 px, so a jumped-to or focused
//   element stays clear of the bar AND the strip. The tracker is hidden (visibility) until S4.
//   Test ids: skip-link, site-bar, nav-logo, nav-links, nav-link-features|screens|scan|plans|faq, nav-menu-button, nav-sheet, nav-sheet-close,
//   nav-sheet-link-<id>, nav-sheet-cta-whatsapp, nav-sheet-cta-callback, nav-halka-switch (the sheet's own switch), bar-cta-slot, bar-cta-whatsapp,
//   bar-cta-callback (the page's own pair keeps cta-whatsapp / cta-callback), tracker-rail, tracker-dock, tracker-rail-scan ... tracker-dock-bill,
//   halka-switch (the footer's or the hero's).
//
// PREVIEWING THE WHATSAPP NUMBER. Without NEXT_PUBLIC_CONTACT_WHATSAPP no WhatsApp button is drawn. Open the page with `?wa=91XXXXXXXXXX` and every
// WhatsApp button (bar, sheet, hero, closing, the call-back dialog's fallback) uses that number in that tab (src/site/cta/preview.ts); an explicit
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
   * The WhatsApp number the bar's CTA and the dialog's fallback use instead of the company's (CONTACT in @/lib/site), for a page that previews one
   * before the real number exists. `null` draws no WhatsApp button. Left out, the company's number is used.
   */
  whatsappNumber?: string | null;
}

export function SiteShell({ children, halka = 'none', whatsappNumber }: SiteShellProps) {
  const tracker = useTracker();

  // The visitor's choice in another tab, and the phone's setting while the visitor has made no choice.
  React.useEffect(() => watchMotionPreference(), []);

  return (
    <CtaProvider whatsappNumber={whatsappNumber}>
      <a href="#cta" className={styles.skip} data-testid="skip-link" onClick={tracker.markJump}>
        {COPY.micro.skip}
      </a>

      <header className={styles.bar} data-testid="site-bar">
        <SmoothScroll />
        <SiteNav onJump={tracker.markJump} whatsappNumber={whatsappNumber} />
        <Tracker variant="rail" states={tracker.states} shown={tracker.shown} progress={tracker.progress} onJump={tracker.markJump} />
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
