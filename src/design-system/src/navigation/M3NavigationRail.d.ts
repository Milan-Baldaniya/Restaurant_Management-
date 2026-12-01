import * as React from 'react';

export interface M3NavigationRailProps extends React.HTMLAttributes<HTMLElement> {
  /** The kit's Alignment axis: 'top' stacks from the top, 'middle' centres the segments. */
  alignment?: 'top' | 'middle';
  /** M3RailItem prop objects (the kit's Nav items axis is 3…6). */
  items?: Array<Record<string, unknown>>;
  selectedIndex?: number;
  showMenu?: boolean;
  showFab?: boolean;
  /** The file's specimen is 800; the rail stretches to its viewport in product use. */
  height?: number | string;
  /** Accessible name for the <nav> landmark. */
  label?: string;
  onSelect?: (index: number) => void;
  node?: string;
}

export declare const RAIL_MEASURED: {
  width: number; specimenHeight: number; padTop: number; padBottom: number; headerGap: number;
  headerWidth: number; headerItemGap: number; segmentGap: number; itemHeight: number;
};
export declare const RAIL_VARIANTS: Array<{ node: string; alignment: string; items: number }>;
export declare function verifyRail(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};
export declare function M3NavigationRail(props: M3NavigationRailProps): JSX.Element;
export default M3NavigationRail;
