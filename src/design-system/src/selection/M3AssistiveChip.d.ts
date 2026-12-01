import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3AssistiveChipStyle = 'elevated' | 'outlined';
/** The kit's four Configuration values. No `selected` — an assistive chip is an action. */
export type M3AssistiveChipConfiguration = 'label-only' | 'icon' | 'favicon' | 'brand';
export type M3AssistiveChipState =
  | 'enabled' | 'hovered' | 'focused' | 'pressed' | 'dragged' | 'disabled';

export interface M3AssistiveChipProps {
  chipStyle?: M3AssistiveChipStyle;
  configuration?: M3AssistiveChipConfiguration;
  state?: M3AssistiveChipState;
  /** `configuration="icon"` only — a tokenised Material glyph, re-themes with the scheme. */
  icon?: M3IconName | string;
  /** `configuration="favicon"` — a site's own mark. ARTWORK: does not re-theme, by design. */
  faviconSrc?: string;
  /** `configuration="brand"` — brand artwork. Does not re-theme, by design. */
  brandSrc?: string;
  /** Full override of the favicon slot. */
  favicon?: React.ReactNode;
  /** Full override of the brand-icon slot. */
  brandIcon?: React.ReactNode;
  label?: string;
  /** Drop the 48 dp target box — ONLY inside a row that already guarantees 48 dp. */
  bare?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare const M3AssistiveChip: React.FC<M3AssistiveChipProps>;
export declare const ASSISTIVE_MEASURED: {
  widthLabelOnly: number; widthWithSlot: number; slotSize: number;
};
export default M3AssistiveChip;
