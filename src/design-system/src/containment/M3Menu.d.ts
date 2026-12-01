import * as React from 'react';

export interface M3MenuProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The kit's Theme axis: 'standard' (surface-container-low) or 'vibrant' (tertiary-container). */
  theme?: 'standard' | 'vibrant';
  /** Groups of M3MenuItem prop objects; a middle-inset divider separates groups. */
  groups?: Array<Array<Record<string, unknown>>>;
  /** Single-group shorthand. */
  items?: Array<Record<string, unknown>>;
  /** Menu width; the file's specimen is 208 and its bounds 112…280. */
  width?: number;
  /** Accessible name for role="menu". */
  label?: string;
  node?: string;
}

export declare const MENU_MEASURED: {
  specimenWidth: number; minWidth: number; maxWidth: number; radius: number; padBlock: number; elevation: number;
};
export declare const MENU_VARIANTS: Array<{ node: string; theme: string; groups: number }>;
export declare function verifyMenu(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};
export declare function M3Menu(props: M3MenuProps): JSX.Element;
export default M3Menu;
