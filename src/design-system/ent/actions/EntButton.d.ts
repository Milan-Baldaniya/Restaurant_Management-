import * as React from 'react';

/** Built on MUI Button. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * The system button. Emphasis ladder: filled > tonal > elevated / outlined > text (DESIGN.md §3.4.1).
 * Maximum one filled button per view region. Labels are verbs, sentence case, 20 characters or fewer, never truncated.
 */
export interface EntButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** M3 vocabulary — not MUI's "contained". */
  variant?: 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text';
  /** Expressive size scale: 32 / 40 / 56 / 96 / 136 dp. Enterprise UI uses "small" everywhere unless stated. */
  size?: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
  /** Round is the default silhouette; square uses the medium-to-extra-large radii by size. */
  shape?: 'round' | 'square';
  /** Material Symbols name, always leading, 8 dp gap. */
  icon?: string;
  trailingIcon?: string;
  /** Replaces the leading icon with a 16 dp indicator, keeps the label and the width stable, sets aria-busy. */
  loading?: boolean;
  disabled?: boolean;
  /** Toggle buttons only — morphs round to square and switches to the selected fill. */
  selected?: boolean;
  fullWidth?: boolean;
  /** Render as another element, typically next/link, so the button navigates: `<EntButton component={Link} href="/menu">`. */
  component?: React.ElementType;
  href?: string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntButton(props: EntButtonProps): JSX.Element;
