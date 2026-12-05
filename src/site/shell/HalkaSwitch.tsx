'use client';

import * as React from 'react';
import { COPY } from '@/site/copy/hinglish';
import { isStaticTier, setMotionTier, subscribeMotion } from './motionMode';
import styles from './shell.module.css';

// "Halka mode (animation kam)": the one switch for motion and haptics (design-system-site.md D4.45). A button with role="switch", 44 px high.
// Its state is DERIVED from <html data-motion>, never kept in the component, so it cannot claim what the system will not honour; its handler writes
// the attribute synchronously and then gets out of the way. It has NO feedback of its own (interaction-lessons 11): no jelly, no press dim, no
// transition: the tier a tap switches is already in place for everything that reads it afterwards, and a control that animated its own tap would
// show the old tier. The state is carried by position and fill (thumb right, ink track) as well as by aria-checked.
//
// The phone's menu sheet carries one too (`testId="nav-halka-switch"`, so the page's own keeps `halka-switch` alone). SiteShell renders one in its footer. D4.45 wants one on the first screen, in the hero block under the CTA pair: the hero builder places another
// <HalkaSwitch /> there (both stay in step) and passes halka="none" to <SiteShell>.

export function HalkaSwitch({ testId = 'halka-switch' }: { testId?: string } = {}) {
  const on = React.useSyncExternalStore(subscribeMotion, isStaticTier, () => false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={styles.halka}
      data-testid={testId}
      onClick={() => setMotionTier(isStaticTier() ? 'full' : 'static')}
    >
      <span className={styles.halkaTrack} aria-hidden="true">
        <span className={styles.halkaThumb} />
      </span>
      <span>{COPY.micro.halka}</span>
    </button>
  );
}
