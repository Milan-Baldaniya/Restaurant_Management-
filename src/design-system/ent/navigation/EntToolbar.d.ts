import * as React from 'react';

/** Built on MUI Toolbar in a Paper. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Toolbar — actions for the content region beneath it, distinct from the app bar's page identity (DESIGN.md §3.24).
 * Group actions by function with vertical dividers; most frequent action at the inline start; max 6 visible.
 * Never duplicates app bar actions and never carries page navigation.
 */
export interface EntToolbarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Required — names the region it controls, e.g. "Invoice table actions". */
  label: string;
  /** Floating variant: pill shape, surface-container, elevation 3, bottom-centre in compact windows. */
  floating?: boolean;
  /** Sticky-over-content state: surface-container + elevation 2. */
  stuck?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntToolbar(props: EntToolbarProps): JSX.Element;
