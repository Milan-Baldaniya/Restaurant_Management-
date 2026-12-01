import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3NavBarItemOrientation = 'vertical' | 'horizontal';
export type M3NavBarItemState = 'enabled' | 'hovered' | 'focused' | 'pressed';
/** Badges exist in the file for the HORIZONTAL item only (the vertical band ships Badge=None). */
export type M3NavBarItemBadge = 'none' | 'small' | 'large';

export interface M3NavBarItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type'> {
  orientation?: M3NavBarItemOrientation;
  /** Pin one of the kit's states. Omit for LIVE interaction on the motion tokens. */
  state?: M3NavBarItemState;
  selected?: boolean;
  badge?: M3NavBarItemBadge;
  badgeCount?: number;
  disabled?: boolean;
  labelText?: string;
  icon?: M3IconName;
  reducedMotion?: boolean;
  onSelect?: () => void;
  node?: string;
  style?: React.CSSProperties;
}

export declare const NAVBAR_ITEM_MEASURED: {
  vertical: { width: number; height: number; pad: string; gap: number; pill: { w: number; h: number; r: number }; icon: number; label: { size: number; lh: number; w: number } };
  horizontal: { width: number; height: number; gap: number; pill: { h: number; r: number; padInline: number; gap: number }; icon: number; label: { size: number; lh: number; w: number } };
  badge: { small: { size: number; dx: number; dy: number }; large: { size: number; dx: number; dy: number } };
  glyph: { selected: string; unselected: string };
};
export declare const NAVBAR_ITEM_VARIANTS: Array<{ node: string; orientation: M3NavBarItemOrientation; state: string; badge: string; selected: boolean }>;
export declare function verifyNavBarItem(): { ok: boolean; count: number; uniqueNodes: number; vertical: number; horizontal: number; bands: string[] };
export declare function M3NavBarItem(props: M3NavBarItemProps): React.ReactElement;
export default M3NavBarItem;
