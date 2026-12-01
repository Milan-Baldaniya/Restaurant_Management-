import * as React from 'react';

export type M3ListCondition = '1' | '2' | '3+';
export type M3ListLeading = 'none' | 'monogram' | 'icon' | 'image' | 'video' | 'checkbox' | 'radio' | 'switch';
export type M3ListTrailing = 'none' | 'checkbox' | 'icon' | 'radio' | 'switch';
export type M3ListState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'dragged' | 'disabled';

export interface M3ListItemProps {
  condition?: M3ListCondition;
  leading?: M3ListLeading;
  trailing?: M3ListTrailing;
  overline?: boolean;
  supportingText?: boolean;
  /** 0 | -2 | -4 — row minHeight 56 / 48 / 40. A prop, not a separate component. */
  density?: 0 | -2 | -4;
  /** The file's own axis (#265): `middle` centres the content, `top` starts it at the top. Omitted,
   *  it follows the condition (3-line tops, 1- and 2-line centre) — the density sets' behaviour. */
  alignment?: 'middle' | 'top';
  state?: M3ListState;
  /** Row selection. Renders the file's tertiary-container fill with on-tertiary-container ink (#266) —
   *  not an aria-only claim. */
  selected?: boolean;
  /** `row` (default, #67) — the row is the target and owns the selection state; the embedded control
   *  is `aria-hidden`. `control` inverts it for rows holding several independent controls. */
  selectionOwner?: 'row' | 'control';
  /** Whether the row is operable — focusable, hoverable, pressable. Omitted, it follows whether the row
   *  owns a selection control; the file's state set proves a plain icon row is interactive too (#267),
   *  so a composing list should pass it explicitly. */
  interactive?: boolean;
  headlineText?: string;
  overlineText?: string;
  supportingLineText?: string;
  trailingSupportingText?: string;
  /** Glyph for the trailing slot when `trailing="icon"`. Defaults to the leading glyph. */
  trailingIcon?: string;
  showDivider?: boolean;
  /** The .fig node this row was enumerated from — required by the Phase C EXISTENCE pass (#223). */
  node?: string;
  onToggle?: React.MouseEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
}
export declare const M3ListItem: React.FC<M3ListItemProps>;
export declare const LIST_MEASURED: {
  trailingTracking: string; iconSlot: number; monogramSlot: number;
  imageSlot: number; videoWidth: number; videoHeight: number; dividerHeight: number;
};
export default M3ListItem;
