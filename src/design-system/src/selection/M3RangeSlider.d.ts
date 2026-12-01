import * as React from 'react';

export type M3RangeSliderSize = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge';
export type M3RangeSliderState = 'enabled' | 'hovered' | 'pressed' | 'disabled';

/** The kit's RANGE slider — set 3 of the Sliders family's three sets. HORIZONTAL ONLY: the file
 *  defines no vertical band for this set. 60 symbols (58008:11811…12347): Size ×5 × State ×4 ×
 *  Value(0 / −50 / +50). TWO handles with the active band between them (r2 on all four corners);
 *  Value 0 is an EMPTY pair flanking the kit's centred Track dot. PRESSED pins the OUTER handle —
 *  it narrows to 2 and raises the Value indicator; live dragging does the same on the grabbed
 *  handle. #290: the ±50 pinned specimens follow the file's non-linear handle placement. */
export interface M3RangeSliderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style' | 'onChange'> {
  /** Track thickness per the file: 16/24/40/56/96. */
  size?: M3RangeSliderSize;
  /** Pin one of the kit's states (specimens) — pair with `value`. Omit for LIVE drag + keyboard. */
  state?: M3RangeSliderState;
  /** Pinned variant key: 0 | -50 | 50 (the file's Value axis). */
  value?: number;
  /** Live pair. */
  lo?: number;
  hi?: number;
  /** Live range: −100…100 with 0 at the mid-point, mapped linearly. */
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
  onChange?: (lo: number, hi: number) => void;
  /** Format the indicator's label (default `String(value)`). */
  formatValue?: (value: number) => string;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const RANGE_MEASURED: Record<string, any>;
export declare const RANGE_SIZES: M3RangeSliderSize[];
export declare const RANGE_STATES: M3RangeSliderState[];
export declare const RANGE_VALUES: number[];
export declare const RANGE_VARIANTS: Array<{
  node: string;
  orientation: 'horizontal';
  size: M3RangeSliderSize;
  state: M3RangeSliderState;
  value: number;
}>;
export declare function verifyRangeSlider(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; verticalBand: string;
};

export declare function M3RangeSlider(props: M3RangeSliderProps): JSX.Element;
export default M3RangeSlider;
