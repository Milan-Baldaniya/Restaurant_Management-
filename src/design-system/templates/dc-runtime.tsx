// Two tiny helpers that reproduce the DOM the source's template runtime (support.js) emits, so the
// ports keep the same element nesting as the baseline renders. Both are layout-inert except ScHost
// when it carries a positional host style (see below).

import * as React from 'react';

/**
 * `{{ expr }}` text interpolation. support.js `walkText` (support.js:603-607) renders every
 * interpolated value as `<span class="sc-interp">String(v)</span>`; `undefined`, `null` and booleans
 * render nothing. The class has no CSS of its own (only `.sc-missing` / `.sc-unresolved` variants do),
 * so the span is an inline wrapper with no visual effect. The baseline landmark JSON lists these
 * spans (e.g. `span||ERROR 404`), which is why they are kept.
 */
export function Interp({ children }: { children?: string | number | boolean | null }) {
  if (children === undefined || children === null || typeof children === 'boolean') return null;
  return <span className="sc-interp">{String(children)}</span>;
}

/** The only style properties the runtime forwards from an `x-import`'s `style` attribute. */
export type HostStyle = Pick<
  React.CSSProperties,
  'position' | 'left' | 'right' | 'top' | 'bottom' | 'inset' | 'width' | 'height' | 'zIndex' | 'transform'
>;

/**
 * The wrapper the runtime puts around EVERY `x-import` (support.js:725-731, 768):
 * `<div class="sc-host-x" style={hostStyle || { display: 'contents' }}>`.
 *
 * `hostStyle` is the subset of the x-import's `style` attribute that falls in HOST_STYLE_PROPS
 * (support.js:445-456: position, left, right, top, bottom, inset, width, height, z-index, transform).
 * Everything else in that `style` attribute (flex, border-*, background, border-radius ...) is
 * DISCARDED by the runtime and never reaches the imported component. That is why, for example, the
 * `width:100%` on the form text fields only widens this wrapper while the field itself stays 210 px.
 * With no host style the wrapper is `display: contents`, i.e. layout-inert.
 */
export function ScHost({ hostStyle, children }: { hostStyle?: HostStyle; children?: React.ReactNode }) {
  return (
    <div className="sc-host-x" style={hostStyle ?? { display: 'contents' }}>
      {children}
    </div>
  );
}
