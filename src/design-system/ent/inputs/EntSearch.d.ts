import * as React from 'react';

/** Built on MUI Autocomplete + InputBase. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Search bar and its search view (DESIGN.md §3.17). Persistent on data-heavy pages, in the app bar region.
 * Debounce at ~250 ms; show recent searches on focus before typing; keep the query after submitting;
 * "/" focuses it. Never hide search behind an icon on a data-heavy screen.
 */
export interface EntSearchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  /** Accessible name, e.g. "Search invoices". */
  label?: string;
  value?: string;
  /** Suggestions; recent ones render the history glyph. */
  suggestions?: Array<{ value: string; label: string; recent?: boolean }>;
  /** Announced politely as "N results". */
  resultCount?: number;
  onClear?: () => void;
  /** Optional avatar or filter control at the end of the bar. */
  trailing?: React.ReactNode;
  /** 360 dp docked default. */
  width?: number | string;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntSearch(props: EntSearchProps): JSX.Element;
