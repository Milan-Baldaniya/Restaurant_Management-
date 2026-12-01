import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

/** Density 0 is the only one meeting the 48 dp touch target (#53). */
export type M3SegmentedDensity = '0' | '-1' | '-2' | '-3';

export interface M3SegmentedItem {
  label: string;
  icon?: M3IconName | string;
}

export interface M3SegmentedButtonProps {
  /** 2–5. Values outside the range are clamped. */
  segments?: 2 | 3 | 4 | 5;
  /**
   * Heights 48 / 44 / 40 / 36. **`'0'` is the only touch-safe density (#53)** — use `-1`, `-2`,
   * `-3` on pointer-driven surfaces only. `data-m3-touch-target` reports the verdict at runtime.
   */
  density?: M3SegmentedDensity;
  /** Content, not an axis. Trimmed to `segments`. */
  items?: M3SegmentedItem[];
  /** Controlled when `onSelect` is supplied; uncontrolled otherwise. */
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  /** `aria-label` for the radiogroup. */
  label?: string;
  style?: React.CSSProperties;
}
export declare const M3SegmentedButton: React.FC<M3SegmentedButtonProps>;
export declare const SEGMENTED_DENSITY: Record<M3SegmentedDensity, { height: number; touchTarget: boolean }>;
export declare const SEGMENTED_MEASURED: { glyph: number };
export default M3SegmentedButton;
