import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3FocusRing } from '../foundations/M3FocusRing.jsx';
import { M3Divider } from '../containment/M3Divider.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3MenuListItem — the OLDER-generation `Building Blocks/Menu list item`, plus M3MenuList, the
   density menu that composes it.
   TARGET VERIFIED AGAINST THE .fig FIRST: **18** symbols —
     item trio  54061:37027/37033/37039/37045 + 58729:36835 (density 0) · 37052…37070 + 36861 (−2) ·
                37077…37095 + 36887 (−4): State=Enabled/Selected/Disabled/Hovered/Focused × 3 densities.
                CLASSIFIED 2026-08-15: the three groups ARE the density ladder — row 56 / 48 / 40,
                identical padding 8/12, gap 12 (measured on all three Enabled symbols).
     container  54061:36964/36980/36996 (Density=0/−2/−4): 200 wide (min 112 / max 280), radius 4,
                `surface-container` fill, elevation-2, padded 8 block.

   ITEM ANATOMY (37027): leading icon 24 · label 16/24 w400 `on-surface` · optional supporting 14/20
   tracking .25 `on-surface-variant` · trailing icon 24 · optional full-width divider in an 8/0 block.
   STATES, from the file (this generation differs from Expressive): Hovered AND Focused are both .08
   layers on `on-surface` (the file paints rgba(31,31,31,.08) / rgba(29,27,32,.08) — extraction noise
   on one ink, transcribed as the role); Selected FILLS `secondary-container` (rgb 232,222,248);
   Disabled is content at .38 with no layer. No pressed state exists in this set — the live component
   maps a press to the focus layer rather than inventing an opacity the file does not carry.
   Layers animate on `short2` standard easing (the same click-effect contract the Expressive item
   proved); reduced motion drops transitions, never states.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const MENU_LIST_MEASURED = {
  rowByDensity: { 0: 56, '-2': 48, '-4': 40 },
  padBlock: 8, padInline: 12, gap: 12, icon: 24,
  label: { size: 16, lh: 24, w: 400 }, supporting: { size: 14, lh: 20, w: 400, tracking: '0.25px' },
  layerOpacity: 0.08, disabledContent: 0.38, dividerBlock: 8,
  container: { width: 200, minWidth: 112, maxWidth: 280, radius: 4, padBlock: 8, elevation: 2 }
};

export const MENU_LIST_VARIANTS = [];
{
  const T = { 0: { enabled: '54061:37027', selected: '54061:37033', disabled: '54061:37039', hovered: '54061:37045', focused: '58729:36835' },
    '-2': { enabled: '54061:37052', selected: '54061:37058', disabled: '54061:37064', hovered: '54061:37070', focused: '58729:36861' },
    '-4': { enabled: '54061:37077', selected: '54061:37083', disabled: '54061:37089', hovered: '54061:37095', focused: '58729:36887' } };
  for (const d of Object.keys(T)) for (const s of Object.keys(T[d]))
    MENU_LIST_VARIANTS.push({ node: T[d][s], density: Number(d), state: s, kind: 'item' });
  MENU_LIST_VARIANTS.push({ node: '54061:36964', density: 0, kind: 'container' });
  MENU_LIST_VARIANTS.push({ node: '54061:36980', density: -2, kind: 'container' });
  MENU_LIST_VARIANTS.push({ node: '54061:36996', density: -4, kind: 'container' });
}

export function verifyMenuList() {
  const nodes = new Set(MENU_LIST_VARIANTS.map((v) => v.node));
  const items = MENU_LIST_VARIANTS.filter((v) => v.kind === 'item');
  const ok = nodes.size === 18 && items.length === 15 &&
    new Set(items.map((v) => v.density)).size === 3 && new Set(items.map((v) => v.state)).size === 5;
  return { ok, count: MENU_LIST_VARIANTS.length, uniqueNodes: nodes.size, items: items.length, containers: 3 };
}

export function M3MenuListItem({
  density = 0,
  state,
  selected = false,
  disabled: disabledProp,
  labelText = 'Menu item',
  supportingText,
  leadingIcon = 'Stars',
  showLeadingIcon = true,
  trailingIcon = 'Stars',
  showTrailingIcon = true,
  showDivider = false,
  reducedMotion,
  onSelect,
  node,
  tabIndex,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const ts = theme.typography, v = theme.vars.palette.m3;
  const motion = theme.transitions;
  const m = MENU_LIST_MEASURED;
  const [hovered, setHovered] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const prefersReduced = React.useMemo(() => typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false, []);
  const reduced = reducedMotion == null ? prefersReduced : !!reducedMotion;

  const pinned = state != null;
  const isSelected = pinned ? state === 'selected' : selected;
  const disabled = disabledProp != null ? !!disabledProp : state === 'disabled';
  const live = pinned ? state
    : disabled ? 'disabled' : isSelected ? 'selected' : (pressed || focused) ? 'focused' : hovered ? 'hovered' : 'enabled';

  const rowH = m.rowByDensity[String(density)] || m.rowByDensity[0];
  const layered = live === 'hovered' || live === 'focused';
  const transitions = reduced ? undefined : 'background-color ' + motion.duration.short2 + 'ms ' + motion.easing.standard;

  return (
    <li
      role="menuitem"
      aria-disabled={disabled ? 'true' : undefined}
      tabIndex={disabled ? undefined : (tabIndex == null ? -1 : tabIndex)}
      onClick={disabled || pinned ? undefined : onSelect}
      onPointerEnter={() => !pinned && setHovered(true)}
      onPointerLeave={() => !pinned && (setHovered(false), setPressed(false))}
      onPointerDown={() => !pinned && !disabled && setPressed(true)}
      onPointerUp={() => !pinned && setPressed(false)}
      onFocus={() => !pinned && setFocused(true)}
      onBlur={() => !pinned && setFocused(false)}
      data-m3-menu-list-item={String(density)}
      data-m3-state={live}
      data-m3-node={node}
      style={{ listStyle: 'none', boxSizing: 'border-box', position: 'relative', display: 'flex',
        flexDirection: 'column', alignItems: 'stretch', outline: 'none',
        cursor: disabled || pinned ? undefined : 'pointer', ...style }}
      {...rest}
    >
      <span data-m3-menu-list-row="" style={{
        position: 'relative', boxSizing: 'border-box', height: rowH, display: 'flex', alignItems: 'center',
        gap: m.gap, padding: m.padBlock + 'px ' + m.padInline + 'px',
        backgroundColor: isSelected ? v.secondaryContainer : 'transparent', transition: transitions
      }}>
        <span data-m3-state-layer={live} style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', transition: transitions,
          backgroundColor: stateLayerColor(v.onSurface, layered ? m.layerOpacity : 0)
        }} />
        {showLeadingIcon && (
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon,
            flexShrink: 0, color: v.onSurfaceVariant, opacity: live === 'disabled' ? m.disabledContent : 1 }}>
            <M3Icon name={leadingIcon} size={m.icon} />
          </span>
        )}
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1,
          opacity: live === 'disabled' ? m.disabledContent : 1 }}>
          <span data-m3-menu-list-label="" style={{ fontFamily: ts.fontFamily, fontSize: m.label.size,
            lineHeight: m.label.lh + 'px', fontWeight: m.label.w, color: v.onSurface,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{labelText}</span>
          {supportingText && density === 0 && (
            <span style={{ fontFamily: ts.fontFamily, fontSize: m.supporting.size, lineHeight: m.supporting.lh + 'px',
              fontWeight: m.supporting.w, letterSpacing: m.supporting.tracking, color: v.onSurfaceVariant,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{supportingText}</span>
          )}
        </span>
        {showTrailingIcon && (
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: m.icon, height: m.icon,
            flexShrink: 0, color: v.onSurfaceVariant, opacity: live === 'disabled' ? m.disabledContent : 1 }}>
            <M3Icon name={trailingIcon} size={m.icon} />
          </span>
        )}
        <M3FocusRing visible={live === 'focused' && !pinned ? focused : live === 'focused' && pinned}
          inset={2} radius={theme.m3.shape.extraSmall} over={isSelected ? 'secondaryContainer' : 'surface'} />
      </span>
      {showDivider && (
        <span data-m3-menu-list-divider="" style={{ display: 'block', paddingBlock: m.dividerBlock }}>
          <M3Divider inset="full" decorative length={undefined} style={{ width: '100%' }} />
        </span>
      )}
    </li>
  );
}

export function M3MenuList({
  density = 0,
  items,
  width = MENU_LIST_MEASURED.container.width,
  label = 'Menu',
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const c = MENU_LIST_MEASURED.container;
  const listRef = React.useRef(null);
  const shadow = (theme.m3.elevation && theme.m3.elevation[c.elevation]) ||
    (theme.shadows ? theme.shadows[c.elevation] : 'none');
  const onKeyDown = (e) => {
    const els = Array.from(listRef.current.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])'));
    if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    let next = null;
    if (e.key === 'ArrowDown') next = els[(i + 1 + els.length) % els.length];
    else if (e.key === 'ArrowUp') next = els[(i - 1 + els.length) % els.length];
    else if (e.key === 'Home') next = els[0];
    else if (e.key === 'End') next = els[els.length - 1];
    if (next) { e.preventDefault(); els.forEach((el) => el.setAttribute('tabindex', el === next ? '0' : '-1')); next.focus(); }
  };
  return (
    <ul
      ref={listRef}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-m3-menu-list={String(density)}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', listStyle: 'none', margin: 0, width: width,
        minWidth: c.minWidth, maxWidth: c.maxWidth, borderRadius: c.radius, overflow: 'hidden',
        backgroundColor: v.surfaceContainer, boxShadow: shadow,
        padding: c.padBlock + 'px 0', ...style }}
      {...rest}
    >
      {(items || [{ labelText: 'Menu item 1' }, { labelText: 'Menu item 2' }]).map((it, i) => (
        <M3MenuListItem key={i} density={density} tabIndex={i === 0 ? 0 : -1} {...it} />
      ))}
    </ul>
  );
}

export default M3MenuListItem;
