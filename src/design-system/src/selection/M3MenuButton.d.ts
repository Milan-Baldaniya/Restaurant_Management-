import * as React from 'react';

export type M3MenuButtonState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

export interface M3MenuButtonProps {
  label?: string;
  state?: M3MenuButtonState;
  /** Drives `aria-expanded` and flips the arrow. The menu's open state, announced not implied. */
  expanded?: boolean;
  /** id of the menu this button controls. */
  controls?: string;
  onToggle?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
}
export declare const M3MenuButton: React.FC<M3MenuButtonProps>;
export declare const MENU_BUTTON_VARIANTS: M3MenuButtonState[];
export declare const MENU_BUTTON_MEASURED: { height: number; arrow: number; padInlineEnd: number; target: number };
export default M3MenuButton;
