import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Switch — Switch. TARGET VERIFIED AGAINST THE .fig FIRST: **20**, one set at 54446:25290–25413.
     `Selected`(True | False) × `State`(Enabled | Hovered | Focused | Pressed | Disabled) × `Icon`(2)

   #215 — PLAIN TRANSCRIPTION, NO REMAP. #111 recorded the kit painting the selected track Google Blue
   #0B57D0. It does not: this set paints `rgb(103,80,164)` = **#6750A4 = primary**, and #0B57D0 appears
   nowhere in `/Switch`. The blue lives in `EntSwitch` under `components/m3` — a different theme's
   EXTRACTION, which is reference-layer, regenerates and does not ship (#126 / #43). So the track maps
   to `primary` as a straight transcription. Calling that a reviewed blue→purple remap would be a false
   provenance claim (#178's class) — the correction is recorded as #215 against #111.

   GEOMETRY (measured, exact)
     track        52 × 32, radius 100
     state layer  40 · target box **48** — #112 holds: this is the one control with a native 48 dp
                  target, so it needs no padded hit area
     selected     handle **24**, on-primary, on a `primary` track
     unselected   handle **16**, `outline`, on `surface-container-highest` with a **2 dp inset outline**
     icon variant handle **24 in BOTH selections** with a 16 dp glyph inset 4 —
                  **so handle size is an axis of ICON, not of selected.** Reading it as a selection cue
                  would make the unselected icon switch render a 16 dp handle it does not have.

   SEMANTICS. A real `role="switch"` with `aria-checked` — not a checkbox, not a button. The control is
   a `<button>` so it is operable by Space and Enter, and any `label` is bound with a genuine
   `<label htmlFor>` rather than sitting adjacent to it (the `EntSwitch` accessibility bug this
   component exists to not repeat).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const SWITCH_MEASURED = {
  track: { width: 52, height: 32 },
  radius: 100,
  stateLayer: 40,
  target: 48,
  handleSelected: 24,
  handleUnselected: 16,
  handleWithIcon: 24,
  glyph: 16,
  outlineWidth: 2,
  focusOffset: 2,     // #217 — the indicator sits 2 dp OUTSIDE the track (56 × 36 against 52 × 32)
  focusWidth: 3
};

export const SWITCH_VARIANTS = [];
[true, false].forEach((selected) => {
  ['enabled', 'hovered', 'focused', 'pressed', 'disabled'].forEach((state) => {
    [false, true].forEach((icon) => SWITCH_VARIANTS.push({ selected, state, icon }));
  });
});

export function M3Switch({
  selected = false,
  state = 'enabled',
  icon = false,
  selectedIcon = 'Check',
  unselectedIcon = 'Close',
  label,
  id,
  onChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const m = SWITCH_MEASURED;
  const auto = React.useId();
  const switchId = id || auto;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state : pressed ? 'pressed' : hovered ? 'hovered' : 'enabled';

  /* Handle size is an axis of ICON, not of selection (#215's geometry note). */
  const handle = icon ? m.handleWithIcon : (selected ? m.handleSelected : m.handleUnselected);
  const trackFill = selected ? v.primary : v.surfaceContainerHighest;
  const handleFill = selected ? v.onPrimary : v.outline;
  const glyphInk = selected ? v.onPrimaryContainer : v.surfaceContainerHighest;
  const layerInk = selected ? v.primary : v.onSurface;
  const layer = stateLayerColor(layerInk, disabled ? 0 : stateOpacity(live, st));

  const control = (
    <button
      type="button"
      role="switch"
      id={switchId}
      aria-checked={selected}
      aria-label={label ? undefined : (selected ? 'On' : 'Off')}
      disabled={disabled}
      onClick={disabled ? undefined : onChange}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      data-m3-switch={(selected ? 'selected' : 'unselected') + '-' + state + (icon ? '-icon' : '')}
      data-m3-selected={String(selected)}
      data-m3-state={state}
      style={{
        appearance: 'none',
        margin: 0,
        padding: 0,
        /* #112 — the native 48 dp target. No padded hit area is added because none is needed. */
        width: m.target,
        height: m.target,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        border: 'none',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? st.disabledContent : 1,
        position: 'relative',
        ...style
      }}
      {...rest}
    >
      <span
        data-m3-switch-track=""
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          width: m.track.width,
          height: m.track.height,
          borderRadius: m.radius,
          backgroundColor: trackFill,
          boxShadow: selected ? 'none' : 'inset 0 0 0 ' + m.outlineWidth + 'px ' + v.outline,
          display: 'flex',
          alignItems: 'center',
          /* Phase M/M3: the handle rides an interpolable TRANSFORM on the spatialFast spring (the
             old justifyContent flip was a hard cut — MR2). */
          transition: effectsTransition(theme, 'background-color')
        }}
      >
        {/* The state layer is 40 dp and centred on the HANDLE, so it travels with it. */}
        <span aria-hidden="true" style={{
          position: 'absolute',
          left: 0,
          top: '50%',
          transform: 'translate(' + (selected ? m.track.width - 0.75 * m.stateLayer : -0.25 * m.stateLayer) + 'px, -50%)',
          width: m.stateLayer,
          height: m.stateLayer,
          borderRadius: theme.m3.shape.full,
          backgroundColor: layer,
          pointerEvents: 'none',
          transition: spatialTransition(theme, 'transform', 'fast')
        }} />
        <span
          data-m3-switch-handle=""
          style={{
            position: 'absolute',
            left: 0,
            top: '50%',
            transform: 'translate(' + (selected ? m.track.width - (m.track.height - handle) / 2 - handle : (m.track.height - handle) / 2) + 'px, -50%)',
            width: handle,
            height: handle,
            borderRadius: theme.m3.shape.full,
            backgroundColor: handleFill,
            display: 'grid',
            placeItems: 'center',
            color: glyphInk,
            transition: spatialTransition(theme, 'transform', 'fast') + ', ' + spatialTransition(theme, 'width', 'fast') + ', ' + effectsTransition(theme, 'background-color')
          }}
        >
          {icon && <M3Icon name={selected ? selectedIcon : unselectedIcon} size={m.glyph} />}
        </span>
        {/* #217 — the file's indicator is 56 × 36 at −2 / −2: the track grown 2 dp on every side, so
            it reads as a pill around the whole switch rather than a circle around the handle. */}
        {live === 'focused' && !disabled && (
          <span
            aria-hidden="true"
            data-m3-focus-ring=""
            style={{
              position: 'absolute',
              inset: -m.focusOffset,
              borderRadius: m.radius,
              border: m.focusWidth + 'px solid ' + v.secondary,
              pointerEvents: 'none'
            }}
          />
        )}
      </span>
    </button>
  );

  if (!label) return control;
  return (
    <span data-m3-switch-field="" style={{ display: 'inline-flex', alignItems: 'center', gap: sp[3] }}>
      {control}
      {/* A REAL binding, not adjacency — clicking the words toggles the switch and screen readers
          announce the two as one control. This is the EntSwitch defect, not repeated. */}
      <label htmlFor={switchId} style={{ ...theme.typography.bodyLarge, color: v.onSurface, cursor: disabled ? 'not-allowed' : 'pointer' }}>
        {label}
      </label>
    </span>
  );
}

export default M3Switch;
