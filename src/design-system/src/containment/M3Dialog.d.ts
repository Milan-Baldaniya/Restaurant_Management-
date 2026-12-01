import * as React from 'react';

export type M3DialogSet = 'expressive' | 'legacy';
export type M3DialogType = 'basic' | 'list' | 'scrollable';

export interface M3DialogProps {
  /** `expressive` is the current generation (node range 58108) and covers BASIC only. */
  set?: M3DialogSet;
  /** `list` and `scrollable` exist only in the legacy set and are CURRENT — they have no Expressive
   *  successor, so they are not deprecated. The legacy `basic` IS deprecated (#210). */
  type?: M3DialogType;
  /** Expressive only — the fill. Ignored by the legacy set. */
  elevation?: 'high' | 'highest';
  /** Centres the content block; without it everything aligns to the start (measured, not a preference). */
  showIcon?: boolean;
  icon?: string;
  headline?: string;
  supportingText?: string;
  options?: string[];
  selected?: string;
  /** `true` renders `role="alertdialog"` — a decision that blocks everything else. */
  urgent?: boolean;
  /** Defaults to on for list types, off for basic — as the file ships them. */
  showDivider?: boolean;
  dismissLabel?: string;
  confirmLabel?: string;
  onDismiss?: React.MouseEventHandler | ((e: KeyboardEvent) => void);
  onConfirm?: React.MouseEventHandler<HTMLButtonElement>;
  onSelect?: (option: string) => void;
  /** Renders the dimming scrim around the dialog. `aria-hidden` — it dims, it does not announce. */
  showScrim?: boolean;
  style?: React.CSSProperties;
}
export declare const M3Dialog: React.FC<M3DialogProps>;
/** The 10 bodies the .fig ships, across two sets. */
export declare const DIALOG_VARIANTS: Array<{ set: M3DialogSet; type: M3DialogType; elevation?: string; icon: boolean }>;
export declare const DIALOG_MEASURED: Record<string, number>;
export default M3Dialog;
