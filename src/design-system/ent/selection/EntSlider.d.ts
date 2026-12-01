import * as React from 'react';

/** Built on MUI Slider. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Slider — a value from a range where immediate, relative adjustment matters (DESIGN.md §3.19).
 * Enterprise default: pair with a numeric text field whenever accuracy matters. Never fewer than ~5 possible values.
 */
export interface EntSliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  /** Formatted value for display and aria-valuetext — "$1,200", not "1200". */
  valueText?: string | number;
  /** Discrete stop dots, for enumerable values. */
  showStops?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSlider(props: EntSliderProps): JSX.Element;
