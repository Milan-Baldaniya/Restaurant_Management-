import * as React from 'react';

export interface M3IconGlyph { viewBox: string; body: string }

/**
 * Glyph names are the kit's PascalCase layer names. The default map carries the common set; loading
 * `m3-icon-paths.full.js` (or calling `registerM3Icons`) makes all **412** kit glyphs resolvable —
 * which is what lets every `icon` / `selectedIcon` prop in this library take any glyph in the set.
 */
export type M3IconName = string;

export interface M3IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'name'> {
  name: M3IconName;
  /** Edge length. Pass a token (`theme.m3.spacing[6]`); omitted means `1em`. */
  size?: number | string;
  /** Supply for a meaningful icon; omitted renders `aria-hidden` (correct inside a labelled button). */
  title?: string;
  /** Silence the warning when naming baked-colour artwork on purpose (#135). Such entries do not
   *  re-theme — they carry the kit's own fills rather than inheriting `currentColor`. */
  allowBaked?: boolean;
}
export declare const M3Icon: React.FC<M3IconProps>;
/** Merge additional glyphs into the resolver, e.g. `registerM3Icons(M3_ICON_PATHS_FULL)`. */
export declare function registerM3Icons(map: Record<string, M3IconGlyph>): void;
/** Resolvable names. Default: TOKENIZED icons only (175 of the kit's 412 entries). */
export declare function m3IconNames(options?: { includeBaked?: boolean }): string[];
export default M3Icon;
