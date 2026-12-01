import * as React from 'react';

/** Built on MUI Card / CardHeader / CardActions / CardActionArea. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Card — groups related content and actions about a single subject (DESIGN.md §3.5).
 * Outlined is the default in dense grids. Don't nest cards, don't mix variants in one grid,
 * don't use a card as a page container.
 */
export interface EntCardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'elevated' | 'filled' | 'outlined';
  /** Renders the whole card as a single button. Never combine with interactive children — that is a defect. */
  clickable?: boolean;
  /** Set false for full-bleed media that must reach the card edges. */
  padded?: boolean;
  /** Drag state: 16% state layer and elevation level 4. */
  dragged?: boolean;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntCard(props: EntCardProps): JSX.Element;

/** Card header: title (title-medium), optional subhead (body-medium on-surface-variant) and a trailing slot. */
export interface EntCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: React.ReactNode;
  subhead?: React.ReactNode;
  trailing?: React.ReactNode;
}
export declare function EntCardHeader(props: EntCardHeaderProps): JSX.Element;

/** Card action area — end-aligned, 8 dp padding, 8 dp gap. Never more than 2 actions. */
export declare function EntCardActions(props: React.HTMLAttributes<HTMLDivElement>): JSX.Element;

/** The card's action row. Actions sit at the end of the row; a card carries at most two (DESIGN.md §3.6). */
export interface EntCardActionsProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntCardActions(props: EntCardActionsProps): JSX.Element;
