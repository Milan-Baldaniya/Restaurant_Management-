import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3RailItem } from './M3RailItem.jsx';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3Fab } from '../actions/M3Fab.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3NavigationRail — the collapsed rail.
   TARGET VERIFIED AGAINST THE .fig FIRST: **8** symbols, Alignment=Top/Middle × Nav items=3…6
   (58016:36880…36948). Composes the PROVEN M3RailItem (48/48).

   GEOMETRY (36948 Top/3 · 36880-band Middle/3): 96 wide × 800 specimen height (the height is the
   SPECIMEN's, not a constraint — the rail stretches to its viewport); column, padding 44 top / 56
   bottom; gap 40 between the header block and the segments; header = `Menu & Fab` block 56 wide
   (Icon button - standard `menu` 56 + FAB `edit` 56, gap 4); segments column, gap 4, each item 64
   stretched. Alignment=Middle centres the SEGMENTS block (justify-content: center on the root);
   Top stacks from the top. No fill of its own — the rail sits on `surface`.

   SEMANTICS: a <nav> landmark with an accessible name; the items are M3RailItem <button>s
   (aria-current="page" marks the destination). Menu and FAB delegate to the built M3IconButton /
   M3Fab — the file instances exactly those sets.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RAIL_MEASURED = {
  width: 96, specimenHeight: 800, padTop: 44, padBottom: 56, headerGap: 40,
  headerWidth: 56, headerItemGap: 4, segmentGap: 4, itemHeight: 64
};

export const RAIL_VARIANTS = [];
{
  const N = { 'top:3': 36948, 'top:4': 36939, 'top:5': 36929, 'top:6': 36918,
    'middle:3': 36880, 'middle:4': 36888, 'middle:5': 36897, 'middle:6': 36907 };
  for (const k of Object.keys(N)) {
    const p = k.split(':');
    RAIL_VARIANTS.push({ node: '58016:' + N[k], alignment: p[0], items: Number(p[1]) });
  }
}

export function verifyRail() {
  const nodes = new Set(RAIL_VARIANTS.map((v) => v.node));
  const ok = nodes.size === 8 && new Set(RAIL_VARIANTS.map((v) => v.alignment)).size === 2 &&
    new Set(RAIL_VARIANTS.map((v) => v.items)).size === 4 &&
    RAIL_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 36880 && x <= 36948; });
  return { ok, count: 8, uniqueNodes: nodes.size, frame: '58016', from: 36880, to: 36948 };
}

export function M3NavigationRail({
  alignment = 'top',
  items,
  selectedIndex = 0,
  showMenu = true,
  showFab = true,
  height = RAIL_MEASURED.specimenHeight,
  label = 'Main navigation',
  onSelect,
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = RAIL_MEASURED;
  const list = items || [{ labelText: 'Label' }, { labelText: 'Label' }, { labelText: 'Label' }];
  return (
    <nav
      aria-label={label}
      data-m3-rail={alignment}
      data-m3-items={String(list.length)}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, height: height, overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: m.headerGap,
        padding: m.padTop + 'px 0 ' + m.padBottom + 'px 0',
        alignItems: 'center',
        justifyContent: alignment === 'middle' ? 'center' : 'flex-start',
        backgroundColor: 'transparent', color: v.onSurface, ...style }}
      {...rest}
    >
      {(showMenu || showFab) && (
        <div data-m3-rail-header="" style={{ width: m.headerWidth, display: 'flex', flexDirection: 'column',
          gap: m.headerItemGap, alignItems: 'center', flexShrink: 0 }}>
          {showMenu && <M3IconButton generation="standard" size="md" shape="square" icon="Menu" label="Menu" />}
          {showFab && <M3Fab icon="Edit2" label="Edit" />}
        </div>
      )}
      <div data-m3-rail-segments="" style={{ display: 'flex', flexDirection: 'column', gap: m.segmentGap,
        alignSelf: 'stretch', alignItems: 'center', flexShrink: 0 }}>
        {list.map((it, i) => (
          <M3RailItem key={i} selected={i === selectedIndex}
            onSelect={onSelect ? () => onSelect(i) : undefined} {...it} />
        ))}
      </div>
    </nav>
  );
}

export default M3NavigationRail;
