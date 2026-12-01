import * as React from 'react';

/** Built on MUI IconButton (+ Badge). MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Icon-only button. Only for icons whose meaning is universal or reinforced by a tooltip (DESIGN.md §3.4.7).
 * "label" is required — it becomes both the accessible name and the tooltip text.
 */
export interface EntIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Material Symbols glyph name. */
  icon: string;
  /** Required accessible name; also rendered as the tooltip. */
  label: string;
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  size?: 'extra-small' | 'small' | 'medium' | 'large';
  /** Horizontal padding axis only — "wide" for a lone toolbar button, "narrow" only in dense tables. */
  width?: 'narrow' | 'default' | 'wide';
  shape?: 'round' | 'square';
  /** Present = toggle button: switches fill axis 0 to 1 and morphs round to square. */
  selected?: boolean;
  /** true = 6 dp dot badge; number/string = large numeric badge. Fold the count into "label" too. */
  badge?: boolean | number | string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntIconButton(props: EntIconButtonProps): JSX.Element;
