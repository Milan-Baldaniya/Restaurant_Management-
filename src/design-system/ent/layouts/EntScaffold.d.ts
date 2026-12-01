import * as React from 'react';
import type { EntNavItem } from '../navigation/EntNavigationRail';
import type { EntWindowSizeClass } from './EntGrid';

/**
 * The application scaffold (DESIGN.md §1.6.2). Orchestrates the top app bar, the adaptive navigation
 * surface, a FAB slot, a snackbar host and the single scrolling content canvas.
 *
 * The scaffold owns the ONLY scroll container in the app — that is what makes the app bar's scroll
 * state reliable, and what stops nested scrollbars appearing on dense screens.
 */
export interface EntScaffoldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'title'> {
  /** Page title — becomes the page h1. Omit to render no app bar. */
  title?: React.ReactNode;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  appBarSize?: 'small' | 'medium' | 'large';
  /** Center-aligned top app bar profile. Compact windows only, per M3. */
  centeredAppBar?: boolean;
  items?: EntNavItem[];
  sections?: Array<{ headline?: string; items: EntNavItem[] }>;
  value?: string;
  onChange?: (value: string) => void;
  drawerFrom?: EntWindowSizeClass;
  brand?: React.ReactNode;
  /** FAB slot — floats above the content canvas, clearing the bottom bar on compact. */
  fab?: React.ReactNode;
  /** Snackbar host. Render an EntSnackbar here so alerts sit above every surface. */
  snackbar?: React.ReactNode;
  children?: React.ReactNode;
  sx?: any;
}
export declare function EntScaffold(props: EntScaffoldProps): JSX.Element;
