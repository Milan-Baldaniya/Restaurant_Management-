import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3Divider } from '../containment/M3Divider.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3SearchView — the kit's four "Search view" pairs (Configuration=Input text / Supporting text).
   TARGET VERIFIED AGAINST THE .fig FIRST: **8** symbols in four geometry classes, enumerated
   2026-08-16 — the axes are DERIVED FROM THE MEASURED ROOTS and the two node bands (52977 = the
   older M3 generation, 59178 = Expressive), agreeing with the page's docked/full-screen layout
   frames:
   · m3 · full-screen   52977:34043 / 34058 — 412 wide FULL-BLEED (r0), header 72 (r28 fill),
     1 dp divider, results 216 (72-high rows), `surface-container-high` throughout.
   · m3 · docked        52977:33986 / 34001 — 360 (min 360 · max 720) r28, header 56 pad 4,
     minHeight 129.
   · expressive · full-screen  59178:4964 / 4979 — 412×250 (min 360 · max 720) r16 gap 2,
     header 56 pad-inline 12 holding the 56 r28 bar (pad 5/4), results 192.
   · expressive · docked       59178:4993 / 5010 — 360×250 (min 360 · max 720), header = the
     56 r28 bar itself, results 192 r12 (rows minHeight 72).
   Configuration: Input text = the typed query, ink `on-surface`; Supporting text = the hint,
   ink `on-surface-variant`. Header leading = the file's `arrow_back` standard icon-button 48;
   query 16/24 w400. Results are a CHILDREN SLOT (the file's rows are generic list rows — proofs
   compose the proven M3ListItem).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SEARCH_VIEW_MEASURED = {
  'm3:full-screen': { width: 412, radius: 0, headerH: 72, headerPad: '0px', barRadius: 28, resultsMin: 216, divider: true },
  'm3:docked': { width: 360, radius: 28, headerH: 56, headerPad: '4px', barRadius: 28, resultsMin: 73, divider: true },
  'expressive:full-screen': { width: 412, radius: 16, headerH: 56, headerPad: '0 12px', barRadius: 28, resultsMin: 192, divider: false, gap: 2 },
  'expressive:docked': { width: 360, radius: 0, headerH: 56, headerPad: '0px', barRadius: 28, resultsMin: 192, divider: false, resultsRadius: 12 },
  minWidth: 360, maxWidth: 720,
  query: { size: 16, lh: 24, w: 400, ls: 0.5 },
  glyph: { leading: 'ArrowBack' }
};

export const SEARCH_VIEW_VARIANTS = [
  { node: '52977:34043', generation: 'm3', layout: 'full-screen', configuration: 'input-text' },
  { node: '52977:34058', generation: 'm3', layout: 'full-screen', configuration: 'supporting-text' },
  { node: '52977:33986', generation: 'm3', layout: 'docked', configuration: 'input-text' },
  { node: '52977:34001', generation: 'm3', layout: 'docked', configuration: 'supporting-text' },
  { node: '59178:4964', generation: 'expressive', layout: 'full-screen', configuration: 'input-text' },
  { node: '59178:4979', generation: 'expressive', layout: 'full-screen', configuration: 'supporting-text' },
  { node: '59178:4993', generation: 'expressive', layout: 'docked', configuration: 'input-text' },
  { node: '59178:5010', generation: 'expressive', layout: 'docked', configuration: 'supporting-text' }
];

export function verifySearchView() {
  const nodes = new Set(SEARCH_VIEW_VARIANTS.map((v) => v.node));
  const combos = new Set(SEARCH_VIEW_VARIANTS.map((v) => v.generation + ':' + v.layout + ':' + v.configuration));
  const ok = SEARCH_VIEW_VARIANTS.length === 8 && nodes.size === 8 && combos.size === 8 &&
    new Set(SEARCH_VIEW_VARIANTS.map((v) => v.generation)).size === 2 &&
    new Set(SEARCH_VIEW_VARIANTS.map((v) => v.layout)).size === 2 &&
    new Set(SEARCH_VIEW_VARIANTS.map((v) => v.configuration)).size === 2;
  return { ok, count: 8, uniqueNodes: nodes.size, bands: ['52977:33986…34058', '59178:4964…5010'] };
}

export function M3SearchView({
  generation = 'expressive',
  layout = 'docked',
  configuration = 'supporting-text',
  queryText,
  hintText = 'Hinted search text',
  onBack,
  ariaLabel = 'Search results',
  node,
  style,
  children,
  ...rest
}) {
  const theme = useM3Theme();
  const ts = theme.typography, v = theme.vars.palette.m3;
  const m = SEARCH_VIEW_MEASURED, g = m[generation + ':' + layout], q = m.query;
  const isInput = configuration === 'input-text';
  const text = isInput ? (queryText != null ? queryText : 'Input') : hintText;
  const ink = isInput ? v.onSurface : v.onSurfaceVariant;
  const bar = (
    <div data-m3-searchview-bar="" style={{ boxSizing: 'border-box', height: 56, borderRadius: g.barRadius,
      backgroundColor: v.surfaceContainerHigh, display: 'flex', alignItems: 'center', gap: 4,
      padding: generation === 'expressive' ? '5px 4px' : '4px', alignSelf: 'stretch', flexGrow: g.headerH === 72 ? 1 : undefined }}>
      <M3IconButton generation="standard" icon={m.glyph.leading} label="Back" onClick={onBack} />
      <span data-m3-searchview-query="" style={{ flexGrow: 1, fontFamily: ts.fontFamily, fontSize: q.size,
        lineHeight: q.lh + 'px', fontWeight: q.w, letterSpacing: q.ls + 'px', color: ink, whiteSpace: 'nowrap',
        overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</span>
      <M3IconButton generation="standard" icon="Close" label="Clear" />
    </div>
  );
  return (
    <section
      aria-label={ariaLabel}
      data-m3-searchview={generation + ':' + layout}
      data-m3-configuration={configuration}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: g.width, minWidth: m.minWidth, maxWidth: m.maxWidth,
        borderRadius: g.radius, overflow: 'hidden', backgroundColor: v.surfaceContainerHigh,
        display: 'flex', flexDirection: 'column', gap: g.gap || 0, ...style }}
      {...rest}
    >
      <div data-m3-searchview-header="" style={{ boxSizing: 'border-box', height: g.headerH,
        display: 'flex', alignItems: 'center', padding: g.headerPad, alignSelf: 'stretch', flexShrink: 0 }}>
        {bar}
      </div>
      {g.divider && <M3Divider />}
      <div data-m3-searchview-results="" style={{ minHeight: g.resultsMin, alignSelf: 'stretch',
        borderRadius: g.resultsRadius || 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </section>
  );
}

export default M3SearchView;
