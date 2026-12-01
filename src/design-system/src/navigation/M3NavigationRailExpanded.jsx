import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3RailItemHorizontal } from './M3RailItemHorizontal.jsx';
import { M3IconButton } from '../actions/M3IconButton.jsx';
import { M3ExtendedFab } from '../actions/M3ExtendedFab.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3NavigationRailExpanded — `Navigation rail expanded`.
   TARGET VERIFIED AGAINST THE .fig FIRST: **16** symbols, 58016:36671…36854 —
   Type(Docked/Floating) × Alignment(Top/Middle) × Nav items(3…6), verified complete by scoped grep
   (LEDGER 2026-08-15). Composes the 24-state M3RailItemHorizontal exactly as the file instances it
   (NavItem01/06/10 wrappers hold the same 99×56 block).

   GEOMETRY (both types, from the roots): 220 wide (minWidth 220 / maxWidth 360) · gap 40 ·
   padding 44/20/20/20 · header 116 = standard icon button (`menu`, 56 hit) + EXTENDED FAB 104×56
   (`edit` + label) · segments column gap 12, items stacked flush inside a section.
   TYPE AXIS: Floating adds radius 16 + `surface-container` fill (rgb 243,237,247 in the file's
   light scheme); Docked has NO radius and NO fill — those two lines are the whole delta.
   ALIGNMENT AXIS: Top pins segments after the header; Middle centres them in the leftover column.
   SECTION HEADER (Nav items=6 root): 36-high r100 row, padding 0/16, label 14/20 w500
   `on-surface-variant`, gap 10.

   A1: <nav> landmark, exactly one aria-current among items. Physics live in the item.
   STATUS: WRITTEN 2026-08-15; proven only when the expanded board is green — see LEDGER.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const RAIL_EXPANDED_MEASURED = {
  width: 220, minWidth: 220, maxWidth: 360, gap: 40, pad: '44px 20px 20px 20px',
  floating: { radius: 16, fill: 'surfaceContainer' },
  header: { height: 116, iconButton: 56, fab: [104, 56] },
  segmentGap: 12,
  sectionHeader: { height: 36, radius: 100, padX: 16, gap: 10, label: { size: 14, lh: 20, w: 500 } }
};

export const RAIL_EXPANDED_VARIANTS = [];
{
  const N = {
    'docked:top:3': 36671, 'docked:top:4': 36679, 'docked:top:5': 36688, 'docked:top:6': 36698,
    'floating:top:3': 36723, 'floating:top:4': 36731, 'floating:top:5': 36740, 'floating:top:6': 36750,
    'docked:middle:3': 36775, 'docked:middle:4': 36783, 'docked:middle:5': 36792, 'docked:middle:6': 36802,
    'floating:middle:3': 36827, 'floating:middle:4': 36835, 'floating:middle:5': 36844, 'floating:middle:6': 36854
  };
  for (const k of Object.keys(N)) {
    const p = k.split(':');
    RAIL_EXPANDED_VARIANTS.push({ node: '58016:' + N[k], type: p[0], alignment: p[1], navItems: Number(p[2]) });
  }
}

export function verifyRailExpanded() {
  const nodes = new Set(RAIL_EXPANDED_VARIANTS.map((v) => v.node));
  const ok = nodes.size === 16 &&
    new Set(RAIL_EXPANDED_VARIANTS.map((v) => v.type)).size === 2 &&
    new Set(RAIL_EXPANDED_VARIANTS.map((v) => v.alignment)).size === 2 &&
    new Set(RAIL_EXPANDED_VARIANTS.map((v) => v.navItems)).size === 4 &&
    RAIL_EXPANDED_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 36671 && x <= 36854; });
  return { ok, count: 16, uniqueNodes: nodes.size, frame: '58016', from: 36671, to: 36854 };
}

export function M3RailSectionHeader({ children, style }) {
  const theme = useM3Theme();
  const m = RAIL_EXPANDED_MEASURED.sectionHeader;
  return (
    <div data-m3-rail-section-header="" style={{ boxSizing: 'border-box', height: m.height,
      borderRadius: m.radius, overflow: 'hidden', display: 'flex', alignItems: 'center', gap: m.gap,
      padding: '0 ' + m.padX + 'px', alignSelf: 'stretch', ...style }}>
      <span style={{ flexGrow: 1, fontFamily: theme.typography.fontFamily, fontSize: m.label.size,
        lineHeight: m.label.lh + 'px', fontWeight: m.label.w, whiteSpace: 'nowrap', overflow: 'hidden',
        textOverflow: 'ellipsis', color: theme.vars.palette.m3.onSurfaceVariant }}>{children}</span>
    </div>
  );
}

export function M3NavigationRailExpanded({
  type = 'docked',
  alignment = 'top',
  sections,
  items,
  selectedIndex = 0,
  onSelect,
  menuButton = true,
  fab = true,
  fabLabel = 'Edit',
  reducedMotion,
  ariaLabel = 'Main navigation',
  node,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = RAIL_EXPANDED_MEASURED;
  const secs = sections || (items ? [{ items }] : [{ items: [] }]);
  let flat = -1;
  return (
    <nav aria-label={ariaLabel}
      data-m3-rail-expanded={type} data-m3-alignment={alignment} data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, minWidth: m.minWidth, maxWidth: m.maxWidth,
        display: 'flex', flexDirection: 'column', gap: m.gap, padding: m.pad, alignItems: 'stretch',
        borderRadius: type === 'floating' ? m.floating.radius : undefined,
        backgroundColor: type === 'floating' ? v.surfaceContainer : 'transparent',
        overflow: 'hidden', ...style }}
      {...rest}
    >
      {(menuButton || fab) && (
        <div data-m3-rail-expanded-header="" style={{ minHeight: m.header.height, display: 'flex',
          flexDirection: 'column', gap: 4, alignItems: 'flex-start', flexShrink: 0 }}>
          {menuButton && <M3IconButton generation="standard" size="md" shape="square" icon="Menu" label="Menu" />}
          {fab && <M3ExtendedFab size="small" color="primary" icon="Edit2" label={fabLabel} />}
        </div>
      )}
      <div data-m3-rail-expanded-segments="" style={{ display: 'flex', flexDirection: 'column',
        gap: m.segmentGap, alignItems: 'stretch', marginBlock: alignment === 'middle' ? 'auto' : undefined }}>
        {secs.map((sec, si) => (
          <div key={si} data-m3-rail-expanded-section="" style={{ display: 'flex',
            flexDirection: 'column', alignItems: 'stretch' }}>
            {sec.header != null && <M3RailSectionHeader>{sec.header}</M3RailSectionHeader>}
            {(sec.items || []).map((it, ii) => {
              flat += 1; const idx = flat;
              return (
                <M3RailItemHorizontal key={ii} labelText={it.label} icon={it.icon}
                  badge={it.badge || 'none'} badgeCount={it.badgeCount}
                  selected={idx === selectedIndex} reducedMotion={reducedMotion}
                  onSelect={onSelect ? () => onSelect(idx) : undefined}
                  style={{ justifyContent: 'flex-start' }} />
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}

export default M3NavigationRailExpanded;
