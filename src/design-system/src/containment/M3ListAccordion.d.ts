import * as React from 'react';
import { M3ListLeading, M3ListState } from './M3ListItem';

export interface M3ListAccordionProps {
  /** `Accordion=Collapsed | Expanded` — the file's only axis. */
  expanded?: boolean;
  /** Pins the visual state for a spec sheet; `disabled` also blocks the toggle. */
  state?: M3ListState;
  headlineText?: string;
  supportingLineText?: string;
  supportingText?: boolean;
  /** The disclosed body. **Not** from the kit: its accordion symbols carry no region (#270). */
  detailText?: string;
  children?: React.ReactNode;
  leading?: M3ListLeading;
  /** The .fig node — required by the EXISTENCE pass (#223). */
  node?: string;
  /** Base for the header/region id pair; generated when omitted. */
  id?: string;
  onToggle?: (expanded: boolean) => void;
  style?: React.CSSProperties;
}
export declare const M3ListAccordion: React.FC<M3ListAccordionProps>;
/** The 2 [node, expanded] pairs the .fig ships. */
export declare const ACCORDION_VARIANTS: Array<[string, boolean]>;
export declare const ACCORDION_MEASURED: { specimenWidth: number; specimenHeight: number; buttonWidth: number };
export default M3ListAccordion;
