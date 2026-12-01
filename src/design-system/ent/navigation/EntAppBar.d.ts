import * as React from 'react';

/** Built on MUI AppBar + Toolbar. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Top app bar — page identity, navigation affordance and page-level actions (DESIGN.md §3.2).
 * One per screen, pinned. Its title is the page h1. Filters, tabs and breadcrumbs belong in the toolbar below it.
 */
export interface EntAppBarProps extends React.HTMLAttributes<HTMLElement> {
  /** small (64 dp) is the default for all enterprise screens; medium/large only where a collapsing title adds value. */
  size?: 'small' | 'medium' | 'large';
  title: React.ReactNode;
  /** Navigation icon button, labelled by function ("Open navigation menu", "Go back"). */
  leading?: React.ReactNode;
  /** Up to 3 trailing actions; overflow the rest into a more_vert menu. Never destructive icon-only actions. */
  actions?: React.ReactNode;
  /** Swaps the container to surface-container — the scroll signal is colour, not shadow. */
  scrolled?: boolean;
  /** Center-aligned profile: small size only, one leading icon, one trailing action. Compact windows. */
  centered?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntAppBar(props: EntAppBarProps): JSX.Element;

/** Bottom app bar — compact windows only. Up to 4 actions plus a FAB (DESIGN.md §3.2). */
export interface EntBottomAppBarProps extends React.HTMLAttributes<HTMLDivElement> {
  actions?: React.ReactNode;
  fab?: React.ReactNode;
}
export declare function EntBottomAppBar(props: EntBottomAppBarProps): JSX.Element;
