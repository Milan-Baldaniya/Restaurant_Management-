import * as React from 'react';

export type M3ToolbarItemKind = 'icon-button' | 'icon-toggle' | 'label-toggle';
export type M3ToolbarColor = 'standard' | 'vibrant' | 'fixed-secondary' | 'fixed-tertiary' | 'container-secondary';
export type M3ToolbarItemState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'disabled';

/** The Toolbars family, GENERATION A (Color=Standard | Vibrant) — 56 symbols: 6 bar configurations
 *  (floating H/V + docked H; Docked×Vertical does not exist) + 6 item bands × states. Floating:
 *  r32, pad 12/8, gap 4, level-3 shadow. Docked: 412×64 square. Standard = surface-container /
 *  Vibrant = primary-container. Vibrant SELECTION LIGHTENS to surface-container + on-surface —
 *  the reverse of standard's secondary-container deepening. Generation B (Elevation set, 58823)
 *  is its own component run per the LEDGER. */
export interface M3ToolbarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  configuration?: 'floating' | 'docked';
  orientation?: 'horizontal' | 'vertical';
  color?: M3ToolbarColor;
  ariaLabel?: string;
  node?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

export interface M3ToolbarItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  kind?: M3ToolbarItemKind;
  color?: M3ToolbarColor;
  /** Toggles only. */
  selected?: boolean;
  /** Pin a kit state (specimens). Omit for live hover/focus/press. */
  state?: M3ToolbarItemState;
  label?: string;
  icon?: string;
  showIcon?: boolean;
  node?: string;
  style?: React.CSSProperties;
}

export declare function M3Toolbar(props: M3ToolbarProps): JSX.Element;
export declare function M3ToolbarItem(props: M3ToolbarItemProps): JSX.Element;

export declare const TOOLBAR_MEASURED: Record<string, any>;
export declare const TOOLBAR_BAR_VARIANTS: Array<{
  node: string; configuration: 'floating' | 'docked'; orientation: 'horizontal' | 'vertical';
  color: M3ToolbarColor;
}>;
export declare const TOOLBAR_ITEM_VARIANTS: Array<{
  node: string; color: M3ToolbarColor; kind: M3ToolbarItemKind;
  selected: boolean | null; state: M3ToolbarItemState;
}>;
export declare function verifyToolbar(): {
  ok: boolean; count: number; uniqueNodes: number; frames: string; bars: number; items: number;
  noDockedVertical: boolean; generationB: string;
};

export default M3Toolbar;

/** GENERATION B — the Elevation set (58823, 83 symbols): a full-pill r72 bar (FIXED 72 cross,
 *  pad 12, gap 4) with a 56 FAB companion at gap 8. The Elevation axis names the pill's FILL
 *  (surface-container | high | highest | tertiary-container) — no shadow. Its three block groups'
 *  selection chips are fixed-role tokens (#293): secondary-fixed-dim / tertiary-fixed-dim /
 *  secondary-container — pass them to M3ToolbarItem via `color`. */
export interface M3ElevationToolbarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  elevation?: 'surface-container' | 'surface-container-high' | 'surface-container-highest' | 'tertiary-container';
  orientation?: 'horizontal' | 'vertical';
  /** The 56 FAB companion — pass an <M3Fab size="default" />. */
  fab?: React.ReactNode;
  ariaLabel?: string;
  node?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare function M3ElevationToolbar(props: M3ElevationToolbarProps): JSX.Element;
export declare const ELEVATION_TOOLBAR_MEASURED: Record<string, any>;
export declare const ELEVATION_BAR_VARIANTS: Array<{
  node: string; elevation: string; orientation: 'horizontal' | 'vertical';
}>;
export declare const ELEVATION_ITEM_VARIANTS: Array<{
  node: string; group: 'fixed-secondary' | 'fixed-tertiary' | 'container-secondary';
  kind: M3ToolbarItemKind; selected: boolean | null; state: M3ToolbarItemState;
}>;
export declare function verifyElevationToolbar(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; bars: number; items: number;
};
