import * as React from 'react';

export type M3SwitchState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3SwitchProps {
  selected?: boolean;
  state?: M3SwitchState;
  /** Adds a glyph — and grows the handle to 24 in BOTH selections. Handle size is an axis of `icon`,
   *  not of `selected` (#215). */
  icon?: boolean;
  selectedIcon?: string;
  unselectedIcon?: string;
  /** Rendered as a real `<label htmlFor>`, not adjacent text. Without it the switch names itself On/Off. */
  label?: string;
  id?: string;
  onChange?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
}
export declare const M3Switch: React.FC<M3SwitchProps>;
/** The 20 the .fig ships: Selected ×2 × State ×5 × Icon ×2. */
export declare const SWITCH_VARIANTS: Array<{ selected: boolean; state: M3SwitchState; icon: boolean }>;
export declare const SWITCH_MEASURED: Record<string, any>;
export default M3Switch;
