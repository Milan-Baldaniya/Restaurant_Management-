import * as React from 'react';

/** Built on MUI Chip. MUI is the only component runtime (R2): wrap, theme and constrain — never fork. */

/**
 * Chip — a compact element representing an input, attribute or action (DESIGN.md §3.8).
 * Four types: assistive, filter, input, suggestion. Never a primary button, never navigation,
 * never read-only status (use a status label with an icon). Labels are 1-2 words and never truncate.
 */
export interface EntChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** The kit names the contextual-action type "Assistive", not "Assist". */
  type?: 'assistive' | 'filter' | 'input' | 'suggestion';
  label: string;
  /** Leading Material Symbols glyph, 18 dp. */
  icon?: string;
  /** Monogram text for an input chip's avatar slot. */
  avatar?: string;
  /** Filter/input/suggestion selection — renders the mandatory leading check. */
  selected?: boolean;
  /** Elevated style: surface-container-low + elevation 1 instead of the 1 dp outline. */
  elevated?: boolean;
  /** Input chips only — renders a separately labelled remove control. */
  onRemove?: () => void;
  /** MUI sx override. Themed values only — raw px, hex, ms or cubic-bezier is a lint error (R1). */
  sx?: any;
}
export declare function EntChip(props: EntChipProps): JSX.Element;

/** Chip set. Multiple-rows overflow in expanded windows so no chip is hidden; scrollable is reserved for compact. */
export interface EntChipGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  layout?: 'single-row' | 'multiple-rows';
  label: string;
}
export declare function EntChipGroup(props: EntChipGroupProps): JSX.Element;
