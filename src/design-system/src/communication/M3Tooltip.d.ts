import * as React from 'react';

/** The Tooltips family — 3 symbols (54061:33872…33884), the kit's smallest.
 *  PLAIN: min 24 r4 `inverse-surface`, 12/16 text; single hugs + nowrap, multi pins 200 and wraps.
 *  RICH: 312 r12 `surface-container`, level-2 shadow, subhead 14/20 w500 + supporting 14/20 —
 *  both `on-surface-variant` — and a 40-high actions row of the library's TEXT buttons.
 *  A rich tooltip holds buttons, so it is NOT role=tooltip: it ships role="dialog" named by its
 *  subhead. */
export interface M3TooltipProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  type?: 'plain' | 'rich';
  /** Plain only. */
  lines?: 'single' | 'multi';
  text?: string;
  /** Rich only. */
  subhead?: string;
  showSubhead?: boolean;
  primaryAction?: string;
  secondaryAction?: string;
  showActions?: boolean;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  node?: string;
  style?: React.CSSProperties;
}

export declare function M3Tooltip(props: M3TooltipProps): JSX.Element;
export declare const TOOLTIP_MEASURED: Record<string, any>;
export declare const TOOLTIP_VARIANTS: Array<{
  node: string; type: 'plain' | 'rich'; lines: 'single' | 'multi' | null;
}>;
export declare function verifyTooltip(): {
  ok: boolean; count: number; uniqueNodes: number; frame: string;
};

export default M3Tooltip;
