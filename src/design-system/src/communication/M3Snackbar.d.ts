import * as React from 'react';

export type M3SnackbarConfiguration = 'text-only' | 'text-action' | 'text-longer-action';
export type M3SnackbarBlockState = 'enabled' | 'hovered' | 'focused' | 'pressed';

/** The kit's Snackbar — 10 Configuration symbols + 2×4 building-block states = 18
 *  (53977:33576…33641). The Configuration axis is NOT a cross product: "Text & longer action"
 *  exists only at Two lines (its action wraps onto a 48-high row of its own).
 *  Container 344 × (48 | 68 | 112) r4 `inverse-surface`, level-3 shadow (high contrast swaps it
 *  for an outline hairline per the standing rule). #291: the action's ink is `inverse-primary` —
 *  the configs' literal-white label override is a stale manual edit, overruled by the block's own
 *  inverse-primary state layers. */
export interface M3SnackbarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  configuration?: M3SnackbarConfiguration;
  /** 1 | 2 — forced to the 112-high two-line body by `text-longer-action`. */
  lines?: 1 | 2;
  showClose?: boolean;
  supportingText?: string;
  /** Defaults to the kit's own strings: "Action" / "Longer Action". */
  actionLabel?: string;
  /** Pin the building blocks' states (specimens). Omit for live hover/focus/press. */
  actionState?: M3SnackbarBlockState;
  closeState?: M3SnackbarBlockState;
  onAction?: () => void;
  onClose?: () => void;
  node?: string;
  style?: React.CSSProperties;
}

export interface M3SnackbarActionProps {
  label?: string;
  state?: M3SnackbarBlockState;
  disabled?: boolean;
  onClick?: () => void;
  node?: string;
  style?: React.CSSProperties;
}

export interface M3SnackbarCloseAffordanceProps {
  state?: M3SnackbarBlockState;
  onClick?: () => void;
  node?: string;
  style?: React.CSSProperties;
}

export declare function M3Snackbar(props: M3SnackbarProps): JSX.Element;
export declare function M3SnackbarAction(props: M3SnackbarActionProps): JSX.Element;
export declare function M3SnackbarCloseAffordance(props: M3SnackbarCloseAffordanceProps): JSX.Element;

export declare const SNACKBAR_MEASURED: Record<string, any>;
export declare const SNACKBAR_VARIANTS: Array<{
  node: string; configuration: M3SnackbarConfiguration; lines: 1 | 2; close: boolean;
}>;
export declare const SNACKBAR_BLOCK_STATES: Array<{
  node: string; block: 'action' | 'close'; state: M3SnackbarBlockState;
}>;
export declare function verifySnackbar(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; configs: number; blocks: number;
};

export default M3Snackbar;
