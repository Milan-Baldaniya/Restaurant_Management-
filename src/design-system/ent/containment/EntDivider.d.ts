import * as React from 'react';

/** Built on MUI Divider. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Divider — 1 dp outline-variant, used only where whitespace alone fails to communicate grouping (DESIGN.md §3.11).
 * Never between every list item. Never combined with a colour change or elevation on the same boundary.
 */
export interface EntDividerProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical';
  /** inset = 16 dp start inset (aligns with list text); middle = 16 dp both sides. */
  variant?: 'full-width' | 'inset' | 'middle';
  /** true when it genuinely separates groups — renders role="separator" instead of being hidden. */
  semantic?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntDivider(props: EntDividerProps): JSX.Element;
