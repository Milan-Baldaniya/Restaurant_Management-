import * as React from 'react';

export interface M3HourLineProps {
  /** `Line-angle` 1–24. 1–12 are the 12-hour ring, 13–24 the inner 24-hour ring (#185). */
  angle?: number;
  /** Override the bar length; defaults to 104 (outer) or 74.303 (inner), the file's measurements. */
  length?: number;
  style?: React.CSSProperties;
}
/** Presentational: `aria-hidden`, `role="presentation"`, not focusable. The selected hour cell
 *  conveys the hour; this only points at it. */
export declare const M3HourLine: React.FC<M3HourLineProps>;
export declare const HOUR_LINE_VARIANTS: Array<[number, 'outer' | 'inner']>;
export declare function hourLineDegrees(angle: number): number;
export declare function hourLineRing(angle: number): 'outer' | 'inner';
export declare const HOUR_LINE_MEASURED: {
  outerLength: number; innerLength: number; thickness: number;
  firstAngle: number; step: number; ringSize: number;
};
export default M3HourLine;
