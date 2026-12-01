import * as React from 'react';

export interface M3MenuListItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'onSelect'> {
  /** The kit's density ladder: 0 (row 56) / -2 (48) / -4 (40). */
  density?: 0 | -2 | -4;
  /** Pin one of the kit's states: enabled | selected | disabled | hovered | focused. */
  state?: 'enabled' | 'selected' | 'disabled' | 'hovered' | 'focused';
  /** Selected fills secondary-container (this older generation's treatment). */
  selected?: boolean;
  disabled?: boolean;
  labelText?: string;
  /** 14/20 supporting line — the file draws it at density 0 only. */
  supportingText?: string;
  leadingIcon?: string;
  showLeadingIcon?: boolean;
  trailingIcon?: string;
  showTrailingIcon?: boolean;
  /** The item's own full-width divider in an 8/0 block. */
  showDivider?: boolean;
  reducedMotion?: boolean;
  onSelect?: React.MouseEventHandler<HTMLLIElement>;
  node?: string;
}

export interface M3MenuListProps extends React.HTMLAttributes<HTMLUListElement> {
  density?: 0 | -2 | -4;
  items?: Array<Record<string, unknown>>;
  /** 200 in the file; bounds 112…280. */
  width?: number;
  label?: string;
  node?: string;
}

export declare const MENU_LIST_MEASURED: {
  rowByDensity: Record<string, number>; padBlock: number; padInline: number; gap: number; icon: number;
  label: { size: number; lh: number; w: number };
  supporting: { size: number; lh: number; w: number; tracking: string };
  layerOpacity: number; disabledContent: number; dividerBlock: number;
  container: { width: number; minWidth: number; maxWidth: number; radius: number; padBlock: number; elevation: number };
};
export declare const MENU_LIST_VARIANTS: Array<{ node: string; density: number; state?: string; kind: string }>;
export declare function verifyMenuList(): {
  ok: boolean; count: number; uniqueNodes: number; items: number; containers: number;
};
export declare function M3MenuListItem(props: M3MenuListItemProps): JSX.Element;
export declare function M3MenuList(props: M3MenuListProps): JSX.Element;
export default M3MenuListItem;
