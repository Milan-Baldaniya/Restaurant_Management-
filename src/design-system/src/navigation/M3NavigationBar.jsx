import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3NavBarItem } from './M3NavBarItem.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3NavigationBar — the classic MOBILE navigation bar, from the kit's `Nav items` row symbols
   (the file ships NO non-XR bar container symbol; the Examples mobile screens instance these rows
   directly — grep receipts in the LEDGER, 2026-08-16).
   TARGETS VERIFIED AGAINST THE .fig FIRST: **7** row symbols in two groups —
   · VERTICAL items rows (compact bar): Nav items=3/4/5 = 58016:37260/37264/37269 — 412×64,
     `surface-container` fill (rgb(243,237,247) ✓), items flexGrow 1, centered.
   · HORIZONTAL items rows (wide bar): Nav items=3/4/5/6 = 58016:37237/37241/37246/37252 —
     741×64, same fill, padding-inline 160, space-between, items flexGrow 1.
   The bar is 64 high in both. Composes M3NavBarItem (29-symbol grammar, own proof).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const NAVBAR_MEASURED = {
  height: 64,
  vertical: { width: 412, padInline: 0 },
  horizontal: { width: 741, padInline: 160 }
};

export const NAVBAR_VARIANTS = [
  { node: '58016:37260', orientation: 'vertical', navItems: 3 },
  { node: '58016:37264', orientation: 'vertical', navItems: 4 },
  { node: '58016:37269', orientation: 'vertical', navItems: 5 },
  { node: '58016:37237', orientation: 'horizontal', navItems: 3 },
  { node: '58016:37241', orientation: 'horizontal', navItems: 4 },
  { node: '58016:37246', orientation: 'horizontal', navItems: 5 },
  { node: '58016:37252', orientation: 'horizontal', navItems: 6 }
];

export function verifyNavigationBar() {
  const nodes = new Set(NAVBAR_VARIANTS.map((v) => v.node));
  const vert = NAVBAR_VARIANTS.filter((v) => v.orientation === 'vertical').map((v) => v.navItems);
  const horiz = NAVBAR_VARIANTS.filter((v) => v.orientation === 'horizontal').map((v) => v.navItems);
  const ok = NAVBAR_VARIANTS.length === 7 && nodes.size === 7 &&
    vert.join(',') === '3,4,5' && horiz.join(',') === '3,4,5,6';
  return { ok, count: 7, uniqueNodes: nodes.size, vertical: vert.length, horizontal: horiz.length };
}

export function M3NavigationBar({
  orientation = 'vertical',
  items = [],
  selectedIndex = 0,
  onSelect,
  ariaLabel = 'Navigation bar',
  reducedMotion,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = NAVBAR_MEASURED;
  const o = m[orientation];
  return (
    <nav aria-label={ariaLabel}
      data-m3-navbar=""
      data-m3-orientation={orientation}
      data-m3-items={items.length}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: o.width, height: m.height,
        backgroundColor: v.surfaceContainer, display: 'flex', flexDirection: 'row',
        alignItems: 'center', justifyContent: orientation === 'horizontal' ? 'space-between' : 'center',
        paddingInline: o.padInline, overflow: 'hidden', ...style }}
      {...rest}
    >
      {items.map((item, i) => (
        <M3NavBarItem key={i} orientation={orientation} labelText={item.label} icon={item.icon}
          badge={item.badge || 'none'} badgeCount={item.badgeCount}
          selected={i === selectedIndex} reducedMotion={reducedMotion}
          onSelect={onSelect ? () => onSelect(i) : undefined}
          style={{ flexGrow: 1, flexBasis: 0, minWidth: 0, alignSelf: 'stretch' }} />
      ))}
    </nav>
  );
}

export default M3NavigationBar;
