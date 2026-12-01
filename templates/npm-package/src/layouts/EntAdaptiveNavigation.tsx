import * as React from 'react';
import { EntNavigationRail, EntNavigationBar, EntNavigationDrawer } from '../components/EntNavigationRail';
import { useWindowSizeClass } from './EntGrid';
import type { EntNavItem } from '../components/EntNavigationRail';
import type { EntWindowSizeClass } from './EntGrid';


/**
 * One navigation model, three presentations, chosen by window size class (DESIGN.md §1.6.4).
 * compact -> bottom bar · medium/expanded -> rail · large and above -> docked drawer.
 * Every presentation marks the active destination with aria-current="page", never aria-selected.
 */
export interface EntAdaptiveNavigationProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: EntNavItem[];
  /** Grouped destinations for the drawer. Falls back to a single unheadlined group built from `items`. */
  sections?: Array<{ headline?: string; items: EntNavItem[] }>;
  value?: string;
  onChange?: (value: string) => void;
  /** Size class at which the docked drawer replaces the rail. Defaults to "large". */
  drawerFrom?: EntWindowSizeClass;
  /** Branding slot, drawer only. */
  brand?: React.ReactNode;
  /** FAB slot, rail only. */
  fab?: React.ReactNode;
  sx?: any;
}

// DESIGN.md §1.6.4 / §3.15 — one navigation model, three presentations, chosen by window size class.
// compact -> bottom bar, medium/expanded -> rail, large/extra-large -> docked drawer.
//
// NOTE ON THE THRESHOLD: this system's own component contracts put the docked drawer at large and
// above, with the rail serving medium AND expanded. A brief asking for the drawer at expanded (840)
// is a different, defensible reading of M3, so `drawerFrom` exposes the choice rather than burying
// it — set drawerFrom="expanded" to switch. The default follows the documented contract.
export function EntAdaptiveNavigation({
  items = [], sections, value, onChange, drawerFrom = 'large', brand, fab, sx, ...rest
}: EntAdaptiveNavigationProps) {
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
