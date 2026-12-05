'use client';

import * as React from 'react';
import type { HapticName } from '@/lib/haptics';
import { CounterStage } from '@/site/counter/CounterStage';
import { StaticPair } from '@/site/counter/StaticPair';
import { CTA_HEADING, SKIP_LINK } from '@/site/counter/copy';
import { CtaButtons } from '@/site/cta/CtaButtons';
import { CtaProvider } from '@/site/cta/CtaProvider';
import { DevOverlay, type Probe } from './DevOverlay';
import styles from './lab.module.css';

// DELETE BEFORE LAUNCH (with /lab/jelly and /lab/cta). The hidden lab for spike S2, "Counter saaf" (docs/website/design/storyboard-counter-saaf.md):
// the owner scrolls it on his phone to FEEL the stage before any AI art exists. Three tiers, as everywhere on the site:
//   - the live stage: a tall section with one sticky stage driven by the native scroll position (no scroll-jacking, no wheel handler);
//   - the static tier: `html[data-motion='static']` (the "Halka mode" switch below writes it, anyone else may too) and the phone's
//     prefers-reduced-motion setting give the same static pair (the full counter and the cleared counter, one caption per object), and stop
//     every motion and every haptic;
//   - without the script, everything simply flows (the server markup is the same stage with nothing hidden).
// The attribute is the single source of truth for the tier: the page only reads it (and writes it for reduced motion and for the switch).

const subscribeReducedMotion = (notify: () => void) => {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const subscribeMotionAttribute = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => observer.disconnect();
};
const readMotionAttribute = () => document.documentElement.dataset.motion === 'static';

// The device setting and the attribute are read after hydration, so the server markup and the first client render are the same.
const never = () => false;

export default function CounterLab() {
  const reduced = React.useSyncExternalStore(subscribeReducedMotion, readReducedMotion, never);
  const forced = React.useSyncExternalStore(subscribeMotionAttribute, readMotionAttribute, never);
  const staticTier = reduced || forced;
  const probe = React.useRef<Probe>({ p: 0, haptic: '', count: 0 });

  // Reduced motion is a static tier of its own: say so on <html>, where every Jelly and the haptics look for it.
  React.useEffect(() => {
    if (!reduced) return;
    const html = document.documentElement;
    html.dataset.motion = 'static';
    return () => {
      delete html.dataset.motion;
    };
  }, [reduced]);

  // Leaving the lab leaves nothing behind on <html>.
  React.useEffect(
    () => () => {
      delete document.documentElement.dataset.motion;
    },
    [],
  );

  // Interaction lesson 11: the control that switches the tier must not answer its own tap with motion. React runs the click handler before any
  // effect, so the attribute is written here, synchronously; the switch itself has no transition and no haptic of its own.
  const onToggle = () => {
    const html = document.documentElement;
    if (html.dataset.motion === 'static') delete html.dataset.motion;
    else html.dataset.motion = 'static';
  };

  const onProgress = React.useCallback((p: number) => {
    probe.current.p = p;
  }, []);
  const onHaptic = React.useCallback((name: HapticName, vibrated: boolean) => {
    probe.current.haptic = `${name} ${vibrated ? 'ok' : 'blocked'}`;
    probe.current.count += 1;
  }, []);

  return (
    <CtaProvider>
      <div className={styles.lab} data-tier={staticTier ? 'static' : 'live'}>
        <a className={styles.skip} href="#cta" lang="hi-Latn">
          {SKIP_LINK}
        </a>
        <main id="main">
          <header className={styles.head} lang="en">
            <p className={styles.kicker}>Test page, not part of the site (spike S2)</p>
            <h1 className={styles.title}>Counter lab</h1>
            <p className={styles.note}>
              One counter, five props, Table 7&apos;s three calls. Scroll slowly with your thumb: the stage is pinned for about five screens and the page is
              scrolled by the browser alone. The art is stand-in on purpose (flat shapes); what to judge is the pacing and the feel.
            </p>
            <p className={styles.note}>
              Tap the page once before you scroll: Chrome keeps vibration off until the page has been touched. The small box in the bottom corner shows the
              frame rate and the scroll progress p. Under 45 fps on a low-end Android is the kill criterion.
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={staticTier}
              disabled={reduced}
              className={styles.toggle}
              onClick={onToggle}
              data-testid="halka-toggle"
            >
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.thumb} />
              </span>
              <span lang="hi-Latn">Halka mode (animation kam)</span>
            </button>
            {reduced ? <p className={styles.note}>Locked on: this phone asks for reduced motion.</p> : null}
          </header>

          {staticTier ? <StaticPair /> : <CounterStage onProgress={onProgress} onHaptic={onHaptic} />}

          <section id="cta" className={styles.cta} aria-labelledby="cta-heading" lang="hi-Latn">
            <h2 id="cta-heading" className={styles.ctaHeading}>
              {CTA_HEADING}
            </h2>
            <CtaButtons />
          </section>
        </main>
        <DevOverlay probe={probe} live={!staticTier} />
      </div>
    </CtaProvider>
  );
}
