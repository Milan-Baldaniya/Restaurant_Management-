import * as React from 'react';

export type M3SkeletonShape = 'text' | 'rect' | 'circle';
export type M3SkeletonAnimation = 'pulse' | 'wave' | 'none';

/** OWNED EXTENSION (ruling #307) — structural placeholder for the `loading` operational state
 *  (1-foundations/operational-states.md). aria-hidden decoration: the HOST region carries
 *  aria-busy="true" and the accessible "Loading" name. Reduced motion → static fill. */
export interface M3SkeletonProps {
  shape?: M3SkeletonShape;
  /** pulse = opacity breathe (1200 ms); wave = gradient sweep (1600 ms); none = static. */
  animation?: M3SkeletonAnimation;
  width?: number | string;
  height?: number | string;
  /** text only — multi-line paragraphs; the last line renders at 60% width. */
  lines?: number;
  radius?: number | string;
  gap?: number;
  style?: React.CSSProperties;
}
export declare function M3Skeleton(props: M3SkeletonProps): JSX.Element;
export declare const SKELETON_MEASURED: { textHeight: number; textRadius: number; rectHeight: number; rectRadius: number; circleSize: number; lineGap: number; lastLineWidth: string; pulseMs: number; waveMs: number };
export declare const SKELETON_SHAPES: M3SkeletonShape[];
export declare const SKELETON_ANIMATIONS: M3SkeletonAnimation[];
export default M3Skeleton;
