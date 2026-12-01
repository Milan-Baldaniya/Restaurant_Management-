import * as React from 'react';

export type M3SearchViewGeneration = 'm3' | 'expressive';
export type M3SearchViewLayout = 'full-screen' | 'docked';
export type M3SearchViewConfiguration = 'input-text' | 'supporting-text';

export interface M3SearchViewProps extends Omit<React.HTMLAttributes<HTMLElement>, 'style'> {
  generation?: M3SearchViewGeneration;
  layout?: M3SearchViewLayout;
  /** Input text = the typed query (on-surface); Supporting text = the hint (on-surface-variant). */
  configuration?: M3SearchViewConfiguration;
  queryText?: string;
  hintText?: string;
  onBack?: () => void;
  ariaLabel?: string;
  node?: string;
  style?: React.CSSProperties;
  /** The results slot — the file's rows are generic list rows; compose M3ListItem. */
  children?: React.ReactNode;
}

export declare const SEARCH_VIEW_MEASURED: Record<string, any>;
export declare const SEARCH_VIEW_VARIANTS: Array<{ node: string; generation: M3SearchViewGeneration; layout: M3SearchViewLayout; configuration: M3SearchViewConfiguration }>;
export declare function verifySearchView(): { ok: boolean; count: number; uniqueNodes: number; bands: string[] };
export declare function M3SearchView(props: M3SearchViewProps): React.ReactElement;
export default M3SearchView;
