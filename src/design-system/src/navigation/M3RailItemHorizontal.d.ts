import * as React from 'react';

export interface M3RailItemHorizontalProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onSelect'> {
  /** Pin one of the kit's states: enabled | hovered | focused | pressed. Omit for live interaction. */
  state?: 'enabled' | 'hovered' | 'focused' | 'pressed';
  /** Selected fills the 56-high radius-100 pill with secondary-container and swaps to the filled glyph. */
  selected?: boolean;
  badge?: 'none' | 'small' | 'large';
  badgeCount?: number | string;
  disabled?: boolean;
  labelText?: string;
  icon?: string;
  reducedMotion?: boolean;
  onSelect?: React.MouseEventHandler<HTMLButtonElement>;
  node?: string;
}

export declare const RAIL_ITEM_H_MEASURED: {
  height: number; radius: number; pad: number; gap: number; icon: number;
  label: { size: number; lh: number; w: number };
  glyph: { selected: string; unselected: string };
};
export declare const RAIL_ITEM_H_VARIANTS: Array<{ node: string; state: string; badge: string; selected: boolean }>;
export declare function verifyRailItemHorizontal(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};
export declare function M3RailItemHorizontal(props: M3RailItemHorizontalProps): JSX.Element;
export default M3RailItemHorizontal;
