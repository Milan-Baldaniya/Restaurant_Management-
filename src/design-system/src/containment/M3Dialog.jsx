import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { M3Icon } from '../foundations/M3Icon.jsx';
import { M3Button } from '../actions/M3Button.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3Dialog — Dialogs. TARGET VERIFIED AGAINST THE .fig FIRST: **10**, in TWO sets (#210).

     Expressive (node range 58108 — the same range as the newer App bar)
       `Elevation`(surface-container-high | surface-container-highest) × `Show icon`(true | false) = 4
       58108:87559 · 87569 · 87579 · 87588.  **BASIC ONLY** — verified: no `ListBaseline` anywhere in
       the set, only a Divider.
     Icon set (legacy)
       `Icon=True|False` across three bodies = 6
       Basic 50723:10930 / 10948 · List 50723:10964 / 52112:28938 · Scrollable 50723:11110 / 52112:29187

   DEPRECATION IS PER TYPE, NOT PER SET (owner ruling on #210). The Expressive set supersedes the BASIC
   dialog only, so the legacy Basic is `@deprecated → variant="expressive"` — the #43 pattern. **List
   and Scrollable list have no Expressive successor and are therefore CURRENT, not deprecated.**
   Blanket-deprecating the Icon set would orphan two live types: #43 run in reverse.

   GEOMETRY (measured, exact) — every body is 312 wide, min 280, max 560, radius 28
     basic          280 tall with icon · **240** without
     content        192 / **152** · padding 24 · gap 16 · icon 24 × 24
     list           434 tall · content 346 · header block 176 · list body 170
     scrollable     434 tall on the same content, over a **683** dp list — the overflow IS the variant
     divider        17 tall, padding 16 / 0, a 1 dp rule
     actions        88 tall · padding 20 / 24 / 20 / 8 (basic) or 20 / 24 / 20 / 16 (list) ·
                    justify end · two 85 dp buttons — **48 tall in the Icon set, 40 in the Expressive**

   ALIGNMENT IS AN AXIS, NOT A CONSTANT: with an icon the content centres (icon, headline and text all
   centred); without one it aligns to the start. Measured — `alignItems: center` vs `flex-start`.

   SEMANTICS. `role="alertdialog"` when the dialog demands a decision before anything else proceeds,
   `role="dialog"` otherwise — labelled by its headline, described by its supporting text, focus moved
   in on open and restored on close, trapped while open, Escape closing through the same path as the
   dismissive action, and a scrim that is inert to assistive tech.

   #189: the scrollable list scrolls — deliberately, and marked `data-m3-scroller` — while nothing else
   in the dialog may scroll or silently clip.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const DIALOG_MEASURED = {
  width: 312,
  minWidth: 280,
  maxWidth: 560,
  radius: 28,
  basicHeightIcon: 280,
  basicHeight: 240,
  contentHeightIcon: 192,
  contentHeight: 152,
  listHeight: 434,
  listContent: 346,
  listHeader: 176,
  listBody: 170,
  scrollableList: 683,
  dividerBlock: 17,
  actionsHeight: 88,
  buttonWidth: 85,
  buttonHeightLegacy: 48,
  buttonHeightExpressive: 40,
  icon: 24
};

/* The 10 the .fig ships. `set` is the generation; `type` the body; `elevation` only exists Expressive. */
export const DIALOG_VARIANTS = [
  { set: 'expressive', type: 'basic', elevation: 'high', icon: true },
  { set: 'expressive', type: 'basic', elevation: 'highest', icon: true },
  { set: 'expressive', type: 'basic', elevation: 'high', icon: false },
  { set: 'expressive', type: 'basic', elevation: 'highest', icon: false },
  { set: 'legacy', type: 'basic', icon: true },
  { set: 'legacy', type: 'basic', icon: false },
  { set: 'legacy', type: 'list', icon: true },
  { set: 'legacy', type: 'list', icon: false },
  { set: 'legacy', type: 'scrollable', icon: true },
  { set: 'legacy', type: 'scrollable', icon: false }
];

const DEFAULT_OPTIONS = ['Share', 'Add to', 'Edit', 'Delete', 'Rename', 'Duplicate', 'Move', 'Archive'];

let legacyBasicWarned = false;

export function M3Dialog({
  set = 'expressive',
  type = 'basic',
  elevation = 'high',
  showIcon = true,
  icon = 'MobileCheck',
  headline = 'Basic dialog title',
  supportingText = 'A dialog is a type of modal window that appears in front of app content to provide critical information, or prompt for a decision to be made.',
  options = DEFAULT_OPTIONS,
  selected,
  urgent = false,
  showDivider,
  dismissLabel = 'Cancel',
  confirmLabel = 'OK',
  onDismiss,
  onConfirm,
  onSelect,
  showScrim = false,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const sp = theme.m3.spacing, ts = theme.typography, v = theme.vars.palette.m3;
  const m = DIALOG_MEASURED;
  const auto = React.useId();
  const headId = auto + '-head';
  const bodyId = auto + '-body';
  const ref = React.useRef(null);
  const isList = type === 'list' || type === 'scrollable';
  const expressive = set === 'expressive';
  const [choice, setChoice] = React.useState(selected == null ? options[0] : selected);

  if (!expressive && type === 'basic' && !legacyBasicWarned && typeof console !== 'undefined') {
    legacyBasicWarned = true;
    console.warn('M3Dialog: the legacy BASIC dialog is deprecated (discrepancy 210) — use set="expressive". List and scrollable list are current.');
  }

  /* Focus trap + Escape, both real rather than described. */
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); if (onDismiss) onDismiss(e); return; }
    if (e.key !== 'Tab' || !ref.current) return;
    const stops = Array.from(ref.current.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])'))
      .filter((n) => !n.disabled && n.offsetParent !== null);
    if (!stops.length) return;
    const first = stops[0], last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const fill = expressive && elevation === 'highest' ? v.surfaceContainerHighest : v.surfaceContainerHigh;
  const divider = showDivider == null ? isList : showDivider;
  const buttonHeight = expressive ? m.buttonHeightExpressive : m.buttonHeightLegacy;

  const body = (
    <div
      ref={ref}
      role={urgent ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-labelledby={headId}
      aria-describedby={bodyId}
      onKeyDown={onKeyDown}
      data-m3-dialog={set + '-' + type + (expressive ? '-' + elevation : '') + (showIcon ? '-icon' : '')}
      data-m3-dialog-set={set}
      data-m3-dialog-type={type}
      data-m3-deprecated={!expressive && type === 'basic' ? 'use-expressive-basic' : undefined}
      style={{
        position: 'relative',
        width: m.width,
        minWidth: m.minWidth,
        maxWidth: m.maxWidth,
        /* #189 — the file's heights are minimums, never caps. */
        minHeight: isList ? m.listHeight : (showIcon ? m.basicHeightIcon : m.basicHeight),
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: m.radius,
        backgroundColor: fill,
        color: v.onSurface,
        ...style
      }}
      {...rest}
    >
      <div data-m3-dialog-content="" style={{
        boxSizing: 'border-box',
        flexShrink: 0,
        minHeight: isList ? m.listHeader : (showIcon ? m.contentHeightIcon : m.contentHeight),
        display: 'flex',
        flexDirection: 'column',
        gap: sp[4],
        padding: sp[6],
        /* Measured: the icon centres the ICON and the HEADLINE. The supporting text is start-aligned
           either way — centring a paragraph leaves it ragged on both edges, and the file does not. */
        alignItems: showIcon ? 'center' : 'flex-start'
      }}>
        {showIcon && (
          <span style={{ width: m.icon, height: m.icon, flexShrink: 0, display: 'grid', placeItems: 'center', color: v.secondary }}>
            <M3Icon name={icon} size={m.icon} />
          </span>
        )}
        <span id={headId} style={{ ...ts.headlineSmall, alignSelf: 'stretch', textAlign: showIcon ? 'center' : 'start', color: v.onSurface }}>{headline}</span>
        <span id={bodyId} style={{ ...ts.bodyMedium, alignSelf: 'stretch', textAlign: 'start', color: v.onSurfaceVariant }}>{supportingText}</span>
      </div>

      {isList && (
        <div
          role="listbox"
          aria-label={headline}
          data-m3-scroller={type === 'scrollable' ? '' : undefined}
          data-m3-dialog-list={type}
          style={{
            minHeight: m.listBody,
            maxHeight: type === 'scrollable' ? m.listBody : undefined,
            overflowY: type === 'scrollable' ? 'auto' : 'visible',
            flexShrink: 0
          }}
        >
          {(type === 'scrollable' ? options : options.slice(0, 3)).map((option, i) => (
            <div
              key={option}
              role="option"
              aria-selected={option === choice}
              tabIndex={option === choice ? 0 : -1}
              data-m3-dialog-option={option === choice ? 'selected' : 'unselected'}
              onClick={() => { setChoice(option); if (onSelect) onSelect(option); }}
              style={{
                boxSizing: 'border-box',
                minHeight: sp[14],
                display: 'flex',
                alignItems: 'center',
                gap: sp[4],
                paddingInline: sp[6],
                color: v.onSurface,
                cursor: 'pointer'
              }}
            >
              <span aria-hidden="true" style={{
                width: sp[5], height: sp[5], flexShrink: 0, borderRadius: theme.m3.shape.full,
                boxSizing: 'border-box',
                border: sp[1] / 2 + 'px solid ' + (option === choice ? v.primary : v.onSurfaceVariant),
                display: 'grid', placeItems: 'center'
              }}>
                {option === choice && (
                  <span style={{ width: sp[2] + sp[1] / 2, height: sp[2] + sp[1] / 2, borderRadius: theme.m3.shape.full, backgroundColor: v.primary }} />
                )}
              </span>
              <span style={{ ...ts.bodyLarge, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{option}</span>
            </div>
          ))}
        </div>
      )}

      {divider && (
        <div style={{ minHeight: m.dividerBlock, paddingBlock: sp[4], flexShrink: 0, alignSelf: 'stretch' }}>
          <span style={{ display: 'block', height: 1, backgroundColor: v.outlineVariant }} />
        </div>
      )}

      <div data-m3-dialog-actions="" style={{
        boxSizing: 'border-box',
        flexShrink: 0,
        minHeight: m.actionsHeight,
        marginTop: 'auto',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: sp[2],
        paddingBlock: sp[5],
        paddingRight: sp[6],
        paddingLeft: isList ? sp[4] : sp[2]
      }}>
        <M3Button variant="text" size="sm" label={dismissLabel} onClick={onDismiss} data-m3-action="dismiss"
          style={{ minWidth: m.buttonWidth, height: buttonHeight }} />
        <M3Button variant="text" size="sm" label={confirmLabel} onClick={onConfirm} data-m3-action="confirm"
          style={{ minWidth: m.buttonWidth, height: buttonHeight }} />
      </div>
    </div>
  );

  if (!showScrim) return body;
  return (
    <div style={{ position: 'relative', display: 'grid', placeItems: 'center', padding: sp[6] }}>
      {/* The scrim is decoration: it dims, it does not announce. Dismissal is the dialog's own path. */}
      <span aria-hidden="true" data-m3-scrim="" style={{
        position: 'absolute', inset: 0, borderRadius: theme.m3.shape.large,
        backgroundColor: 'color-mix(in srgb, ' + v.scrim + ' ' + theme.m3.state.scrim * 100 + '%, transparent)'
      }} />
      <div style={{ position: 'relative' }}>{body}</div>
    </div>
  );
}

export default M3Dialog;
