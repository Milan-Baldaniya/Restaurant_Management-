// M3 state layers (DESIGN.md §2.5). The interaction signal is an overlay of the CONTENT colour at a
// fixed opacity — the container colour and the label colour never change.
//
// This exists because MUI's own hover rules fight that model: `.MuiButton-contained:hover` sets
// `background-color: primary.dark`, which wins over a container set through `sx`. A tonal button
// therefore flipped to primary purple on hover while its label stayed `secondary.onContainer` — a
// real contrast failure, and the same trap applies to every component whose container we re-colour.
//
// The overlay is a background-image rather than a ::before element on purpose: background-image
// paints above the background colour but below the content, so it can never cover the label, and it
// needs no stacking context, no `position: relative`, and no ripple-clipping `overflow: hidden`.
const layer = (pct: number) => 'linear-gradient(color-mix(in srgb, currentColor ' + pct + '%, transparent), color-mix(in srgb, currentColor ' + pct + '%, transparent))';

export const STATE_OPACITY = { hover: 8, focus: 10, pressed: 10, dragged: 16 };

/** The overlay itself, for components that must write their own child-selector rules. */
export function stateLayerImage(pct: number) { return layer(pct); }

/**
 * `container` is the resting container style to PIN across every interactive state — pass the same
 * object you spread for the resting appearance. `extra` merges per-state additions (e.g. elevation).
 */
export function stateLayer(container: any = {}, extra: any = {}) {
  const pin: any = { ...container };
  delete pin['&:hover'];
  delete pin['&:active'];
  // Variants with no container of their own (text, outlined) still need one pinned, or MUI's own
  // hover rule paints a 4% primary wash UNDER our 8% state layer — two overlays, neither the M3 value.
  if (pin.bgcolor === undefined && pin.backgroundColor === undefined) pin.backgroundColor = 'transparent';
  return {
    transition: 'background-color 100ms linear, background-image 100ms linear, box-shadow 100ms linear',
    // '&&' doubles the class for specificity. MUI's own variant hover rules are emitted with equal
    // weight and can land later in the sheet, which is why a single '&' loses on text and outlined.
    '&&:hover': { ...pin, backgroundImage: layer(STATE_OPACITY.hover), ...(extra.hover || {}) },
    '&&.Mui-focusVisible': { ...pin, backgroundImage: layer(STATE_OPACITY.focus), ...(extra.focus || {}) },
    '&&:active': { ...pin, backgroundImage: layer(STATE_OPACITY.pressed), ...(extra.pressed || {}) },
    '&&.Mui-disabled': { backgroundImage: 'none' },
  };
}
