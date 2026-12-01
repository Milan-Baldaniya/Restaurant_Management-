import * as React from 'react';

export interface M3RailItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onSelect'> {
  /** Pin one of the kit's states: enabled | hovered | focused | pressed. Omit for live interaction. */
  state?: 'enabled' | 'hovered' | 'focused' | 'pressed';
  /** Selected fills the 56×32 indicator pill with secondary-container and swaps to the filled glyph. */
  selected?: boolean;
  /** The kit's Badge axis. */
  badge?: 'none' | 'small' | 'large';
  badgeCount?: number | string;
  /** The kit's Show label axis; off drops the 12/16 label line (cell 64 → 56). */
  showLabel?: boolean;
  disabled?: boolean;
  labelText?: string;
  /** Glyph override; defaults to the kit's stars_filled / stars pair by selection. */
  icon?: string;
  reducedMotion?: boolean;
  onSelect?: React.MouseEventHandler<HTMLButtonElement>;
  node?: string;
}

export declare const RAIL_ITEM_MEASURED: {
  cellW: number; cellH: number; cellHNoLabel: number; gap: number; padBlock: number;
  pill: { w: number; h: number; r: number }; icon: number;
  label: { size: number; lh: number; w: number; tracking: string };
  glyph: { selected: string; unselected: string };
};
export declare const RAIL_ITEM_VARIANTS: Array<{ node: string; state: string; badge: string; selected: boolean; showLabel: boolean }>;
export declare function verifyRailItem(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};
export declare function M3RailItem(props: M3RailItemProps): JSX.Element;
export default M3RailItem;
