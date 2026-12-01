import * as React from 'react';

export interface M3LinearProgressProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The kit's Type axis: 'flat' (default) or 'wave' — the Expressive wavy active indicator. */
  type?: 'flat' | 'wave';
  /** The kit's Thickness axis in dp: 4 (default) or 8. */
  thickness?: 4 | 8;
  /** Determinate progress 0–100. Omit (with no step) for indeterminate. */
  value?: number;
  /** Pin one of the kit's Step frames (0/1/2) — the indeterminate sweep's own keyframes. */
  step?: 0 | 1 | 2;
  /** Force indeterminate on/off; defaults to "indeterminate when neither value nor step is given". */
  indeterminate?: boolean;
  /** Wave tile wavelength in dp: 40 (default) or 20 — both from the kit's wave building blocks. */
  waveLength?: 40 | 20;
  /** Wave drift while active; defaults on for determinate wave between 0 and 100. */
  waveMotion?: boolean;
  /** Proof-board override for prefers-reduced-motion; product code leaves it undefined. */
  reducedMotion?: boolean;
  /** Accessible name. */
  label?: string;
  /** Frame width in px; the file's own is 404. */
  width?: number;
  /** .fig node id, for proof boards that assert provenance. */
  node?: string;
}

export interface M3LinearVariant {
  node: string; type: string; thickness: number; progress?: number; step?: number;
}

export declare const LINEAR_MEASURED: {
  frame: number; height: number; gap: number; sidePad: number; trackPad: number;
  track: Record<number, { h: number; r: number; top: number }>;
  stop: { w: number; h: number; boxW: number; boxH: number; boxTop: number; r: Record<number, number> };
  waveTile: Record<number, number>;
  steps: Array<{ lead: number; active: number }>;
};
export declare const WAVE_PATHS: Record<string, string>;
export declare const LINEAR_VARIANTS: M3LinearVariant[];
export declare function verifyLinearProgress(): {
  ok: boolean; count: number; uniqueNodes: number; determinate: number; stepped: number;
  frame: string; from: number; to: number;
};

export declare function M3LinearProgress(props: M3LinearProgressProps): JSX.Element;
export default M3LinearProgress;
