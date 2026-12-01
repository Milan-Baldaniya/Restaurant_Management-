import * as React from 'react';

export interface M3MenuItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'onSelect'> {
  /** The kit's Theme axis: 'standard' (surface-container-low menu) or 'vibrant' (tertiary-container). */
  theme?: 'standard' | 'vibrant';
  /** Pin one of the kit's states: enabled | hovered | focused | pressed | disabled | active. Omit for
   *  LIVE interaction (hover/press/focus state layers animate on the motion tokens). */
  state?: 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled' | 'active';
  /** Selected fills tertiary-container (standard) / tertiary (vibrant). */
  selected?: boolean;
  /** Announce as menuitemcheckbox with aria-checked. */
  selectable?: boolean;
  disabled?: boolean;
  labelText?: string;
  supportingText?: string;
  leadingIcon?: string;
  showLeadingIcon?: boolean;
  trailingIcon?: string;
  /** The shortcut column, e.g. "\u2318C". */
  trailingText?: string;
  /** Renders the Badges large with this value (the kit's Type=Badge trailing block). */
  badge?: number | string;
  /** The kit's Type=Indent leading block: a 20 dp spacer instead of the icon. */
  indent?: boolean;
  reducedMotion?: boolean;
  onSelect?: React.MouseEventHandler<HTMLLIElement>;
  node?: string;
}

export declare const MENU_ITEM_MEASURED: {
  cellH: number; padBlock: number; padInline: number; rowH: number; rowR: number; rowPadInline: number;
  gap: number; icon: number; label: { size: number; lh: number; w: number };
  supporting: { size: number; lh: number; w: number }; focusR: number; disabledContent: number;
};
export declare const MENU_ITEM_VARIANTS: Array<{ node: string; theme: string; state: string; selected: boolean }>;
export declare function verifyMenuItem(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; from: number; to: number;
};
export declare function M3MenuItem(props: M3MenuItemProps): JSX.Element;
export default M3MenuItem;
