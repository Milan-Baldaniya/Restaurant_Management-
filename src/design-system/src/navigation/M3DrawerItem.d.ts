import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';

export type M3DrawerItemState = 'enabled' | 'hovered' | 'focused' | 'pressed';

export interface M3DrawerItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type'> {
  /** Pin one of the kit's states. Omit for LIVE interaction (hover/press/focus on motion tokens). */
  state?: M3DrawerItemState;
  /** Selected fills secondary-container, swaps ink to on-secondary-container, lifts weight to 600. */
  selected?: boolean;
  /** The kit's Show icon axis: leading 24 dp icon (pad-left 16) or none (pad-left 24). */
  showIcon?: boolean;
  /** Trailing badge LABEL — plain right-aligned text, the file's "100+". Omit for none. */
  badgeLabel?: string;
  disabled?: boolean;
  labelText?: string;
  icon?: M3IconName;
  reducedMotion?: boolean;
  onSelect?: () => void;
  /** Figma node id, stamped as data-m3-node for the proof board. */
  node?: string;
  style?: React.CSSProperties;
}

export declare const DRAWER_ITEM_MEASURED: {
  height: number; radius: number; gap: number; icon: number;
  padIcon: number; padNoIcon: number; padRight: number;
  label: { size: number; lh: number; wSelected: number; wUnselected: number };
  glyph: { selected: string; unselected: string };
};
export declare const DRAWER_ITEM_VARIANTS: Array<{ node: string; selected: boolean; state: string; showIcon: boolean }>;
export declare function verifyDrawerItem(): { ok: boolean; count: number; uniqueNodes: number; bands: string[] };
export declare function M3DrawerItem(props: M3DrawerItemProps): React.ReactElement;
export default M3DrawerItem;
