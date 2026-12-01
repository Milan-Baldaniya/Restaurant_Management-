import * as React from 'react';

export interface M3LoadingIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Hold one of the file's seven shapes (1–7). Omit to animate the full morph cycle. */
  step?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** The kit's `Show container` axis: the 48 dp `primary-container` disc behind the shape. */
  showContainer?: boolean;
  /** Force animation on or off. Defaults to "animate unless a step is pinned"; always off under
   *  prefers-reduced-motion. */
  animated?: boolean;
  /** Explicit override of the reduced-motion media query. Leave undefined to follow the browser (the indicator then holds one
   *  static shape). Pass `false` for a loading screen, where a frozen indicator would look like a hung page. */
  reducedMotion?: boolean;
  /** Accessible name for the indeterminate progressbar. */
  label?: string;
  /** Frame size in px; the file's own is 48 and every inner measure scales from it. */
  size?: number;
  /** .fig node id, for proof boards that assert provenance. */
  node?: string;
}

export interface M3LoadingShape {
  step: number;
  nodes: { bare: string; container: string };
  viewBox: string;
  left: number;
  top: number;
  width: number;
  height: number;
  clip: number | null;
  path: string;
}

export declare const LOADING_SHAPES: M3LoadingShape[];
export declare const LOADING_CONTAINER: { size: number; shapeBox: number; shapeInset: number };
export declare const LOADING_INDICATOR_VARIANTS: Array<[string, number, boolean]>;
export declare const LOADING_MEASURED: {
  frame: number; shapeBox: number; shapeInset: number; steps: number; samples: number;
};

export declare function M3LoadingIndicator(props: M3LoadingIndicatorProps): JSX.Element;
export default M3LoadingIndicator;
