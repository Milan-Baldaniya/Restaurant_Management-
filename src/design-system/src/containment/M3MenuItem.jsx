import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor, stateOpacity } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3Badge } from '../communication/M3Badge.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3MenuItem — the menu's row, Expressive generation.
   TARGET VERIFIED AGAINST THE .fig FIRST: **22** symbols — Theme=Standard (58966:4101…4165) and
   Theme=Vibrant (58966:4172…4236), each State=Enabled/Hovered/Focused/Pressed/Disabled × Selected=F/T
   plus State=Active. (The OLDER 5-state trio 54061:37027…37095 belongs to the Density menus and is
   classified with the container — LEDGER resume point.)

   GEOMETRY (58966:4101): cell 228 × 48 with padding 2 / 4 around a 44-high radius-4 state-layer row
   padded 12 inline, gap 8 · leading icon 20 (`stars`, on-surface-variant rgb(73,69,79)) · label 14/20
   w500 on-surface · supporting 12/16 w400 · trailing shortcut text 14/20 w500 right · badge = the
   Badges large ("New") + trailing text · focus indicator radius 6.

   THE THEME AXIS IS SURFACE ROLES (read on the state pairs AND Label-basic/-vibrant):
     standard  bg `surface-container-low` (rgb 247,242,250) · layers on ON-SURFACE (rgba 29,27,32 ·
               hover .08 / focus .10 / press .10) · Selected fills `tertiary-container` with layers on
               rgb(99,59,72) — this palette's on-tertiary-container ink.
     vibrant   bg `tertiary-container` (rgb 255,216,228) · layers on on-tertiary-container · Selected
               fills `tertiary` (rgb 125,82,96) with WHITE layers (.08/.10) and on-tertiary content.
   `Active` is a persistent .08 layer — the "current destination" treatment, distinct from hover only
   in that it does not clear on pointerleave. Disabled: content opacity .38, no layers, no cursor.

   CLICK EFFECT / MOTION (owner instruction 2026-08-15 — interaction must FEEL real, not just paint):
   the state layer's colour animates on `short2` with the standard easing, and a press adds a quick
   scale-down on the row content (`short1`, emphasized) that springs back on release — the pressed
   symbol pins the .10 layer; the transition between the file's own states is the motion. Reduced
   motion drops the transitions (instant states), never the states themselves.

   SEMANTICS: `role="menuitem"` (host `M3Menu` owns `role="menu"`); `aria-checked` only when the caller
   declares selectability (selectable), via role="menuitemcheckbox"; `aria-disabled`; real keyboard
   focus (tabIndex −1 by default — a menu roves focus; standalone specimens pass tabIndex 0).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const MENU_ITEM_MEASURED = {
  cellH: 48, padBlock: 2, padInline: 4, rowH: 44, rowR: 4, rowPadInline: 12, gap: 8,
  icon: 20, label: { size: 14, lh: 20, w: 500 }, supporting: { size: 12, lh: 16, w: 400 },
  focusR: 6, disabledContent: 0.38
};

export const MENU_ITEM_VARIANTS = [];
{
  const S = { standard: { enabled: [4101, 4107], hovered: [4113, 4119], focused: [4125, 4132], pressed: [4139, 4146], disabled: [4153, 4159], active: [4165, null] },
    vibrant: { enabled: [4172, 4178], hovered: [4184, 4190], focused: [4196, 4203], pressed: [4210, 4217], disabled: [4224, 4230], active: [4236, null] } };
  for (const theme of Object.keys(S)) for (const state of Object.keys(S[theme])) {
    const pair = S[theme][state];
    MENU_ITEM_VARIANTS.push({ node: '58966:' + pair[0], theme, state, selected: false });
    if (pair[1]) MENU_ITEM_VARIANTS.push({ node: '58966:' + pair[1], theme, state, selected: true });
  }
}

export function verifyMenuItem() {
  const nodes = new Set(MENU_ITEM_VARIANTS.map((v) => v.node));
  const themes = new Set(MENU_ITEM_VARIANTS.map((v) => v.theme));
  const states = new Set(MENU_ITEM_VARIANTS.map((v) => v.state));
  const inRange = MENU_ITEM_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 4101 && x <= 4236; });
  return { ok: nodes.size === 22 && themes.size === 2 && states.size === 6 && inRange,
    count: MENU_ITEM_VARIANTS.length, uniqueNodes: nodes.size, frame: '58966', from: 4101, to: 4236 };
}

export function M3MenuItem({
  theme: menuTheme = 'standard',
  state,
  selected = false,
  selectable = false,
  disabled: disabledProp,
  labelText = 'Label',
  supportingText,
  leadingIcon = 'Stars',
  showLeadingIcon = true,
  trailingIcon,
  trailingText,
  badge,
  indent = false,
  reducedMotion,
  onSelect,
  node,
  tabIndex,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const st = theme.m3.state, ts = theme.typography, v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = MENU_ITEM_MEASURED;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const pinned = state != null;
  const disabled = disabledProp != null ? !!disabledProp : state === 'disabled';
  const live = pinned ? state
    : disabled ? 'disabled' : pressed ? 'pressed' : focused ? 'focused' : hovered ? 'hovered' : 'enabled';

  /* Role resolution per the table in the banner. */
  const vibrant = menuTheme === 'vibrant';
  const rowFill = selected ? (vibrant ? v.tertiary : v.tertiaryContainer) : 'transparent';
  const layerInk = selected
    ? (vibrant ? v.onTertiary : v.onTertiaryContainer)
    : (vibrant ? v.onTertiaryContainer : v.onSurface);
  const contentInk = selected && vibrant ? v.onTertiary : v.onSurface;
  const secondaryInk = selected && vibrant ? v.onTertiary : v.onSurfaceVariant;
  const layer = live === 'disabled' || live === 'enabled' ? 0
    : live === 'active' ? st.hover : stateOpacity(live, st);

  const transitions = reduced ? undefined
    : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard;
  /* The press scale is CLICK PHYSICS, not a state: the file's pressed symbol is unscaled, so a pinned
     specimen never scales — only a live press does (G1 caught pinned cells measuring 43.3). */
  const pressScale = !reduced && !pinned && live === 'pressed' ? 'scale(0.985)' : undefined;

  return (
    <li
      role={selectable ? 'menuitemcheckbox' : 'menuitem'}
      aria-checked={selectable ? String(!!selected) : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      tabIndex={disabled ? undefined : (tabIndex == null ? -1 : tabIndex)}
      onClick={disabled || pinned ? undefined : onSelect}
      onPointerEnter={() => !pinned && setHovered(true)}
      onPointerLeave={() => !pinned && (setHovered(false), setPressed(false))}
      onPointerDown={() => !pinned && !disabled && setPressed(true)}
      onPointerUp={() => !pinned && setPressed(false)}
      onFocus={() => !pinned && setFocused(true)}
      onBlur={() => !pinned && setFocused(false)}
      data-m3-menu-item={menuTheme}
      data-m3-state={live}
      {...(selectable ? { 'data-m3-selected': String(!!selected) } : null)}
      data-m3-variant-selected={String(!!selected)}
      data-m3-node={node}
      style={{
        listStyle: 'none', boxSizing: 'border-box', position: 'relative', minHeight: m.cellH,
        padding: m.padBlock + 'px ' + m.padInline + 'px', display: 'flex', alignItems: 'stretch',
        cursor: disabled || pinned ? undefined : 'pointer', outline: 'none', ...style
      }}
      {...rest}
    >
      <span data-m3-menu-row="" style={{
        position: 'relative', boxSizing: 'border-box', flexGrow: 1, minHeight: m.rowH,
        borderRadius: m.rowR, display: 'flex', alignItems: 'center', gap: m.gap,
        paddingInline: m.rowPadInline, overflow: 'hidden',
        backgroundColor: rowFill, transition: transitions,
        transform: pressScale,
        ...(reduced ? null : { transitionProperty: 'background-color, transform', transitionDuration: motion.duration.short2 + 'ms, ' + motion.duration.short1 + 'ms' })
      }}>
        <span data-m3-state-layer={live} style={{
          position: 'absolute', inset: 0, borderRadius: m.rowR, pointerEvents: 'none',
          backgroundColor: stateLayerColor(layerInk, layer), transition: transitions
        }} />
        {indent && <span data-m3-indent="" aria-hidden="true" style={{ width: m.icon, flexShrink: 0, display: 'block' }} />}
        {showLeadingIcon && !indent && (
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon, flexShrink: 0,
            color: secondaryInk, opacity: live === 'disabled' ? m.disabledContent : 1 }}>
            <M3Icon name={leadingIcon} size={m.icon} />
          </span>
        )}
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1,
          opacity: live === 'disabled' ? m.disabledContent : 1 }}>
          <span data-m3-menu-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
            lineHeight: m.label.lh + 'px', fontWeight: m.label.w, color: contentInk,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{labelText}</span>
          {supportingText && (
            <span data-m3-menu-supporting="" style={{ fontFamily: ts.fontFamily, fontSize: m.supporting.size,
              lineHeight: m.supporting.lh + 'px', fontWeight: m.supporting.w, color: secondaryInk,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{supportingText}</span>
          )}
        </span>
        {badge && (
          <span aria-hidden="true" style={{ flexShrink: 0, opacity: live === 'disabled' ? m.disabledContent : 1 }}>
            <M3Badge size="lg" count={badge} />
          </span>
        )}
        {trailingText && (
          <span data-m3-menu-trailing-text="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
            lineHeight: m.label.lh + 'px', fontWeight: m.label.w, color: secondaryInk, textAlign: 'right',
            whiteSpace: 'nowrap', flexShrink: 0, opacity: live === 'disabled' ? m.disabledContent : 1 }}>{trailingText}</span>
        )}
        {trailingIcon && (
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon, flexShrink: 0,
            color: secondaryInk, opacity: live === 'disabled' ? m.disabledContent : 1 }}>
            <M3Icon name={trailingIcon} size={m.icon} />
          </span>
        )}
        <M3FocusRing visible={live === 'focused'} inset={0} radius={m.focusR}
          over={selected && vibrant ? 'tertiary' : 'surface'} />
      </span>
    </li>
  );
}

export default M3MenuItem;
