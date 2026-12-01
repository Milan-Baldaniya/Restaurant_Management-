import * as React from 'react';

export type M3SliderOrientation = 'horizontal' | 'vertical';
export type M3SliderSize = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge';
export type M3SliderState = 'enabled' | 'hovered' | 'pressed' | 'disabled';

export interface M3SliderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style' | 'onChange'> {
  orientation?: M3SliderOrientation;
  /** Track thickness per the file: 16/24/40/56/96. */
  size?: M3SliderSize;
  /** Pin one of the kit's states (specimens). Omit for LIVE drag + keyboard. */
  state?: M3SliderState;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  /** The kit's Stops building block — ships hidden. */
  showStops?: boolean;
  stopCount?: number;
  disabled?: boolean;
  reducedMotion?: boolean;
  onChange?: (value: number) => void;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const SLIDER_MEASURED: Record<string, any>;
export declare const SLIDER_SIZES: M3SliderSize[];
export declare const SLIDER_STATES: M3SliderState[];
export declare const SLIDER_VARIANTS: Array<{ node: string; orientation: M3SliderOrientation; size: M3SliderSize; state: M3SliderState; value: number }>;
export declare function verifySlider(): { ok: boolean; count: number; uniqueNodes: number; frame: string };
export declare function M3Slider(props: M3SliderProps): React.ReactElement;
export default M3Slider;
