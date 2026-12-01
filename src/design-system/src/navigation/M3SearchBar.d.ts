import * as React from 'react';

/** The file ships NO Focused or Disabled state — the pinned set is exactly E/H/P. */
export type M3SearchBarState = 'enabled' | 'hovered' | 'pressed';

export interface M3SearchBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  /** Pin one of the kit's states. Omit for LIVE interaction (hover/press; keyboard focus ring). */
  state?: M3SearchBarState;
  /** The kit's Show avatar axis: 30 dp monogram avatar (true) or a 2nd trailing icon-button (false). */
  showAvatar?: boolean;
  hintText?: string;
  avatarInitial?: string;
  reducedMotion?: boolean;
  onActivate?: () => void;
  onLeadingClick?: () => void;
  onTrailingClick?: () => void;
  node?: string;
  ariaLabel?: string;
  style?: React.CSSProperties;
}

export declare const SEARCH_BAR_MEASURED: {
  width: number; minWidth: number; maxWidth: number; height: number; radius: number; pad: number;
  contentPadInline: number; hint: { size: number; lh: number; w: number; ls: number };
  iconButton: number; avatarTarget: number; avatar: number;
  glyph: { leading: string; trailing: string };
};
export declare const SEARCH_BAR_VARIANTS: Array<{ node: string; state: M3SearchBarState; showAvatar: boolean }>;
export declare function verifySearchBar(): { ok: boolean; count: number; uniqueNodes: number; states: string[]; frame: string };
export declare function M3SearchBar(props: M3SearchBarProps): React.ReactElement;
export default M3SearchBar;
