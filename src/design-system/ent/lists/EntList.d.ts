import * as React from 'react';

/** Built on MUI List / ListItem / ListItemButton / ListItemText. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * List — a continuous vertical collection (DESIGN.md §3.12). Rows are uniform height; virtualize beyond 100 items.
 * Use a table instead when column alignment is needed.
 */
export interface EntListProps extends React.HTMLAttributes<HTMLUListElement> {
  /** The kit's list density ladder: 0 / -2 / -4. Each step removes 4 dp of row height. */
  density?: 0 | -2 | -4;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntList(props: EntListProps): JSX.Element;

/** Sticky-capable group heading — title-small, on-surface-variant, 56 dp row. */
export declare function EntListSubheader(props: React.HTMLAttributes<HTMLLIElement>): JSX.Element;

/** One list row. Passing onClick makes the row a button; don't also put controls inside it. */
export interface EntListItemProps extends React.HTMLAttributes<HTMLLIElement> {
  /** The most identifying information, first. body-large. */
  headline: React.ReactNode;
  supportingText?: React.ReactNode;
  /** label-small, on-surface-variant, tabular numerals. */
  trailingText?: React.ReactNode;
  leadingIcon?: string;
  /** Monogram text for the 40 dp avatar slot. */
  leadingAvatar?: string;
  /** 56 dp leading image. */
  leadingImage?: { src: string; alt?: string };
  /** Arbitrary leading control — checkbox, radio or switch. */
  leading?: React.ReactNode;
  /** One trailing action per row, or a row overflow menu. */
  trailing?: React.ReactNode;
  lines?: 1 | 2 | 3;
  selected?: boolean;
  density?: 0 | -2 | -4;
  onClick?: React.MouseEventHandler;
}
export declare function EntListItem(props: EntListItemProps): JSX.Element;

/** A group heading inside a list. Sentence case, never a sentence — see the writing rules in readme.md. */
export interface EntListSubheaderProps extends React.HTMLAttributes<HTMLLIElement> {
  children?: React.ReactNode;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntListSubheader(props: EntListSubheaderProps): JSX.Element;
