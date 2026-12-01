import * as React from 'react';

export type M3RevealType = 'initiate-reveal' | 'swipe-action' | 'revealed';

export interface M3RevealAction {
  icon?: string;
  /** Required if it overrides the default — the buttons are icon-only. */
  label?: string;
}

export interface M3RevealElementProps {
  /** The file's `Actions` axis. */
  actions?: 1 | 2 | 3;
  /** A GESTURE STAGE, not a visual style (#273): slivers → committed → at rest. */
  type?: M3RevealType;
  /** Per-element overrides, index 0 = element 01 (the primary action). */
  items?: M3RevealAction[];
  /** The group's accessible name; ignored while the rail is decorative. */
  label?: string;
  node?: string;
  /** Renders the focused body for the element at this index (1–3), for spec sheets. */
  pinnedFocus?: number;
  /** Receives the element index (1–3). */
  onAction?: (index: number) => void;
  style?: React.CSSProperties;
}
export declare const M3RevealElement: React.FC<M3RevealElementProps>;
/** The 9 [node, actions, type] the .fig ships. */
export declare const REVEAL_VARIANTS: Array<[string, number, M3RevealType]>;
export declare const REVEAL_MEASURED: {
  height: number; gap: number; sliverWidth: number; sliverRadius: number;
  primaryWidth: number; tonalWidth: number; committedWidth: number;
};
export default M3RevealElement;
