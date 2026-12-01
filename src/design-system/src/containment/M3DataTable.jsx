import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Checkbox } from '../selection/M3Checkbox.jsx';
import { stateLayerColor } from '../foundations/m3-state-layer.js';
import { effectsTransition } from '../foundations/m3-motion.js';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3DataTable — OWNED EXTENSION, ruling #306 (2026-08-17). The M3 kit ships NO data-table family;
   the canonical "Data table workspace" layout (DESIGN.md §1.6.6) presupposes one. Built under the
   extended-roles precedent (§2.1.4.3): ours, not M3's, and labelled so. No fig nodes — geometry
   follows the system's own foundations (4dp grid, density per component family, list row heights).

   Contracts implemented here rather than left to the consumer:
   - Column PRIORITY (P1–P4) from layout/responsive-transformations.md: P1 identity never hidden;
     `visiblePriority` renders columns with priority <= N (the template/layout decides N per width).
   - Selection per 4-patterns/selection-and-bulk-actions.md: explicit checkbox column, tri-state
     header (page scope), bulk bar replacing the header row while N >= 1, Esc clears.
   - Operational states 2/4/6/8-9 per 1-foundations/operational-states.md: loading (static shape
     skeletons — no shimmer, reduced-motion safe), empty vs filtered-to-zero (different actions),
     error with `Try again`. The region is never blank.
   - Density 0 / -2 / -4: each step removes 4dp of row height (52/48/44; header 56/52/48).
   - a11y: real <table>/<th scope>/<caption>; aria-sort on sortable headers; row checkboxes named by
     the row's P1 value; count changes announced politely; sort/pagination controls are native
     buttons (the theme's global :focus-visible ring applies).
   Status: built; proof board pending (library/LEDGER.md queue).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DATATABLE_MEASURED = { row: 52, header: 56, densityStep: 2, cellPadInline: 16, checkboxCol: 48 };
export const DATATABLE_DENSITIES = [0, -2, -4];
export const DATATABLE_OP_STATES = ['populated', 'loading', 'empty', 'filtered-zero', 'error'];

function Btn({ theme, ink, label, icon, onClick, ariaLabel, disabled, title }) {
  const [hover, setHover] = React.useState(false);
  const [press, setPress] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const v = theme.vars.palette.m3, st = theme.m3.state, ts = theme.typography, sp = theme.m3.spacing;
  const color = disabled ? stateLayerColor(v.onSurface, st.disabledContent) : ink;
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} title={title}
      aria-label={ariaLabel}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPress(false); }}
      onPointerDown={() => setPress(true)} onPointerUp={() => setPress(false)}
      onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: sp[2], border: 'none', cursor: disabled ? 'default' : 'pointer',
        minHeight: sp[10], paddingInline: label ? sp[3] : sp[2], borderRadius: theme.m3.shape.full,
        background: press && !disabled ? stateLayerColor(ink, st.pressed) : hover && !disabled ? stateLayerColor(ink, st.hover) : 'transparent',
        transition: effectsTransition(theme, 'background-color'),
        color: color, ...ts.labelLarge,
        outline: focus ? '3px solid ' + v.secondary : 'none', outlineOffset: '2px',
        transition: effectsTransition(theme, 'background-color', 'color')
      }}
    >
      {icon ? <M3Icon name={icon} size={sp[5] - sp[1]} /> : null}
      {label || null}
    </button>
  );
}

function CenterState({ theme, icon, iconColor, text, actionLabel, onAction, colSpan }) {
  const v = theme.vars.palette.m3, ts = theme.typography, sp = theme.m3.spacing;
  return (
    <tr>
      <td colSpan={colSpan} style={{ padding: sp[8], borderBottom: 'none' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: sp[3], textAlign: 'center' }}>
          <M3Icon name={icon} size={sp[12]} style={{ color: iconColor || v.onSurfaceVariant }} />
          <span style={{ ...ts.bodyMedium, color: v.onSurfaceVariant, maxWidth: '48ch' }}>{text}</span>
          {actionLabel && onAction ? <Btn theme={theme} ink={v.primary} label={actionLabel} onClick={onAction} /> : null}
        </div>
      </td>
    </tr>
  );
}

export function M3DataTable({
  caption = 'Data table',
  columns = [],
  rows = [],
  rowId = 'id',
  density = 0,
  selectable = false,
  selected,
  defaultSelected = [],
  onSelectionChange,
  bulkActions = [],
  sort,
  defaultSort = null,
  onSortChange,
  visiblePriority = 4,
  opState = 'populated',
  stateIcon,
  stateText,
  stateActionLabel,
  onStateAction,
  loadingRows = 5,
  pagination,
  onRowClick,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3, st = theme.m3.state, ts = theme.typography, sp = theme.m3.spacing, sh = theme.m3.shape;
  const m = DATATABLE_MEASURED;
  const rowH = m.row + density * m.densityStep, headH = m.header + density * m.densityStep;

  const [selInternal, setSelInternal] = React.useState(defaultSelected);
  const sel = selected != null ? selected : selInternal;
  const setSel = (next) => { if (selected == null) setSelInternal(next); if (onSelectionChange) onSelectionChange(next); };

  const [sortInternal, setSortInternal] = React.useState(defaultSort);
  const s = sort !== undefined ? sort : sortInternal;
  const setSort = (next) => { if (sort === undefined) setSortInternal(next); if (onSortChange) onSortChange(next); };

  const [hoverRow, setHoverRow] = React.useState(null);
  const [pressRow, setPressRow] = React.useState(null);

  const cols = columns.filter((c) => (c.priority || 3) <= visiblePriority);
  const pCol = columns.find((c) => (c.priority || 3) === 1) || columns[0] || { key: rowId };
  const ids = rows.map((r) => r[rowId]);
  const allOn = ids.length > 0 && ids.every((id) => sel.indexOf(id) >= 0);
  const someOn = !allOn && ids.some((id) => sel.indexOf(id) >= 0);
  const nCols = cols.length + (selectable ? 1 : 0);

  const view = s && s.key ? rows.slice().sort((a, b) => {
    const x = a[s.key], y = b[s.key], d = s.dir === 'desc' ? -1 : 1;
    if (x == null) return 1; if (y == null) return -1;
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * d;
    return String(x).localeCompare(String(y)) * d;
  }) : rows;

  const toggleAll = () => setSel(allOn ? [] : ids.slice());
  const toggleRow = (id) => setSel(sel.indexOf(id) >= 0 ? sel.filter((x) => x !== id) : sel.concat([id]));
  const onKeyDown = (e) => { if (e.key === 'Escape' && sel.length) { setSel([]); e.stopPropagation(); } };

  const cellPad = { paddingInline: m.cellPadInline, borderBottom: '1px solid ' + v.outlineVariant };
  const loading = opState === 'loading';

  const headerRow = (
    <tr style={{ height: headH }}>
      {selectable ? (
        <th scope="col" style={{ ...cellPad, width: m.checkboxCol, textAlign: 'center' }}>
          <M3Checkbox
            type={allOn ? 'selected' : someOn ? 'indeterminate' : 'unselected'}
            aria-label="Select all rows on this page"
            onChange={toggleAll}
          />
        </th>
      ) : null}
      {cols.map((c) => {
        const active = s && s.key === c.key;
        const dir = active ? s.dir : null;
        const label = <span style={{ ...ts.labelLarge, color: v.onSurface }}>{c.header}</span>;
        return (
          <th key={c.key} scope="col"
            aria-sort={c.sortable ? (active ? (dir === 'desc' ? 'descending' : 'ascending') : 'none') : undefined}
            style={{ ...cellPad, textAlign: c.numeric ? 'end' : 'start', whiteSpace: 'nowrap', width: c.width }}>
            {c.sortable ? (
              <Btn theme={theme} ink={active ? v.onSurface : v.onSurfaceVariant}
                label={c.header}
                icon={active ? (dir === 'desc' ? 'KeyboardArrowDown' : 'KeyboardArrowUp') : undefined}
                ariaLabel={'Sort by ' + c.header}
                onClick={() => setSort(!active ? { key: c.key, dir: 'asc' } : dir === 'asc' ? { key: c.key, dir: 'desc' } : null)}
              />
            ) : label}
          </th>
        );
      })}
    </tr>
  );

  const bulkBar = selectable && sel.length > 0 ? (
    <div role="toolbar" aria-label="Bulk actions"
      style={{ display: 'flex', alignItems: 'center', gap: sp[2], height: headH, paddingInline: sp[2], boxSizing: 'border-box', background: v.surfaceContainerHigh, borderRadius: sh.small + 'px ' + sh.small + 'px 0 0' }}>
      <Btn theme={theme} ink={v.onSurface} icon="Close" ariaLabel="Clear selection" onClick={() => setSel([])} />
      <span aria-live="polite" style={{ ...ts.titleSmall, color: v.onSurface, fontVariantNumeric: 'tabular-nums' }}>{sel.length} selected</span>
      <span style={{ flex: 1 }}></span>
      {bulkActions.map((a) => (
        <Btn key={a.label} theme={theme} ink={a.destructive ? v.error : v.primary}
          label={a.label} icon={a.icon} disabled={a.disabled} title={a.reason}
          onClick={() => a.onClick && a.onClick(sel.slice())} />
      ))}
    </div>
  ) : null;

  let body;
  if (loading) {
    body = Array.from({ length: loadingRows }, (_, i) => (
      <tr key={'sk' + i} style={{ height: rowH }} aria-hidden="true">
        {selectable ? <td style={cellPad}></td> : null}
        {cols.map((c, j) => (
          <td key={c.key} style={cellPad}>
            <span style={{ display: 'block', height: sp[3], borderRadius: sh.extraSmall, background: v.surfaceContainerHigh, width: ((i * 3 + j * 5) % 4 + 4) * 10 + '%' }}></span>
          </td>
        ))}
      </tr>
    ));
  } else if (opState === 'empty') {
    body = <CenterState theme={theme} colSpan={nCols} icon={stateIcon || 'Search'}
      text={stateText || 'Nothing here yet.'} actionLabel={stateActionLabel} onAction={onStateAction} />;
  } else if (opState === 'filtered-zero') {
    body = <CenterState theme={theme} colSpan={nCols} icon={stateIcon || 'Search'}
      text={stateText || 'No results.'} actionLabel={stateActionLabel || 'Clear filters'} onAction={onStateAction} />;
  } else if (opState === 'error') {
    body = <CenterState theme={theme} colSpan={nCols} icon={stateIcon || 'Error'} iconColor={v.error}
      text={stateText || "Can't load this table. Try again."} actionLabel={stateActionLabel || 'Try again'} onAction={onStateAction} />;
  } else {
    body = view.map((r) => {
      const id = r[rowId], isSel = sel.indexOf(id) >= 0, isHover = hoverRow === id, isPress = pressRow === id;
      return (
        <tr key={id}
          onMouseEnter={() => setHoverRow(id)} onMouseLeave={() => { setHoverRow(null); setPressRow(null); }}
          onPointerDown={onRowClick ? () => setPressRow(id) : undefined}
          onPointerUp={() => setPressRow(null)}
          onClick={onRowClick ? () => onRowClick(r) : undefined}
          aria-selected={selectable ? isSel : undefined}
          style={{
            height: rowH, cursor: onRowClick ? 'pointer' : 'default',
            background: isSel ? stateLayerColor(v.primary, st.focus) : isPress && onRowClick ? stateLayerColor(v.onSurface, st.pressed) : isHover ? stateLayerColor(v.onSurface, st.hover) : 'transparent',
            transition: effectsTransition(theme, 'background-color')
          }}>
          {selectable ? (
            <td style={{ ...cellPad, width: m.checkboxCol, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
              <M3Checkbox type={isSel ? 'selected' : 'unselected'} aria-label={'Select ' + (r[pCol.key] != null ? r[pCol.key] : id)} onChange={() => toggleRow(id)} />
            </td>
          ) : null}
          {cols.map((c) => (
            <td key={c.key} style={{
              ...cellPad, ...ts.bodyMedium, color: v.onSurface,
              textAlign: c.numeric ? 'end' : 'start',
              fontVariantNumeric: c.numeric ? 'tabular-nums' : undefined,
              whiteSpace: (c.priority || 3) === 1 ? 'nowrap' : undefined
            }}>{c.render ? c.render(r) : r[c.key]}</td>
          ))}
        </tr>
      );
    });
  }

  return (
    <div data-m3-datatable={opState} aria-busy={loading || undefined} onKeyDown={onKeyDown}
      style={{ background: v.surface, borderRadius: sh.small, border: '1px solid ' + v.outlineVariant, overflow: 'hidden', ...style }} {...rest}>
      {bulkBar}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <caption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{caption}</caption>
        <thead style={{ visibility: bulkBar ? 'collapse' : undefined }}>{headerRow}</thead>
        <tbody>{body}</tbody>
      </table>
      {pagination ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: sp[2], height: rowH, paddingInline: sp[2] }}>
          <span style={{ ...ts.labelMedium, color: v.onSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>
            {pagination.from}–{pagination.to} of {pagination.total}
          </span>
          <Btn theme={theme} ink={v.onSurfaceVariant} icon="ChevronBackward" ariaLabel="Previous page"
            disabled={pagination.from <= 1} onClick={pagination.onPrevious} />
          <Btn theme={theme} ink={v.onSurfaceVariant} icon="ChevronForward" ariaLabel="Next page"
            disabled={pagination.to >= pagination.total} onClick={pagination.onNext} />
        </div>
      ) : null}
    </div>
  );
}

export default M3DataTable;
