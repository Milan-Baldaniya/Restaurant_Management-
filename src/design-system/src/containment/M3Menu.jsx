import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3MenuItem } from './M3MenuItem.jsx';
import { M3Divider } from '../containment/M3Divider.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Menu — the Expressive menu container.
   TARGET VERIFIED AGAINST THE .fig FIRST: **6** symbols, Theme=Standard/Vibrant × Groups=1/2/3
   (58966:3976…4078). The DENSITY menus (54061:36964/36980/36996) are the OLDER generation composing
   `Building Blocks/Menu list item` (54061:37027…37095 — the 5-state trio, classified 2026-08-15:
   56-high rows, icon 24, padding 8/12, gap 12, its own divider) — a separate component, LEDGER-queued.

   GEOMETRY (58966:4078): specimen 208 wide (the file's width bounds 112…280 come from the density
   set and hold here), radius 16, clipping · list padding 2 block · elevation level-2 shadow ·
   Standard fills `surface-container-low`, Vibrant `tertiary-container` (the same role table the item
   proved). Groups are stacked lists separated by the kit's middle-inset divider (the state symbols
   import Dividers/HorizontalMiddleInset) — delegated to M3Divider, never redrawn.

   SEMANTICS: role="menu" with roving focus — ArrowDown/ArrowUp move tabIndex 0 between enabled items
   (real keyboard physics, not just paint); Home/End jump. Items are M3MenuItem (role=menuitem*).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const MENU_MEASURED = {
  specimenWidth: 208, minWidth: 112, maxWidth: 280, radius: 16, padBlock: 2, elevation: 2
};

export const MENU_VARIANTS = [
  { node: '58966:4078', theme: 'standard', groups: 1 }, { node: '58966:4061', theme: 'standard', groups: 2 },
  { node: '58966:4036', theme: 'standard', groups: 3 }, { node: '58966:4018', theme: 'vibrant', groups: 1 },
  { node: '58966:4001', theme: 'vibrant', groups: 2 }, { node: '58966:3976', theme: 'vibrant', groups: 3 }
];

export function verifyMenu() {
  const nodes = new Set(MENU_VARIANTS.map((v) => v.node));
  const ok = nodes.size === 6 &&
    new Set(MENU_VARIANTS.map((v) => v.theme)).size === 2 &&
    new Set(MENU_VARIANTS.map((v) => v.groups)).size === 3 &&
    MENU_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 3976 && x <= 4078; });
  return { ok, count: 6, uniqueNodes: nodes.size, frame: '58966', from: 3976, to: 4078 };
}

export function M3Menu({
  theme: menuTheme = 'standard',
  groups,
  items,
  width = MENU_MEASURED.specimenWidth,
  label = 'Menu',
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  const m = MENU_MEASURED;
  const listRef = React.useRef(null);
  const groupList = groups || (items ? [items] : [[{ labelText: 'Item 1' }, { labelText: 'Item 2' }]]);
  const vibrant = menuTheme === 'vibrant';
  const shadow = (theme.m3.elevation && theme.m3.elevation[m.elevation]) ||
    (theme.shadows ? theme.shadows[m.elevation] : 'none');

  /* Roving focus — the menu's keyboard physics. */
  const onKeyDown = (e) => {
    const itemsEls = Array.from(listRef.current.querySelectorAll('[role^="menuitem"]:not([aria-disabled="true"])'));
    if (!itemsEls.length) return;
    const i = itemsEls.indexOf(document.activeElement);
    let next = null;
    if (e.key === 'ArrowDown') next = itemsEls[(i + 1 + itemsEls.length) % itemsEls.length];
    else if (e.key === 'ArrowUp') next = itemsEls[(i - 1 + itemsEls.length) % itemsEls.length];
    else if (e.key === 'Home') next = itemsEls[0];
    else if (e.key === 'End') next = itemsEls[itemsEls.length - 1];
    if (next) { e.preventDefault(); itemsEls.forEach((el) => el.setAttribute('tabindex', el === next ? '0' : '-1')); next.focus(); }
  };

  return (
    <div
      ref={listRef}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-m3-menu={menuTheme}
      data-m3-groups={String(groupList.length)}
      data-m3-node={node}
      style={{
        boxSizing: 'border-box', width: width, minWidth: m.minWidth, maxWidth: m.maxWidth,
        borderRadius: m.radius, overflow: 'hidden',
        backgroundColor: vibrant ? v.tertiaryContainer : v.surfaceContainerLow,
        boxShadow: shadow, paddingBlock: m.padBlock, ...style
      }}
      {...rest}
    >
      {groupList.map((group, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && (
            <div data-m3-menu-divider="" style={{ paddingBlock: sp[1] }}>
              <M3Divider inset="middle-inset" decorative length={width - 32} style={{ width: '100%', paddingLeft: 16 }} />
            </div>
          )}
          <ul role="none" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {group.map((it, ii) => (
              <M3MenuItem key={ii} theme={menuTheme} tabIndex={gi === 0 && ii === 0 ? 0 : -1} {...it} />
            ))}
          </ul>
        </React.Fragment>
      ))}
    </div>
  );
}

export default M3Menu;
