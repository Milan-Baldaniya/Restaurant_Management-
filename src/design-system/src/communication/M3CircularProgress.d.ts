import * as React from 'react';

export interface M3CircularProgressProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The kit's Type axis: 'flat' (default) or 'wave'. */
  type?: 'flat' | 'wave';
  /** The kit's Thickness axis: 4 (default) or 8 dp. */
  thickness?: 4 | 8;
  /** Determinate progress — the kit draws circular progress ONLY at 0/10/30/50/80/100; other values
   *  snap to the nearest stop with a console warning. Continuous values belong to M3LinearProgress. */
  value?: number;
  /** Pin one of the kit's Step frames (1/2) — the indeterminate spin's keyframes. */
  step?: 1 | 2;
  /** Force indeterminate; defaults to "indeterminate when neither value nor step is given". */
  indeterminate?: boolean;
  /** Proof-board override for prefers-reduced-motion; product code leaves it undefined. */
  reducedMotion?: boolean;
  /** Accessible name. */
  label?: string;
  /** Rendered size in px. Defaults to the file's own box: 40 (flat-4), 44 (flat-8), 48 (wave-4), 52 (wave-8). */
  size?: number;
  /** .fig node id override for proof boards. */
  node?: string;
}

export interface M3CircularVariant {
  node: string; type: string; thickness: number; box: number; progress?: number; step?: number;
}

export declare const CIRCULAR_SETS: Record<string, { box: number; P: Record<string, number>; S: Record<string, number> }>;
export declare const CIRCULAR_INLINE: Record<string, { vb: string; d: string }>;
export declare const CIRCULAR_LAYERS: Record<string, Array<[string, string, number, number, number, number, string | null]>>;
export declare const CIRCULAR_ART: Record<string, { vb: string; inner: string }>;
export declare const CIRCULAR_VARIANTS: M3CircularVariant[];
export declare function verifyCircularProgress(): {
  ok: boolean; count: number; uniqueNodes: number; determinate: number; stepped: number;
  frame: string; from: number; to: number;
};

export declare function M3CircularProgress(props: M3CircularProgressProps): JSX.Element;
export default M3CircularProgress;
