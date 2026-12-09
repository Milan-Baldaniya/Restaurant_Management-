import * as React from 'react';

/**
 * Material Symbols Rounded glyph — the system icon family (DESIGN.md §2.3).
 * Intentional addition to the M3 kit inventory: one wrapper that pins the family, the default axes
 * (weight 400 / grade 0 / optical size 24 / fill 0) and the accessibility contract.
 */
export interface EntIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Material Symbols glyph name, snake_case (e.g. "calendar_month"). */
  name: string;
  /** 20 dense/inline - 24 default - 40 feature - 48 empty state. */
  size?: 20 | 24 | 40 | 48 | number;
  /** Fill axis. 0 = unselected, 1 = selected/active — the non-colour selection cue. */
  fill?: 0 | 1;
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700;
  grade?: -25 | 0 | 200;
  /** The thin line face (weight 300, never filled) for the guest menu: only the glyphs of the thin subset (ent/icon/light-icons.js and the category icons). */
  light?: boolean;
  /** Any colour role. Defaults to inherited currentColor. */
  color?: string;
  /** true (default) renders aria-hidden. Set false and pass "label" when the icon carries meaning alone. */
  decorative?: boolean;
  label?: string;
}
export declare function EntIcon(props: EntIconProps): JSX.Element;
