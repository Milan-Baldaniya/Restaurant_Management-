import * as React from 'react';

/** Built on MUI Fab. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Floating action button — the screen's single most common constructive action (DESIGN.md §3.4.6).
 * One FAB per screen; never destructive. Bottom-end, 16 dp from the edges, 16 dp above a bottom app bar.
 */
export interface EntFabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  /** Required accessible name; the tooltip repeats it. */
  label: string;
  size?: 'default' | 'medium' | 'large';
  /** Container fills are the enterprise default; solid fills only where the FAB must outrank a busy background. */
  color?: 'primary-container' | 'secondary-container' | 'tertiary-container' | 'primary' | 'secondary' | 'tertiary';
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntFab(props: EntFabProps): JSX.Element;

/** Extended FAB — a FAB with a visible label (DESIGN.md §3.4.4). Collapses to a plain FAB on scroll in compact windows only. */
export interface EntExtendedFabProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: string;
  size?: 'small' | 'medium' | 'large';
  color?: EntFabProps['color'];
}
export declare function EntExtendedFab(props: EntExtendedFabProps): JSX.Element;

/** FAB menu — a FAB that expands into 3-6 labelled action rows (DESIGN.md §3.4.5). */
export interface EntFabMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  actions: Array<{ value: string; label: string; icon?: string }>;
  color?: EntFabProps['color'];
  label?: string;
}
export declare function EntFabMenu(props: EntFabMenuProps): JSX.Element;
