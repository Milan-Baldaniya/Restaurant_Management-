import * as React from 'react';

export type M3TabBand = 'primary-stacked' | 'primary-icon' | 'primary-label' | 'secondary-label' | 'secondary-inline';
export type M3TabState = 'enabled' | 'hovered' | 'focused' | 'pressed';

/** The kit's Tabs family — 50 symbols (54563:40024…40422): 10 bar configurations
 *  (Fixed|Scrollable × Primary|Secondary × Layout — Secondary ships NO icon-only) and 5 item bands
 *  × Selected ×2 × State ×4. Primary indicator: 20×3 `primary` pill; secondary: full-width 2px
 *  underline. Unselected labels promote on-surface-variant → on-surface on interaction (file-read).
 *  The bar draws ONE indicator and slides it between tabs on the motion tokens. */
export interface M3TabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  band?: M3TabBand;
  selected?: boolean;
  /** Pin a kit state (specimens). Omit for live hover/focus/press. */
  state?: M3TabState;
  label?: string;
  /** Glyph name; defaults to the kit's stars / stars_filled pair. */
  icon?: string;
  /** false inside M3Tabs — the bar draws the moving indicator. */
  ownIndicator?: boolean;
  node?: string;
  style?: React.CSSProperties;
}

export interface M3TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style' | 'onChange'> {
  configuration?: 'fixed' | 'scrollable';
  /** The visual style axis (Primary | Secondary) — named `variant` so the CSS `style` prop stays free. */
  variant?: 'primary' | 'secondary';
  style?: React.CSSProperties;
  layout?: 'label-icon' | 'label' | 'icon';
  tabs?: Array<string | { label: string; icon?: string }>;
  /** Pin the selection (specimens). Omit for live click/keyboard with indicator motion. */
  selectedIndex?: number;
  defaultIndex?: number;
  onChange?: (index: number) => void;
  reducedMotion?: boolean;
  ariaLabel?: string;
  node?: string;
}

export declare function M3Tab(props: M3TabProps): JSX.Element;
export declare function M3Tabs(props: M3TabsProps): JSX.Element;

export declare const TABS_MEASURED: Record<string, any>;
export declare const TAB_BANDS: M3TabBand[];
export declare const TABS_BAR_VARIANTS: Array<{
  node: string; configuration: 'fixed' | 'scrollable'; style: 'primary' | 'secondary';
  layout: 'label-icon' | 'label' | 'icon';
}>;
export declare const TAB_ITEM_VARIANTS: Array<{
  node: string; band: M3TabBand; selected: boolean; state: M3TabState;
}>;
export declare function verifyTabs(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string; bars: number; items: number;
  noSecondaryIconOnly: boolean;
};

export default M3Tabs;
