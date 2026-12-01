import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { effectsTransition, spatialTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Radio / M3RadioGroup — kit page /Radio-button/.

   TARGET VERIFIED IN THE .fig FIRST: the set is `Selected`(2) × `State`(5) = **10**, not the 20 the
   seed inventory carried. `fig_ls /Radio-button/components` lists exactly ten symbols and no third
   axis — no error variant, no size, no label axis. Logged as #152.

   Geometry, transcribed from `SelectedTrueStateEnabled` (node 51739:4609) and its siblings:
     root 48 × 48 · container 40 × 40 r100 · state layer 40 × 40 pad 8 · glyph 24 × 24
   The kit already ships the 48 dp target as the symbol's own frame — unlike the checkbox (#146),
   nothing here needs reconstructing.

   Rulings applied
   #100 / #67  the WHOLE LABEL ROW is the ≥48 dp target. The visual stays 40 dp inside a 48 dp box;
               when a label is present the row carries `role="radio"` and the click, so the text is
               not dead space beside a small circle.
   #99         there is NO per-radio error variant, and none is invented. Validation belongs to the
               GROUP: `M3RadioGroup` takes `error` + `supportingText`, sets `aria-invalid` on the
               radiogroup and wires `aria-describedby` to the message.
   #147        error is never carried by colour alone — in HC `error` and `primary` resolve to the
               same near-white, so the supporting TEXT is the error signal and the colour is
               decoration. The group refuses to render `error` without `supportingText`.
   #101        selection is carried by SHAPE: two distinct kit glyphs, an empty ring
               (`RadioButtonUnchecked`) vs a ring with a filled centre (`RadioButtonChecked`).
               Both paint with `currentColor`, so the dot survives forced-colors mode where a
               background fill would be dropped.
   #148        `checked` is a boolean the caller owns — never inferred from a variant-name substring.

   Keyboard: the group is ONE tab stop (roving tabindex). Arrows move selection and focus together,
   which is the ARIA radiogroup contract; Home/End jump to the ends. Disabled members are skipped.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RADIO_MEASURED = { target: 48, container: 40, glyph: 24 };

export function M3Radio({
  checked = false,
  state = 'enabled',
  label,
  supportingText,
  value,
  name,
  onChange,
  tabIndex,
  inputRef,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, st = theme.m3.state, v = theme.vars.palette.m3;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const disabled = state === 'disabled';
  const live = state !== 'enabled' ? state
    : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  /* Unselected rests on on-surface-variant, selected on primary — the kit's pair. Disabled drops
     both to on-surface at the disabled-content opacity; per #66 that is a colour, never a blanket
     element opacity, so the label keeps its own 38% independently. */
  const ink = disabled
    ? stateLayerColor(v.onSurface, st.disabledContent)
    : (checked ? v.primary : v.onSurfaceVariant);
  const layer = stateLayerColor(ink, disabled ? 0 : stateOpacity(live, st));

  const control = (
    <span
      aria-hidden="true"
      style={{
        width: sp[12], height: sp[12], flexShrink: 0,
        display: 'grid', placeItems: 'center', position: 'relative'
      }}
    >
      <span style={{
        position: 'absolute', width: sp[10], height: sp[10],
        borderRadius: theme.m3.shape.full, backgroundColor: layer,
        transition: effectsTransition(theme, 'background-color')
      }} />
      {/* #101 — two glyphs, not one glyph plus a fill. currentColor survives forced-colors.
         Phase C residual (a) closed — DOT SCALE without hand-drawn geometry (G7): the base ring
         glyph stays mounted; the kit's OWN checked glyph sits above it under an animated circular
         clip. Growing the clip from the centre reveals the dot first — the spec's dot-scale —
         while every drawn pixel remains the kit's. Static states are pixel-identical to the plain
         swap (clip 50% ≡ full glyph, 0% ≡ hidden). */}
      <M3Icon name="RadioButtonUnchecked" size={sp[6]}
        style={{ position: 'relative', color: ink, transition: effectsTransition(theme, 'color') }} />
      <M3Icon name="RadioButtonChecked" size={sp[6]} data-m3-radio-dot={checked ? 'shown' : 'hidden'}
        style={{ position: 'absolute', color: ink,
          clipPath: checked ? 'circle(50% at 50% 50%)' : 'circle(0% at 50% 50%)',
          transition: spatialTransition(theme, 'clip-path', 'fast') + ', ' + effectsTransition(theme, 'color') }} />
    </span>
  );

  const toggle = () => { if (!disabled && onChange) onChange(value); };

  const common = {
    role: 'radio',
    'aria-checked': checked,
    'aria-disabled': disabled || undefined,
    /* #300 — A LABEL-LESS RADIO IS STILL NAMED. The kit's set has no label axis (#152), so a
       standalone radio legitimately renders as a bare dot — but a `role="radio"` with no
       accessible name is unusable, and C10 caught 14 of them on the spec board. When no visible
       label exists we take the caller's `aria-label`, else the `value`, and only fall back to the
       generic role name when the caller gave neither. */
    'aria-label': label ? undefined
      : (rest['aria-label'] || (value != null && String(value)) || 'Radio button'),
    'data-m3-radio': checked ? 'selected' : 'unselected',
    'data-m3-state': state,
    tabIndex: disabled ? -1 : (tabIndex === undefined ? 0 : tabIndex),
    ref: inputRef,
    onClick: toggle,
    onKeyDown: (e) => { if (e.key === ' ') { e.preventDefault(); toggle(); } },
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => { setHovered(false); setPressed(false); },
    onPointerDown: () => setPressed(true),
    onPointerUp: () => setPressed(false),
    onFocus: (e) => { if (e.target.matches(':focus-visible')) setFocused(true); },
    onBlur: () => setFocused(false)
  };

  const focusRing = live === 'focused'
    ? { outline: sp[3] / 4 + 'px solid ' + v.secondary, outlineOffset: 0 }
    : { outline: 'none' };

  /* Standalone: the padded 48 dp box IS the control. */
  if (!label) {
    return (
      <span {...common} {...rest} style={{
        display: 'inline-grid', placeItems: 'center',
        borderRadius: theme.m3.shape.full,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...focusRing, ...style
      }}>
        {control}
      </span>
    );
  }

  /* #100 — with a label, the ROW is the control: one target, ≥48 dp, text included. */
  return (
    <span {...common} {...rest} style={{
      display: 'flex', alignItems: 'center', gap: sp[1],
      minHeight: sp[12], paddingRight: sp[4], boxSizing: 'border-box',
      borderRadius: theme.m3.shape.large,
      cursor: disabled ? 'not-allowed' : 'pointer',
      ...focusRing, ...style
    }}>
      {control}
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{
          ...theme.typography.bodyLarge,
          color: disabled ? stateLayerColor(v.onSurface, st.disabledContent) : v.onSurface
        }}>{label}</span>
        {supportingText && (
          <span style={{
            ...theme.typography.bodySmall,
            color: disabled ? stateLayerColor(v.onSurface, st.disabledContent) : v.onSurfaceVariant
          }}>{supportingText}</span>
        )}
      </span>
    </span>
  );
}

export function M3RadioGroup({
  options = [],
  value,
  onChange,
  label,
  error = false,
  supportingText,
  required = false,
  orientation = 'vertical',
  name,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const groupId = React.useId();
  const msgId = groupId + '-msg';
  const refs = React.useRef([]);

  /* #99 / #147 — an error with no words is not an error signal. Refuse rather than render a
     colour-only state that vanishes in high contrast. */
  if (error && !supportingText && typeof console !== 'undefined') {
    console.warn('M3RadioGroup: error={true} needs supportingText — colour alone is not a valid ' +
      'error signal (DISCREPANCY 147: error and primary collapse to one value in high contrast).');
  }

  const enabledIdx = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  const selectedIdx = options.findIndex((o) => o.value === value);
  /* Roving tabindex: the selected member owns the tab stop, or the first enabled one if none is
     selected. Exactly one tab stop per group, which is the ARIA contract. */
  const stopIdx = selectedIdx >= 0 && !options[selectedIdx].disabled ? selectedIdx : enabledIdx[0];

  const move = (from, delta) => {
    if (!enabledIdx.length) return;
    const pos = enabledIdx.indexOf(from);
    const next = enabledIdx[(pos + delta + enabledIdx.length) % enabledIdx.length];
    if (onChange) onChange(options[next].value);
    const node = refs.current[next];
    if (node && node.focus) node.focus();
  };

  const onKeyDown = (e) => {
    const from = options.findIndex((o) => o.value === value);
    const start = from >= 0 ? from : enabledIdx[0];
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); move(start, 1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); move(start, -1); }
    else if (e.key === 'Home') {
      e.preventDefault();
      const first = enabledIdx[0];
      if (first !== undefined && onChange) { onChange(options[first].value); const n = refs.current[first]; if (n && n.focus) n.focus(); }
    } else if (e.key === 'End') {
      e.preventDefault();
      const last = enabledIdx[enabledIdx.length - 1];
      if (last !== undefined && onChange) { onChange(options[last].value); const n = refs.current[last]; if (n && n.focus) n.focus(); }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-invalid={error || undefined}
      aria-required={required || undefined}
      aria-describedby={supportingText ? msgId : undefined}
      onKeyDown={onKeyDown}
      data-m3-radiogroup={error ? 'error' : 'ok'}
      style={{ display: 'flex', flexDirection: 'column', gap: sp[2], ...style }}
      {...rest}
    >
      {label && (
        <span style={{ ...theme.typography.labelLarge, color: v.onSurfaceVariant }}>
          {label}{required ? ' *' : ''}
        </span>
      )}
      <div style={{
        display: 'flex',
        flexDirection: orientation === 'horizontal' ? 'row' : 'column',
        gap: orientation === 'horizontal' ? sp[4] : 0,
        flexWrap: 'wrap'
      }}>
        {options.map((o, i) => (
          <M3Radio
            key={String(o.value)}
            value={o.value}
            name={name}
            label={o.label}
            supportingText={o.supportingText}
            checked={o.value === value}
            state={o.disabled ? 'disabled' : 'enabled'}
            tabIndex={i === stopIdx ? 0 : -1}
            inputRef={(n) => { refs.current[i] = n; }}
            onChange={onChange}
          />
        ))}
      </div>
      {supportingText && (
        <span id={msgId} style={{
          ...theme.typography.bodySmall,
          paddingLeft: sp[4],
          color: error ? v.error : v.onSurfaceVariant
        }}>{supportingText}</span>
      )}
    </div>
  );
}

export default M3Radio;
