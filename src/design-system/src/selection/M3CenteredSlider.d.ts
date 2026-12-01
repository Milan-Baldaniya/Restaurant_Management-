import * as React from 'react';

export type M3CenteredSliderOrientation = 'horizontal' | 'vertical';
export type M3CenteredSliderSize = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge';
export type M3CenteredSliderState = 'enabled' | 'hovered' | 'pressed' | 'disabled';

/** The kit's CENTERED slider — set 2 of the Sliders family's three sets.
 *  120 symbols (58008:10980…11803): Orientation ×2 × Size ×5 × State ×4 × Value(0 / −50 / +50).
 *  The active segment grows from the MID-POINT: value 0 shows no active track at all, negative
 *  values fill leftward/downward toward the centre, positive values rightward/upward. Both of the
 *  active track's ends are inner corners (r2) and the centre boundary carries a 4 dp gap.
 *  PRESSED — and live dragging — additionally raise the kit's `Value indicator` bubble. */
export interface M3CenteredSliderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style' | 'onChange'> {
  orientation?: M3CenteredSliderOrientation;
  /** Track thickness per the file: 16/24/40/56/96. */
  size?: M3CenteredSliderSize;
  /** Pin one of the kit's states (specimens). Omit for LIVE drag + keyboard. */
  state?: M3CenteredSliderState;
  value?: number;
  /** Defaults span the kit's centred range: −100…100 with 0 at the mid-point. */
  min?: number;
  max?: number;
  step?: number;
  /** Force the value-indicator bubble on/off; defaults to “pressed or dragging”. */
  showIndicator?: boolean;
  disabled?: boolean;
  reducedMotion?: boolean;
  onChange?: (value: number) => void;
  /** Format the indicator's label (default `String(value)`). */
  formatValue?: (value: number) => string;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const CENTERED_MEASURED: Record<string, any>;
export declare const CENTERED_SIZES: M3CenteredSliderSize[];
export declare const CENTERED_STATES: M3CenteredSliderState[];
export declare const CENTERED_VALUES: number[];
export declare const CENTERED_VARIANTS: Array<{
  node: string;
  orientation: M3CenteredSliderOrientation;
  size: M3CenteredSliderSize;
  state: M3CenteredSliderState;
  value: number;
}>;
export declare function verifyCenteredSlider(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string;
};

export declare function M3CenteredSlider(props: M3CenteredSliderProps): JSX.Element;
export default M3CenteredSlider;
