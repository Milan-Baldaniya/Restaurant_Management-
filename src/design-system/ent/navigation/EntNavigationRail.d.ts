import * as React from 'react';

/** Built on MUI List / ListItemButton / BottomNavigation / Drawer. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

export interface EntNavItem {
  value: string;
  label: string;
  /** Material Symbols glyph; renders FILL 1 when active. */
  icon: string;
  href?: string;
  /** true = dot badge, number = count. Fold the count into the item's accessible name. */
  badge?: boolean | number | string;
}

/**
 * Navigation rail — the default navigation for medium and expanded windows (DESIGN.md §3.15.3).
 * 3-6 destinations, never actions. Active state = indicator + FILL 1 + label weight.
 */
export interface EntNavigationRailProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: EntNavItem[];
  value?: string;
  onChange?: (value: string) => void;
  /** 220 dp expanded form. */
  expanded?: boolean;
  /** top is the enterprise default. */
  alignment?: 'top' | 'middle';
  /** Optional 56 dp FAB slot at the top of the rail. */
  fab?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntNavigationRail(props: EntNavigationRailProps): JSX.Element;

/** Navigation bar — compact windows only, 3-5 destinations, labels always visible (DESIGN.md §3.15.1). */
export interface EntNavigationBarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  items: EntNavItem[];
  value?: string;
  onChange?: (value: string) => void;
}
export declare function EntNavigationBar(props: EntNavigationBarProps): JSX.Element;

/** Navigation drawer — 360 dp. Standard (docked) at large/extra-large; modal when invoked from a rail or app bar. */
export interface EntNavigationDrawerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  sections: Array<{ headline?: string; items: EntNavItem[] }>;
  value?: string;
  onChange?: (value: string) => void;
  modal?: boolean;
  onClose?: () => void;
  /** Branding slot above the first group — a wordmark or product name, never a second navigation row. */
  brand?: React.ReactNode;
}
export declare function EntNavigationDrawer(props: EntNavigationDrawerProps): JSX.Element;
