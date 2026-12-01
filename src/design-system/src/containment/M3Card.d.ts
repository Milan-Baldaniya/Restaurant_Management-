import * as React from 'react';

export type M3CardVariant = 'outlined' | 'elevated' | 'filled';
export type M3CardLayout = 'stacked' | 'horizontal';
/** The kit's `Layout` axis: a single slot region, or the header/media/text composition. */
export type M3CardContent = 'slot' | 'media-text';
export type M3CardState = 'enabled' | 'hovered' | 'focused' | 'pressed' | 'dragged';

export interface M3CardProps {
  variant?: M3CardVariant;
  layout?: M3CardLayout;
  content?: M3CardContent;
  /** `enabled` tracks the pointer when `interactive`; any other value pins the state for a spec sheet. */
  state?: M3CardState;
  /** The whole card is one target, or none of it is — never "mostly clickable". */
  interactive?: boolean;
  headline?: string;
  subhead?: string;
  title?: string;
  subtitle?: string;
  supportingText?: string;
  /** Slots, not variants. Pass real imagery — never an SVG approximation of a photo. */
  avatar?: React.ReactNode;
  media?: React.ReactNode;
  /** At most two. More than two means the card is a screen. */
  actions?: React.ReactNode;
  showHeader?: boolean;
  /** `article`, or `li` in a list. Never a bare `div`. */
  component?: keyof JSX.IntrinsicElements;
  onClick?: React.MouseEventHandler;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare const M3Card: React.FC<M3CardProps>;
/** The file's fixed frame, for reference only — the component pins none of it (#58). */
export declare const CARD_MEASURED: {
  frame: { width: number; stackedHeight: number; horizontalSlotHeight: number };
  headerRow: { height: number; contentWidth: number; textWidth: number };
  mediaHeight: number;
  mediaRatio: number;
};
export default M3Card;
