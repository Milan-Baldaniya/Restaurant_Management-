/* m3-state-layer.js — the one place a state layer is composed.
   M3 state layers are the role colour at a token opacity over the container. Both inputs are
   tokens: `colorVar` is a theme.vars.* reference, `opacity` a theme.m3.state.* value. Nothing here
   names a colour or a number of its own. */
export function stateLayerColor(colorVar, opacity) {
  if (!opacity) return 'transparent';
  return 'color-mix(in srgb, ' + colorVar + ' ' + opacity * 100 + '%, transparent)';
}

/** Resolve which state opacity applies. `forced` wins so a spec sheet can pin a state. */
export function stateOpacity(state, tokens) {
  if (state === 'hovered') return tokens.hover;
  if (state === 'focused') return tokens.focus;
  if (state === 'pressed') return tokens.pressed;
  if (state === 'dragged') return tokens.dragged;
  return 0;
}
export default stateLayerColor;
