import * as React from 'react';

/** Built on MUI Menu / MenuList. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Menu — a temporary surface listing choices, anchored to the control that opened it (DESIGN.md §3.14).
 * Order items by frequency, group with dividers, ~8 items before grouping. Destructive items last,
 * separated by a divider and coloured error. Never form controls inside a menu.
 */
export interface EntMenuItem {
  value?: string;
  label?: string;
  icon?: string;
  /** Trailing keyboard shortcut text. */
  shortcut?: string;
  disabled?: boolean;
  /** A row that only tells something (who is signed in, which plan): not an action, but read at full strength instead of faded like a disabled one. */
  info?: boolean;
  destructive?: boolean;
  submenu?: boolean;
  /** Renders a 1 dp outline-variant divider with 8 dp vertical margins. */
  divider?: boolean;
}
export interface EntMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  items: EntMenuItem[];
  /** Marks the selected item with secondary-container. */
  value?: string;
  onSelect?: (value: string) => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntMenu(props: EntMenuProps): JSX.Element;
