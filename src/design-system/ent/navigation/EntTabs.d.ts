import * as React from 'react';

/** Built on MUI Tabs / Tab. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Tabs — peer content within one screen. Primary tabs sit directly under the app bar; secondary tabs nest
 * inside content (DESIGN.md §3.22). 2-6 tabs, 1-2 word noun labels, stable order, never for sequential steps.
 */
export interface EntTab { value: string; label: string; icon?: string; badge?: number | string }
export interface EntTabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  tabs: EntTab[];
  value?: string;
  onChange?: (value: string) => void;
  variant?: 'primary' | 'secondary';
  /** Scroll instead of wrapping when the set exceeds the width — tab labels never truncate. */
  scrollable?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntTabs(props: EntTabsProps): JSX.Element;

/** The matching panel — wires aria-labelledby and tabindex for you. */
export interface EntTabPanelProps extends React.HTMLAttributes<HTMLDivElement> { value: string }
export declare function EntTabPanel(props: EntTabPanelProps): JSX.Element;
