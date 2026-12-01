import * as React from 'react';
import { useM3Theme } from '../../foundations/useM3Theme.js';
import { M3Icon } from '../../foundations/M3Icon.jsx';
import { M3AppBarAction } from './M3AppBarAction.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3BottomAppBar — kit set `Bottom app bar` (figma node 51159:5105), 4 variants: icons = 1 | 2 | 3 | 4
   (plus the `showFAB` boolean the file exposes).

   ⚠ SHIPPED BUT DEPRECATED — DISCREPANCIES #13.
   M3 Expressive replaces the bottom app bar with the DOCKED TOOLBAR, which is very similar and more
   flexible. This component stays in the library so existing screens keep working; it is excluded
   from new work. For anything new use `Toolbar` in its docked configuration — see
   design-system/docs/3-components/toolbars.md.

   Geometry measured in the file: 80 dp tall (spacing 20), surface-container fill, padding
   `0 16 0 4` (spacing 4 / spacing 1), 8 dp between targets, 48 dp targets, 56 dp FAB.
   Every colour is a token; the fill is surface-container in every mode.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

const DEFAULT_ICONS = [
  { icon: 'Person', label: 'People' },
  { icon: 'Edit', label: 'Edit' },
  { icon: 'MoreVert', label: 'More options' },
  { icon: 'Search', label: 'Search' }
];

let warned = false;

/** @deprecated Superseded by the docked toolbar (`Toolbar`, configuration="docked") — DISCREPANCIES #13. */
export function M3BottomAppBar({
  icons = '1',
  showFAB = true,
  actions = DEFAULT_ICONS,
  fabIcon = 'Add',
  fabLabel = 'New',
  actionState = 'enabled',
  onFabClick,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing;

  if (!warned && typeof console !== 'undefined') {
    warned = true;
    console.warn('M3BottomAppBar is deprecated (DISCREPANCIES #13). Use the docked Toolbar for new work.');
  }

  const count = Math.max(1, Math.min(Number(icons) || 1, actions.length));
  const shown = actions.slice(0, count);

  return (
    <div
      role="toolbar"
      aria-label="Bottom actions"
      data-m3-deprecated="use-docked-toolbar"
      data-m3-icons={String(icons)}
      style={{
        width: '100%',
        height: sp[20],
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: sp[1],
        paddingRight: sp[4],
        backgroundColor: theme.vars.palette.m3.surfaceContainer,
        color: theme.vars.palette.m3.onSurfaceVariant,
        boxShadow: 'none',
        ...style
      }}
      {...rest}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: sp[2] }}>
        {shown.map((a, i) => (
          <M3AppBarAction key={a.icon + i} icon={a.icon} label={a.label} state={actionState} />
        ))}
      </div>

      {showFAB && (
        <button
          type="button"
          aria-label={fabLabel}
          title={fabLabel}
          onClick={onFabClick}
          style={{
            appearance: 'none',
            border: 'none',
            width: sp[14],
            height: sp[14],
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            borderRadius: theme.m3.shape.large,
            backgroundColor: theme.vars.palette.m3.primaryContainer,
            color: theme.vars.palette.m3.onPrimaryContainer,
            boxShadow: 'none',
            cursor: 'pointer'
          }}
        >
          <M3Icon name={fabIcon} size={sp[6]} />
        </button>
      )}
    </div>
  );
}

export default M3BottomAppBar;
