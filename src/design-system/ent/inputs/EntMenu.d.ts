import * as React from 'react';

/** Built on MUI Menu / MenuList. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Menu — a temporary surface listing choices, anchored to the control that opened it (DESIGN.md §3.14).
 * Order items by frequency, group with dividers, ~8 items before grouping. Destructive items last,
 * separated by a divider and coloured error. Never form controls inside a menu.
 */
export interface EntMenuItem {
  value?: string;
  /** Text, or a node when the label needs its own font (a language written in its own script). */
  label?: React.ReactNode;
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
  /** `menuitemradio` for a one-of-many choice (with `checked`); every other row is a plain `menuitem`. */
  role?: 'menuitem' | 'menuitemradio';
  checked?: boolean;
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
