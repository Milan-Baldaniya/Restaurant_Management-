'use client';

import React from 'react';
import { EntNavigationRail, EntNavigationBar, EntNavigationDrawer } from '../navigation/EntNavigationRail';
import { useWindowSizeClass } from './EntGrid';

// DESIGN.md §1.6.4 / §3.15 — one navigation model, three presentations, chosen by window size class.
// compact -> bottom bar, medium/expanded -> rail, large/extra-large -> docked drawer.
//
// NOTE ON THE THRESHOLD: this system's own component contracts put the docked drawer at large and
// above, with the rail serving medium AND expanded. A brief asking for the drawer at expanded (840)
// is a different, defensible reading of M3, so `drawerFrom` exposes the choice rather than burying
// it — set drawerFrom="expanded" to switch. The default follows the documented contract.
export function EntAdaptiveNavigation({
  items = [], sections, value, onChange, drawerFrom = 'large', brand, fab, sx, ...rest
}) {
  const cls = useWindowSizeClass();
  const rank = { compact: 0, medium: 1, expanded: 2, large: 3, xlarge: 4 };
  const drawerAt = rank[drawerFrom] == null ? rank.large : rank[drawerFrom];
  const here = rank[cls];

  if (here === 0) return <EntNavigationBar items={items} value={value} onChange={onChange} sx={sx} {...rest} />;
  if (here >= drawerAt) {
    const secs = sections && sections.length ? sections : [{ items: items }];
    return <EntNavigationDrawer sections={secs} value={value} onChange={onChange} brand={brand} sx={sx} {...rest} />;
  }
  return <EntNavigationRail items={items} value={value} onChange={onChange} expanded={here >= 2} fab={fab} sx={sx} {...rest} />;
}
