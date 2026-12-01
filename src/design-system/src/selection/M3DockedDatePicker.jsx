import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Button } from '../actions/M3Button.jsx';
import { M3MenuButton } from './M3MenuButton.jsx';
import { M3CalendarMonth } from './M3CalendarMonth.jsx';
import { M3DateTextField } from './M3DateTextField.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3DockedDatePicker — Date & time pickers, composed picker 3 of 5: the DESKTOP docked picker.
   Kit set: `Type=Day` 51954:18568 · `Type=Month` 18648 · `Type=Year` 18662.

   TARGET VERIFIED AGAINST THE .fig FIRST: **3**. This is the set #191 separated out of the run that
   also holds Single input (18541) and Range (18554): those two are 328 × 278 with a 28 dp corner and
   are the INPUT picker; these three are 360 × 551 around a 360 × 460 card with a **16 dp** corner.

   GEOMETRY (measured, exact)
     outer        360 × 551 · the field sits at top 8 (312 × 56) and the card at top 91
     card         360 × 460 · radius 16 · surface-container-high
     day row      64 tall, space-between: month group 160 × 48 (chevron 48 · menu 64 × 40 · chevron 48)
                  and year group 167 × 48 (chevron 48 · menu 71 × 40 · chevron 48)
     month/year   the selection row becomes 360 × 64 with a 1 dp outline-variant border on ALL FOUR
                  sides and padding 0 / 48, holding a 66 × 44 month label (14 / 20 weight 500) and the
                  71 × 40 year menu button
     day body     calendar grid 360 × 340, padding 0 / 12 / 4 / 12
     month/year   list container 360 × 336, and the list SCROLLS
     actions      56 tall · padding 4 / 12 · Clear 66 × 48 (ships HIDDEN) · Cancel 76 × 48 · OK 51 × 48

   #193 — THE MONTH AND YEAR VIEWS ARE LISTS, AND THE ROW HEIGHT IS DERIVED, NOT MEASURED. Both mount
   `ListBaseline` inside a 360 × 336 clip. The file gives the list itself as 360 × **576** for twelve
   months, so a row is 576 / 12 = **48** — arithmetic from the file's own numbers, corroborated by the
   list's scroll offset of −192, which is exactly four 48 dp rows. Stated as derived rather than
   measured because no row node was read directly.

   #194 — THE DOCKED YEAR VIEW IS A LIST; THE MODAL YEAR VIEW IS A 3-COLUMN GRID. Same axis name
   (`Type=Year`), same page, different structure — `M3ModalDatePicker` mounts `M3YearListbox`, and this
   one mounts the same scrolling list its month view uses. Fifth look-alike after #172, #182, the AM/PM
   pair and #191. `M3YearCell` is therefore NOT reused here: its 88 × 52 cell is grid furniture and
   would misrepresent a list row.

   #189 applies but inverts: these lists are SUPPOSED to scroll. The clip carries `data-m3-scroller`
   so the no-scroll check exempts a deliberate scroller while still catching a container forced to
   scroll by a cap — which is the defect #189 actually names.

   The month label in the YEAR view is drawn at 38% opacity in the file: while a year is being chosen
   the month control is unavailable. Transcribed as a real disabled control rather than as an opacity,
   so it is announced as disabled instead of merely looking faint (#164's lesson).
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DOCKED_MEASURED = {
  width: 360,
  outerHeight: 551,
  fieldTop: 8,
  fieldWidth: 312,
  cardTop: 91,
  cardHeight: 460,
  cardRadius: 16,
  selectionRow: 64,
  monthGroup: 160,
  yearGroup: 167,
  chevron: 48,
  monthMenu: { width: 64, height: 40 },
  yearMenu: { width: 71, height: 40 },
  gridHeight: 340,
  listHeight: 336,
  listRow: 48,            // #193 — derived: 576 / 12, corroborated by the −192 offset
  monthLabel: { width: 66, height: 44 },
  actionsHeight: 56,
  clearWidth: 66,
  border: 1
};

export const DOCKED_VARIANTS = ['day', 'month', 'year'];

const DOCKED_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function Chevron({ dir, label, onClick }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, v = theme.vars.palette.m3;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{
        appearance: 'none', border: 'none', flexShrink: 0,
        width: DOCKED_MEASURED.chevron, height: DOCKED_MEASURED.chevron,
        display: 'grid', placeItems: 'center', padding: 0,
        borderRadius: theme.m3.shape.full, background: 'transparent',
        color: v.onSurfaceVariant, cursor: 'pointer'
      }}
    >
      <M3Icon name={dir === 'prev' ? 'ChevronBackward' : 'ChevronForward'} size={sp[6]} />
    </button>
  );
}

/* One scrolling list, shared by the month and year views — they differ only in their rows. */
function OptionList({ label, options, selected, onSelect }) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = DOCKED_MEASURED;
  const index = Math.max(0, options.indexOf(selected));
  const [active, setActive] = React.useState(index);
  const ref = React.useRef(null);

  React.useEffect(() => {
    /* Open on the chosen row, the way the file shows the list already scrolled to it. */
    if (ref.current) ref.current.scrollTop = Math.max(0, (index - 2) * m.listRow);
  }, [index, m.listRow]);

  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -options.length, End: options.length }[e.key];
    if (step) { e.preventDefault(); setActive((i) => Math.min(options.length - 1, Math.max(0, i + step))); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (onSelect) onSelect(options[active]); }
  };

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      data-m3-scroller=""
      data-m3-docked-list={label}
      style={{
        width: '100%', height: m.listHeight, flexShrink: 0,
        overflowY: 'auto', overflowX: 'hidden',
        paddingRight: sp[4], boxSizing: 'border-box'
      }}
    >
      {options.map((option, i) => {
        const isSelected = option === selected;
        return (
          <div
            key={option}
            role="option"
            aria-selected={isSelected}
            tabIndex={i === active ? 0 : -1}
            data-m3-docked-option={isSelected ? 'selected' : 'unselected'}
            onClick={() => { setActive(i); if (onSelect) onSelect(option); }}
            style={{
              boxSizing: 'border-box',
              height: m.listRow,
              display: 'flex', alignItems: 'center', gap: sp[3],
              paddingInline: sp[4],
              borderBottom: m.border + 'px solid ' + v.outlineVariant,
              color: v.onSurface, cursor: 'pointer'
            }}
          >
            <span style={{ width: sp[6], height: sp[6], display: 'grid', placeItems: 'center', flexShrink: 0, color: v.onSurfaceVariant }}>
              {isSelected && <M3Icon name="Check" size={sp[6]} />}
            </span>
            <span style={{ ...ts.bodyLarge, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {option}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function M3DockedDatePicker({
  view = 'day',
  month = 'August',
  year = '2025',
  value = '08/17/2025',
  fieldLabel = 'Date',
  format = 'MM/DD/YYYY',
  years = 12,
  showClear = false,
  clearLabel = 'Clear',
  cancelLabel = 'Cancel',
  confirmLabel = 'OK',
  onCancel,
  onConfirm,
  onClear,
  onViewChange,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = DOCKED_MEASURED;
  const auto = React.useId();
  const headId = auto + '-label';
  const isDay = view === 'day';
  const yearList = [];
  const first = Number(year) - 4;
  for (let i = 0; i < years; i++) yearList.push(String(first + i));

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby={headId}
      data-m3-docked-date={view}
      style={{
        position: 'relative',
        width: m.width,
        /* #189 — the file's height is a minimum, never a cap. */
        minHeight: m.outerHeight,
        display: 'flex',
        flexDirection: 'column',
        gap: sp[2],
        color: v.onSurface,
        ...style
      }}
      {...rest}
    >
      <span id={headId} style={{
        position: 'absolute', width: 1, height: 1, overflow: 'hidden',
        clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap'
      }}>
        Choose date
      </span>

      <div style={{ paddingTop: m.fieldTop, width: m.fieldWidth }}>
        <M3DateTextField
          label={fieldLabel}
          value={value}
          placeholder={format}
          supportingText={format}
          state="focused"
          surface={v.surface}
        />
      </div>

      <div data-m3-docked-card="" style={{
        marginTop: sp[4],
        width: '100%',
        minHeight: m.cardHeight,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: m.cardRadius,
        backgroundColor: v.surfaceContainerHigh
      }}>
        {isDay ? (
          <div data-m3-docked-selection="day" style={{
            height: m.selectionRow, flexShrink: 0,
            display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ width: m.monthGroup, height: m.chevron, flexShrink: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <Chevron dir="prev" label="Previous month" />
              <M3MenuButton label={month.slice(0, 3)} expanded={false} onToggle={() => onViewChange && onViewChange('month')} style={{ width: m.monthMenu.width, height: m.monthMenu.height }} />
              <Chevron dir="next" label="Next month" />
            </div>
            <div style={{ width: m.yearGroup, height: m.chevron, flexShrink: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <Chevron dir="prev" label="Previous year" />
              <M3MenuButton label={String(year)} expanded={false} onToggle={() => onViewChange && onViewChange('year')} style={{ width: m.yearMenu.width, height: m.yearMenu.height }} />
              <Chevron dir="next" label="Next year" />
            </div>
          </div>
        ) : (
          <div data-m3-docked-selection={view} style={{
            height: m.selectionRow, flexShrink: 0, boxSizing: 'border-box',
            display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
            paddingInline: m.chevron,
            border: m.border + 'px solid ' + v.outlineVariant
          }}>
            {/* The file draws this at 38% while a year is being chosen. Rendered as a genuinely
                disabled control so it is announced, not merely dimmed (#164). */}
            <button
              type="button"
              disabled={view === 'year'}
              aria-label={'Month, ' + month}
              onClick={() => onViewChange && onViewChange('month')}
              style={{
                appearance: 'none', border: 'none', background: 'transparent',
                width: m.monthLabel.width, height: m.monthLabel.height, flexShrink: 0,
                display: 'flex', alignItems: 'center', paddingInline: sp[2], boxSizing: 'border-box',
                ...ts.labelLarge,
                color: v.onSurfaceVariant,
                opacity: view === 'year' ? theme.m3.state.disabledContent : 1,
                cursor: view === 'year' ? 'not-allowed' : 'pointer'
              }}
            >
              {month.slice(0, 3)}
            </button>
            <M3MenuButton
              label={String(year)}
              expanded={view === 'year'}
              onToggle={() => onViewChange && onViewChange(view === 'year' ? 'day' : 'year')}
              style={{ width: m.yearMenu.width, height: m.yearMenu.height }}
            />
          </div>
        )}

        <div style={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {isDay ? (
            <div style={{ height: m.gridHeight, flexShrink: 0, boxSizing: 'border-box', paddingInline: sp[3], paddingBottom: sp[1] }}>
              <M3CalendarMonth month={7} year={Number(year)} selected={17} today={12} />
            </div>
          ) : view === 'month' ? (
            <OptionList label="Month" options={DOCKED_MONTHS} selected={month} onSelect={(x) => onViewChange && onViewChange('day', x)} />
          ) : (
            <OptionList label="Year" options={yearList} selected={String(year)} onSelect={(x) => onViewChange && onViewChange('day', x)} />
          )}
        </div>

        <div data-m3-docked-actions="" style={{
          height: m.actionsHeight, flexShrink: 0, boxSizing: 'border-box',
          display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
          paddingBlock: sp[1], paddingInline: sp[3]
        }}>
          {showClear
            ? <M3Button variant="text" size="sm" label={clearLabel} onClick={onClear} data-m3-action="clear" />
            : <span />}
          <div style={{ display: 'flex', gap: sp[2], justifyContent: 'flex-end', alignItems: 'center' }}>
            <M3Button variant="text" size="sm" label={cancelLabel} onClick={onCancel} data-m3-action="cancel" />
            <M3Button variant="text" size="sm" label={confirmLabel} onClick={onConfirm} data-m3-action="confirm" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default M3DockedDatePicker;
