import * as React from 'react';
import { useM3Theme } from '../foundations/useM3Theme.js';
import { stateLayerColor } from '../foundations/m3-state-layer.js';
import { M3Icon } from '../foundations/M3Icon.jsx';

/* ─────────────────────────────────────────────────────────────────────────────────────────────────
   M3TextField — the kit's Text fields family, the FULL cross product for once:
   **120** = Style(Outlined | Filled) × State(Enabled | Hovered | Focused | Error | Disabled) ×
   Text configurations(Input | Label | Placeholder) × Leading icon ×2 × Trailing icon ×2,
   52798:24374…25720. TARGET VERIFIED AGAINST THE .fig FIRST — all 120 exist; nothing invented.

   ANATOMY (file-read): container 210 × 56 · r4 · supporting-text row 20 high (pad 4/16, 12/16
   w400 ls .4) BELOW the box · label 16/24 w400 ls .5 resting, 12/16 floating · input text 16/24
   `on-surface` · leading slot = the 48-wide standard icon button carrying `Search`; trailing
   carries `Cancel` — the ERROR state swaps it for the `Error` glyph in `error` ink (both G7 reads).
   OUTLINED: transparent body, border by state — enabled 1px `outline` (121,116,126 ✓) · hovered
   1px `on-surface` (29,27,32 ✓) · focused **3px** `primary` · error 1px `error` (179,38,30 ✓) ·
   disabled 1px on-surface @.12; the floating label sits on a `surface` chip (the notch).
   FILLED: `surface-container-highest` fill (230,224,233 ✓) r 4/4/0/0 + bottom ACTIVE INDICATOR —
   enabled 1px `on-surface` (the file's own svg fill; the spec's on-surface-variant loses, P2) ·
   hovered 1px + an on-surface .08 layer · focused 3px `primary` · error 1px `error` · disabled
   container on-surface .04 with a 1px on-surface indicator at .38.
   TEXT CONFIGURATIONS: `label` rests the 16/24 label (floats only while focused, with the caret);
   `placeholder` and `input` float the label and show 16/24 placeholder (`on-surface-variant`) or
   input text (`on-surface`). Disabled inks at .38. Focused caret = a 1×16 `primary` bar.
   Supporting text: `on-surface-variant`, `error` in the error state.

   LIVE (unpinned): a REAL <input> — focus floats the label and draws the focused border/indicator,
   typing updates the value (PH1), label/input associated by id (A1), aria-invalid on error.
   #196 NOTE: this is the real M3TextField the date/time fields fold into — the fold + picker
   repoint is banked in the LEDGER as its own run with an RC re-capture of the picker boards.
   ────────────────────────────────────────────────────────────────────────────────────────────── */

export const TEXTFIELD_MEASURED = {
  width: 210, fieldH: 56, radius: 4,
  supporting: { h: 20, padX: 16, padY: 4, size: 12, line: 16, ls: '0.4px' },
  label: { size: 16, line: 24, ls: '0.5px', floatSize: 12, floatLine: 16, floatLs: '0.4px' },
  iconSlot: 48, icon: 24, padX: 16,
  border: { rest: 1, focus: 3 },
  caret: { w: 1, h: 16 }
};

export const TEXTFIELD_STATES = ['enabled', 'hovered', 'focused', 'error', 'disabled'];
export const TEXTFIELD_CONFIGS = ['input', 'label', 'placeholder'];

export const TEXTFIELD_VARIANTS = [];
{
  /* 12 slot-groups in file order; per group the state columns are transcribed E,H,F,Er,D. */
  const GROUPS = [
    { cfg: 'placeholder', lead: true, trail: false }, { cfg: 'label', lead: true, trail: false },
    { cfg: 'input', lead: true, trail: false }, { cfg: 'placeholder', lead: false, trail: false },
    { cfg: 'label', lead: false, trail: false }, { cfg: 'input', lead: false, trail: false },
    { cfg: 'placeholder', lead: true, trail: true }, { cfg: 'label', lead: true, trail: true },
    { cfg: 'input', lead: true, trail: true }, { cfg: 'placeholder', lead: false, trail: true },
    { cfg: 'label', lead: false, trail: true }, { cfg: 'input', lead: false, trail: true }
  ];
  const OUTLINED = [
    [24903, 25095, 25187, 25279, 24999], [25363, 25523, 25609, 25691, 25443], [24419, 24611, 24707, 24807, 24515],
    [24881, 25073, 25165, 25257, 24975], [25345, 25505, 25585, 25673, 25423], [24397, 24589, 24683, 24783, 24491],
    [24891, 25083, 25175, 25267, 24986], [25353, 25513, 25596, 25681, 25432], [24407, 24599, 24694, 24794, 24502],
    [24870, 25062, 25154, 25246, 24963], [25336, 25496, 25573, 25664, 25413], [24386, 24578, 24671, 24771, 24479]
  ];
  const FILLED = [
    [24938, 25130, 25222, 25314, 25037], [25392, 25552, 25643, 25720, 25475], [24454, 24646, 24745, 24845, 24553],
    [24914, 25106, 25198, 25290, 25011], [25372, 25532, 25621, 25700, 25453], [24430, 24622, 24719, 24819, 24527],
    [24925, 25117, 25209, 25301, 25023], [25381, 25541, 25631, 25709, 25463], [24441, 24633, 24731, 24831, 24539],
    [24858, 25050, 25142, 25234, 24950], [25326, 25486, 25562, 25654, 25402], [24374, 24566, 24658, 24758, 24466]
  ];
  const STATES = ['enabled', 'hovered', 'focused', 'error', 'disabled'];
  [['outlined', OUTLINED], ['filled', FILLED]].forEach(([variant, table]) => {
    table.forEach((row, gi) => row.forEach((n, si) => TEXTFIELD_VARIANTS.push({
      node: '52798:' + n, variant, state: STATES[si],
      config: GROUPS[gi].cfg, leading: GROUPS[gi].lead, trailing: GROUPS[gi].trail })));
  });
}

export function verifyTextField() {
  const nodes = new Set(TEXTFIELD_VARIANTS.map((v) => v.node));
  const combos = new Set(TEXTFIELD_VARIANTS.map((v) => v.variant + ':' + v.state + ':' + v.config + ':' + v.leading + ':' + v.trailing));
  const ok = TEXTFIELD_VARIANTS.length === 120 && nodes.size === 120 && combos.size === 120 &&
    new Set(TEXTFIELD_VARIANTS.map((v) => v.variant)).size === 2 &&
    new Set(TEXTFIELD_VARIANTS.map((v) => v.state)).size === 5 &&
    new Set(TEXTFIELD_VARIANTS.map((v) => v.config)).size === 3 &&
    TEXTFIELD_VARIANTS.every((v) => { const x = Number(v.node.split(':')[1]); return x >= 24374 && x <= 25720; });
  return { ok, count: 120, uniqueNodes: nodes.size, frame: '52798:24374…25720', crossProduct: true };
}

let tfSeq = 0;

export function M3TextField({
  variant = 'outlined',
  state,
  config,                 /* pinned text configuration: 'input' | 'label' | 'placeholder' */
  label = 'Label',
  value: valueProp,
  placeholder,
  supportingText = 'Supporting text',
  showSupporting = true,
  leadingIcon,            /* true | glyph name; default Search when true */
  trailingIcon,           /* true | glyph name; default Cancel (Error glyph in error state) */
  error = false,
  disabled = false,
  onChange,
  onTrailingClick,
  node,
  ariaLabel,
  style,
  ...rest
}) {
  const theme = useM3Theme();
  const v = theme.vars.palette.m3;
  const m = TEXTFIELD_MEASURED;
  const pinned = state != null;
  const [focus, setFocus] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const [liveValue, setLiveValue] = React.useState(valueProp || '');
  const idRef = React.useRef(null);
  if (idRef.current == null) idRef.current = 'm3tf-' + (++tfSeq);
  React.useEffect(() => { if (valueProp != null) setLiveValue(valueProp); }, [valueProp]);

  const live = pinned ? state
    : disabled ? 'disabled' : error ? 'error' : focus ? 'focused' : hover ? 'hovered' : 'enabled';
  const isDisabled = live === 'disabled';
  const cfg = pinned ? (config || 'label') : (liveValue ? 'input' : 'label');
  const floated = cfg !== 'label' || live === 'focused' || (!pinned && focus);
  const showBody = cfg !== 'label' || (!pinned && floated);
  const bodyText = pinned ? (cfg === 'input' ? 'Input' : cfg === 'placeholder' ? 'Placeholder text' : '') : liveValue;
  const lead = leadingIcon === true ? 'Search' : leadingIcon;
  const trailGlyph = live === 'error' ? 'Error' : trailingIcon === true ? 'Cancel' : trailingIcon;

  const dis = (c) => 'color-mix(in srgb, ' + c + ' 38%, transparent)';
  const inkLabel = isDisabled ? dis(v.onSurface)
    : floated ? (live === 'focused' ? v.primary : live === 'error' ? v.error : v.onSurfaceVariant)
    : v.onSurfaceVariant;
  const inkBody = isDisabled ? dis(v.onSurface) : cfg === 'placeholder' ? v.onSurfaceVariant : v.onSurface;
  const inkSupport = isDisabled ? dis(v.onSurface) : live === 'error' ? v.error : v.onSurfaceVariant;
  const inkIcon = isDisabled ? dis(v.onSurface) : v.onSurfaceVariant;
  const inkTrail = isDisabled ? dis(v.onSurface) : live === 'error' ? v.error : v.onSurfaceVariant;

  const borderW = live === 'focused' ? m.border.focus : m.border.rest;
  const borderC = live === 'focused' ? v.primary : live === 'error' ? v.error
    : live === 'hovered' ? v.onSurface : isDisabled ? 'color-mix(in srgb, ' + v.onSurface + ' 12%, transparent)' : v.outline;
  const filled = variant === 'filled';
  const fillBg = !filled ? 'transparent'
    : isDisabled ? 'color-mix(in srgb, ' + v.onSurface + ' 4%, transparent)' : v.surfaceContainerHighest;
  const hoverLayer = filled && live === 'hovered' ? stateLayerColor(v.onSurface, theme.m3.state.hover) : null;
  const indC = live === 'focused' ? v.primary : live === 'error' ? v.error : isDisabled ? dis(v.onSurface) : v.onSurface;

  const labelFloatLeft = lead ? m.iconSlot : m.padX;

  return (
    <div data-m3-textfield={variant} data-m3-state={live} data-m3-cfg={cfg}
      data-m3-lead={lead ? 'true' : 'false'} data-m3-trail={trailGlyph ? 'true' : 'false'}
      aria-disabled={isDisabled ? 'true' : undefined}
      data-m3-node={node}
      style={{ boxSizing: 'border-box', width: m.width, display: 'flex', flexDirection: 'column',
        fontFamily: theme.typography.fontFamily, position: 'relative', ...style }}
      {...rest}
    >
      <div data-m3-tf-box="" onPointerEnter={() => !pinned && setHover(true)} onPointerLeave={() => !pinned && setHover(false)}
        style={{ position: 'relative', boxSizing: 'border-box', height: m.fieldH,
          borderRadius: filled ? m.radius + 'px ' + m.radius + 'px 0 0' : m.radius,
          backgroundColor: fillBg,
          backgroundImage: hoverLayer ? 'linear-gradient(' + hoverLayer + ', ' + hoverLayer + ')' : undefined,
          boxShadow: filled ? undefined : 'inset 0 0 0 ' + borderW + 'px ' + borderC,
          display: 'flex', alignItems: 'center', paddingRight: trailGlyph ? 0 : m.padX,
          paddingLeft: lead ? 0 : m.padX }}>
        {lead && <span data-m3-tf-leading="" style={{ width: m.iconSlot, height: m.iconSlot, flexShrink: 0,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: inkIcon }}>
          <M3Icon name={lead} size={m.icon} /></span>}
        <div style={{ flexGrow: 1, minWidth: 0, height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {floated
            ? <label htmlFor={idRef.current} data-m3-tf-label="floated" style={{
                position: 'absolute',
                top: filled ? 8 : -(m.fieldH / 2) + 4,
                left: filled ? 0 : -4,
                ...(filled ? {} : { transform: 'translateY(-50%)' }),
                fontSize: m.label.floatSize, lineHeight: m.label.floatLine + 'px', letterSpacing: m.label.floatLs,
                color: inkLabel, backgroundColor: filled ? 'transparent' : v.surface,
                paddingInline: filled ? 0 : 4, whiteSpace: 'nowrap', width: 'fit-content', pointerEvents: 'none', zIndex: 1 }}>{label}</label>
            : <label htmlFor={idRef.current} data-m3-tf-label="resting" style={{
                fontSize: m.label.size, lineHeight: m.label.line + 'px', letterSpacing: m.label.ls,
                color: inkLabel, whiteSpace: 'nowrap', pointerEvents: 'none' }}>{label}</label>}
          {pinned
            ? (showBody || live === 'focused') && <span data-m3-tf-body="" style={{ display: 'flex', alignItems: 'center',
                fontSize: m.label.size, lineHeight: m.label.line + 'px', letterSpacing: m.label.ls,
                color: inkBody, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {live === 'focused' && cfg !== 'input' && <span data-m3-tf-caret="" style={{ width: m.caret.w, height: m.caret.h,
                  backgroundColor: v.primary, display: 'inline-block' }} />}
                {bodyText}
                {live === 'focused' && cfg === 'input' && <span data-m3-tf-caret="" style={{ width: m.caret.w, height: m.caret.h,
                  backgroundColor: v.primary, display: 'inline-block' }} />}
              </span>
            : (floated || liveValue) && <input id={idRef.current} data-m3-tf-body="" data-m3-editable="" value={liveValue} placeholder={placeholder}
                disabled={disabled} aria-invalid={error || undefined} aria-label={ariaLabel}
                onChange={(e) => { setLiveValue(e.target.value); if (onChange) onChange(e.target.value); }}
                onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
                style={{ border: 'none', outline: 'none', background: 'transparent', padding: 0, margin: 0,
                  paddingTop: filled ? 16 : 0,
                  fontFamily: theme.typography.fontFamily, fontSize: m.label.size,
                  lineHeight: m.label.line + 'px', letterSpacing: m.label.ls, color: inkBody, width: '100%', minHeight: 48, height: 48, boxSizing: 'border-box' }} />}
          {!pinned && !floated && !liveValue &&
            <input id={idRef.current} data-m3-editable="" value="" readOnly={false} disabled={disabled} aria-label={ariaLabel}
              onChange={(e) => { setLiveValue(e.target.value); if (onChange) onChange(e.target.value); }}
              onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
              style={{ position: 'absolute', inset: 0, opacity: 0, border: 'none', outline: 'none', width: '100%', height: '100%', minHeight: 48 }} />}
        </div>
        {trailGlyph && <button type="button" tabIndex={pinned || isDisabled ? -1 : 0} aria-label={live === 'error' ? 'Error' : 'Clear'}
          onClick={onTrailingClick} data-m3-tf-trailing="" disabled={isDisabled}
          style={{ width: m.iconSlot, height: m.iconSlot, flexShrink: 0, border: 'none', background: 'none',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: inkTrail,
            cursor: pinned || isDisabled ? undefined : 'pointer', padding: 0 }}>
          <M3Icon name={trailGlyph} size={m.icon} /></button>}
        {filled && <span data-m3-tf-indicator="" style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
          height: live === 'focused' ? m.border.focus : m.border.rest, backgroundColor: indC }} />}
      </div>
      {showSupporting && <div data-m3-tf-supporting="" style={{ boxSizing: 'border-box', height: m.supporting.h,
        paddingInline: m.supporting.padX, paddingBlock: m.supporting.padY,
        fontSize: m.supporting.size, lineHeight: m.supporting.line + 'px', letterSpacing: m.supporting.ls,
        color: inkSupport, whiteSpace: 'nowrap', overflow: 'hidden' }}>{supportingText}</div>}
    </div>
  );
}

export default M3TextField;
