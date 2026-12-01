import * as React from 'react';

export type M3PeriodOrientation = 'vertical' | 'horizontal';
export type M3PeriodState = 'enabled' | 'hovered' | 'focused';

export interface M3PeriodSelectorProps {
  /** `vertical` 52 × 80 (the dial's companion) · `horizontal` 216 × 38 (the input picker's). */
  orientation?: M3PeriodOrientation;
  /** Which half is chosen. The file ships no pressed or disabled body. */
  pm?: boolean;
  state?: M3PeriodState;
  /** #179 — grows each half to 48 dp. Off = the file's 40/38 dp exactly, which fails the target
   *  minimum and is reported as an honest fail rather than silently badged as passing. */
  touchTarget?: boolean;
  /** Half height. Defaults to the measured 40 (vertical) / 38 (horizontal); the input time picker's
   *  selector is 52 × 72, so its halves are 36 (#206). */
  halfHeight?: number;
  /** The radiogroup's accessible name. */
  label?: string;
  onChange?: (period: 'AM' | 'PM') => void;
  style?: React.CSSProperties;
}
export declare const M3PeriodSelector: React.FC<M3PeriodSelectorProps>;
/** The 12 [orientation, pm, state] triples the .fig ships. */
export declare const PERIOD_SELECTOR_VARIANTS: Array<[M3PeriodOrientation, boolean, M3PeriodState]>;
export declare const PERIOD_MEASURED: {
  vertical: { width: number; height: number; half: number };
  horizontal: { width: number; height: number; half: number; halfWidth: number };
  ring: number; touchHalf: number; tracking: string;
};
export default M3PeriodSelector;
