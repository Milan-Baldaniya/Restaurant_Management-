import * as React from 'react';

/** What the ring is painted ON, which decides its colour. Container roles matter: a ring over a
 *  *-container fill takes that container's on-colour, and `surface` takes `secondary` (#268). */
export type M3FocusRingOver =
  | 'surface' | 'surfaceVariant'
  | 'primary' | 'secondary' | 'tertiary' | 'error'
  | 'primaryContainer' | 'secondaryContainer' | 'tertiaryContainer' | 'errorContainer';

export interface M3FocusRingProps {
  visible?: boolean;
  /** Draws the ring inside the host's bounds by this many dp. */
  inset?: number;
  radius?: number | string;
  over?: M3FocusRingOver;
  /** Escape hatch — pass a `theme.vars.*` reference only, never a literal. */
  color?: string;
  width?: number;
  style?: React.CSSProperties;
}
export declare const M3FocusRing: React.FC<M3FocusRingProps>;

export interface M3FocusRingState {
  visible: boolean;
  handlers: { onFocus: React.FocusEventHandler; onBlur: React.FocusEventHandler };
}
/** `pinnedState === 'focused'` forces the ring on, so a spec sheet can render a focused body at rest. */
export declare function useFocusRing(pinnedState?: string): M3FocusRingState;
export default M3FocusRing;
