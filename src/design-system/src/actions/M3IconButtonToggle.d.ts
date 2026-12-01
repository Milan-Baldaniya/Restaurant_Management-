import * as React from 'react';
import { M3IconName } from '../foundations/M3Icon';
import { M3IconButtonSize, M3IconButtonWidth, M3IconButtonState } from './M3IconButton';

/** All four kit generations (leaf 4 complete, 1,200 variants).
 *  `standard` is ink-only — no container in either state.
 *  `outline` carries a 1–2 dp stroke unselected and INVERTS to `inverse-surface` selected, dropping
 *  the stroke; the stroke role is `outline`, not the kit's `outline-variant` (#133).
 *  `tonal` deepens within one family (secondary-container → secondary) rather than inverting. */
export type M3IconButtonToggleGeneration = 'filled' | 'standard' | 'outline' | 'tonal';

export interface M3IconButtonToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style' | 'type' | 'onChange'> {
  generation?: M3IconButtonToggleGeneration;
  size?: M3IconButtonSize;
  /** Kit axis `type`, renamed to match every other button leaf (#51). */
  shape?: 'round' | 'square';
  /** Changes the visual container only — the 48 dp target box is unaffected (#34.7). */
  width?: M3IconButtonWidth;
  state?: M3IconButtonState;
  /** Carried by `aria-pressed` AND the paired glyph — never by colour alone. */
  selected?: boolean;
  /** Unselected glyph — ANY of the kit's 412. Defaults to `Stars`; the default is only a default. */
  icon?: M3IconName | string;
  /** Selected glyph — independently settable, so the M3 pattern works: an outline glyph unselected
   *  and its filled twin selected (`Bookmark` → `BookmarkFilled`, `Star` → `StarFilled`,
   *  `Stars` → `StarsFilled`). This is the non-colour selection cue; do not set both to the same
   *  glyph. */
  selectedIcon?: M3IconName | string;
  /** Becomes `aria-label` and the tooltip; falls back to the icon name. */
  label?: string;
  showFocusIndicator?: boolean;
  morph?: boolean;
  onChange?: (next: boolean) => void;
  style?: React.CSSProperties;
}
export declare const M3IconButtonToggle: React.FC<M3IconButtonToggleProps>;
export default M3IconButtonToggle;
