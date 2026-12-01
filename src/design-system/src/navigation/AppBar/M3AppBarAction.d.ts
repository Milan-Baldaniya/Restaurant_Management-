import * as React from 'react';
import { M3IconName } from '../../foundations/M3Icon';

export type M3ActionState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3AppBarActionProps {
  /** Glyph key; ignored when `children` is supplied. */
  icon?: M3IconName | string;
  /** Required for icon-only actions — becomes both `aria-label` and the tooltip. */
  label: string;
  /** `enabled` tracks pointer state; any other value pins the visual state for a spec sheet. */
  state?: M3ActionState;
  /** Ink colour; defaults to `on-surface-variant`. Pass a `theme.vars.*` reference only. */
  color?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare const M3AppBarAction: React.FC<M3AppBarActionProps>;
export default M3AppBarAction;
