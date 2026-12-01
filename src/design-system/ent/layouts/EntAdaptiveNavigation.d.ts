import * as React from 'react';
import type { EntNavItem } from '../navigation/EntNavigationRail';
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
export declare function EntAdaptiveNavigation(props: EntAdaptiveNavigationProps): JSX.Element;
