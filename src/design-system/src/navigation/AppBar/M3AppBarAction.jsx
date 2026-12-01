import * as React from 'react';
import { useM3Theme } from '../../foundations/useM3Theme.js';
import { M3Icon } from '../../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../../foundations/m3-motion.js';

/* M3AppBarAction — one icon-only action inside an app bar.
   app-bars.md · Accessibility: "48 × 48 dp minimum target for every action, regardless of the
   icon's drawn size" and "Icon-only actions need an aria-label and a tooltip with the same words".
   The target box is the token target (spacing 12 = 48); the glyph stays at spacing 6 = 24.
   Every colour is theme.vars.*; every dimension is a spacing token. */
export function M3AppBarAction({
  icon,
  label,
  state = 'enabled',
  color,
  onClick,
  children,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;
  const st = theme.m3.state;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';
  const ink = color || theme.vars.palette.m3.onSurfaceVariant;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      style={{
        appearance: 'none',
        border: 'none',
        margin: 0,
        padding: 0,
        width: sp[12],
        height: sp[12],
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: theme.m3.shape.full,
        backgroundColor: stateLayerColor(ink, stateOpacity(live, st)),
        color: ink,
        opacity: disabled ? st.disabledContent : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        outline: live === 'focused' ? theme.vars.palette.m3.secondary + ' solid ' + sp[1] / 2 : 'none',
        outlineOffset: 0,
        transition: effectsTransition(theme, 'background-color'),
        ...style
      }}
      {...rest}
    >
      {children || <M3Icon name={icon} size={sp[6]} />}
    </button>
  );
}
export default M3AppBarAction;
