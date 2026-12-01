import * as React from 'react';

export interface M3ListAccordionButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Collapse affordance (filled `surface-container`, keyboard_arrow_up) when true; Expand otherwise. */
  expanded?: boolean;
  /** Pin one of the kit's states for specimens: 'enabled' | 'hovered' | 'focused' | 'pressed'. */
  state?: 'enabled' | 'hovered' | 'focused' | 'pressed';
  /** Accessible name; defaults to Expand/Collapse. */
  label?: string;
  onToggle?: React.MouseEventHandler<HTMLButtonElement>;
  /** .fig node id override for proof boards. */
  node?: string;
}

export declare const ACCORDION_BUTTON_MEASURED: {
  frame: { w: number; h: number; r: number };
  content: { size: number; r: number };
  icon: number;
  glyph: { expand: string; collapse: string };
  nodes: Record<string, Record<string, string>>;
};
export declare const ACCORDION_BUTTON_VARIANTS: Array<{ node: string; type: string; state: string }>;
export declare function M3ListAccordionButton(props: M3ListAccordionButtonProps): JSX.Element;
export default M3ListAccordionButton;
