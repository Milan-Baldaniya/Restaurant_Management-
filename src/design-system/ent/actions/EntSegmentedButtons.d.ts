import * as React from 'react';

/** Built on MUI ToggleButtonGroup / ToggleButton. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Segmented buttons — 2-5 connected options that switch a view or filter by one dimension (DESIGN.md §3.4.8).
 * Never for navigation (use tabs) and never above 5 options (use a menu or select).
 * The leading check icon on the selected segment is mandatory — selection is never colour alone.
 */
export interface EntSegment { value: string; label: string; icon?: string; disabled?: boolean }
export interface EntSegmentedButtonsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  segments: EntSegment[];
  value?: string | string[];
  onChange?: (value: any) => void;
  multiple?: boolean;
  /** Required group name, e.g. "Time range". */
  label: string;
  /** The kit's segmented-button density ladder: 0 / -1 / -2 / -3. Each step removes 4 dp of height. */
  density?: 0 | -1 | -2 | -3;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSegmentedButtons(props: EntSegmentedButtonsProps): JSX.Element;
