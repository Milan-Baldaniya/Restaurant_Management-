import { useMemo } from 'react';
import M3_ICON_PATHS from './m3-icon-paths.js';
import M3_ICON_PATHS_FULL from './m3-icon-paths.full.js';

/* M3Icon — the library's one icon deliverable. Every component that shows a glyph goes through it;
   none embeds a path of its own.

   RESOLUTION ORDER, most specific first:
     1. anything passed to registerM3Icons()      — a product's own additions
     2. window.M3_ICON_PATHS_FULL                 — the complete 412-glyph kit map, if loaded
     3. m3-icon-paths.js                          — the small default set, always present
   So a page that loads m3-icon-paths.full.js can name ANY of the kit's 412 glyphs with no code
   change; a page that doesn't still gets the common ones. Geometry is the kit's, verbatim.

   Colour is never set here: the path data carries fill="currentColor", so an icon takes the token
   colour its parent set. That is what makes `icon` a slot rather than a picture. */
const registered = {};
registerM3Icons(M3_ICON_PATHS_FULL);

/** Merge more glyphs into the resolver — e.g. registerM3Icons(M3_ICON_PATHS_FULL). */
export function registerM3Icons(map) {
  Object.assign(registered, map || {});
}

/* A "glyph" whose paths carry their own fills is not an icon — it is a rendering of a whole
   component (a keyboard, a checkbox row, a switch) that the kit happened to export alongside the
   icons. It cannot inherit the token colour, so it will not re-theme. See DISCREPANCIES #135. */
function isTokenized(glyph) {
  return !/fill="(?!currentColor)/.test(glyph.body);
}

/**
 * Resolvable glyph names. By default only TOKENIZED icons — the ones that inherit currentColor and
 * therefore re-theme. Pass { includeBaked: true } for the full list including baked-colour artwork.
 */
export function m3IconNames(options) {
  const full = (typeof window !== 'undefined' && window.M3_ICON_PATHS_FULL) || {};
  const all = { ...M3_ICON_PATHS, ...full, ...registered };
  const names = Object.keys(all).filter((n) => (options && options.includeBaked) || isTokenized(all[n]));
  return names.sort();
}

function resolve(name) {
  if (!name) return null;
  if (registered[name]) return registered[name];
  const full = typeof window !== 'undefined' ? window.M3_ICON_PATHS_FULL : null;
  if (full && full[name]) return full[name];
  if (M3_ICON_PATHS[name]) return M3_ICON_PATHS[name];

  const norm = String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const k in registered) {
    if (k.toLowerCase().replace(/[^a-z0-9]/g, '') === norm) return registered[k];
  }
  for (const k in M3_ICON_PATHS) {
    if (k.toLowerCase().replace(/[^a-z0-9]/g, '') === norm) return M3_ICON_PATHS[k];
  }
  return null;
}

export function M3Icon({ name, size, title, style, allowBaked = false, ...rest }) {
  const glyph = resolve(name);
  /* PORT FIX: a fresh { __html } object on every render made React re-assign the SVG's innerHTML on EVERY state change of
     the host component (hover, press, focus). That replaced the glyph's <path> between pointerdown and pointerup, and Chrome
     drops a click whose target node was replaced — so a real mouse press on the glyph of an M3IconButton / M3Fab /
     M3RailItem / chip never produced a click (0 of 5 in the probe). A stable object lets React skip the update. Hook is above
     the early returns so hook order never changes. */
  const glyphBody = glyph ? glyph.body : null;
  const innerHtml = useMemo(() => (glyphBody ? { __html: glyphBody } : null), [glyphBody]);
  if (glyph && !allowBaked && !isTokenized(glyph) && typeof console !== 'undefined') {
    console.warn(
      'M3Icon: "' + name + '" is baked-colour artwork, not a tokenized icon — it will not re-theme ' +
      '(DISCREPANCIES entry 135). Pass allowBaked if that is intended.'
    );
  }
  if (!glyph) {
    /* Never fail silently: a missing glyph rendering nothing reads as "the icon prop is broken". */
    if (typeof console !== 'undefined') {
      console.warn(
        'M3Icon: no glyph named "' + name + '". ' +
        (typeof window !== 'undefined' && window.M3_ICON_PATHS_FULL
          ? 'The full 412-glyph map is loaded, so check the spelling — names are PascalCase kit layer names.'
          : 'Only the default set is loaded; load m3-icon-paths.full.js (or call registerM3Icons) for all 412.')
      );
    }
    return null;
  }
  const px = size == null ? '1em' : size;
  return (
    <svg
      viewBox={glyph.viewBox}
      width={px}
      height={px}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      aria-label={title}
      focusable="false"
      style={{ display: 'block', flexShrink: 0, fill: 'currentColor', ...style }}
      dangerouslySetInnerHTML={innerHtml}
      {...rest}
    />
  );
}
export default M3Icon;
