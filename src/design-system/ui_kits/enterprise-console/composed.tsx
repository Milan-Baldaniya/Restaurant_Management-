'use client';

// Locally composed equivalents of the source's Ent* components that have no M3* counterpart, or whose
// M3* counterpart cannot express the way the kit uses them (see PORT-NOTES.md §1). Everything here is
// built from M3* parts plus --md-sys-* tokens; no colour literals. Inline style objects are kept on
// purpose — this folder is the design system's own reference composition.
//
// Thin adapters (KitButton, KitIconButton, KitDivider, KitSegmentedButtons) live here too so the
// Ent -> M3 prop translation is stated once instead of at every call site.

import * as React from 'react';
import {
  M3Badge,
  M3Button,
  M3Divider,
  M3Icon,
  M3IconButton,
  M3LinearProgress,
  M3SegmentedButton,
  M3Tooltip,
  LINEAR_MEASURED,
} from '@/design-system';

// ---------------------------------------------------------------------------------------------
// Typography helper — the Ent components used MUI `typography: 'bodyLarge'` etc. The M3 type roles
// are published as CSS variables, so a role expands to the four declarations MUI emitted.
// ---------------------------------------------------------------------------------------------
export type TypeRole =
  | 'display-small'
  | 'headline-medium'
  | 'headline-small'
  | 'title-large'
  | 'title-medium'
  | 'title-small'
  | 'body-large'
  | 'body-medium'
  | 'body-small'
  | 'label-large'
  | 'label-medium'
  | 'label-small';

export function typeScale(role: TypeRole): React.CSSProperties {
  return {
    fontSize: 'var(--md-sys-typescale-' + role + '-size)',
    lineHeight: 'var(--md-sys-typescale-' + role + '-line-height)',
    fontWeight: 'var(--md-sys-typescale-' + role + '-weight)',
    letterSpacing: 'var(--md-sys-typescale-' + role + '-tracking)',
  };
}

// ---------------------------------------------------------------------------------------------
// EntCard wrapped its children in a padded flex column; M3Card renders `children` as the whole body, so the padded
// column is stated here once. MUI's outlined card has a 1 px border that takes layout (content sits 17 dp in);
// M3Card draws its outline inset, so an outlined card's body pads 17 to land on the same pixels.
// ---------------------------------------------------------------------------------------------
export function cardBody(variant: 'outlined' | 'filled' | 'elevated'): React.CSSProperties {
  return { padding: variant === 'outlined' ? 17 : 16, display: 'flex', flexDirection: 'column', minWidth: 0 };
}

// ---------------------------------------------------------------------------------------------
// EntButton -> M3Button (adapter). Ent default size 'small' -> M3 'sm'; `icon` needs showIcon.
// ---------------------------------------------------------------------------------------------
export interface KitButtonProps {
  variant?: 'filled' | 'tonal' | 'outlined' | 'text';
  icon?: string;
  fullWidth?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  children?: React.ReactNode;
}

export function KitButton({ variant = 'filled', icon, fullWidth = false, onClick, children }: KitButtonProps) {
  return (
    <M3Button
      variant={variant}
      size="sm"
      onClick={onClick}
      // M3Button sm paints 48 dp with 16 dp side padding; EntButton small is 40 dp tall, text buttons 12 dp padding.
      // The side padding moves onto the label wrapper below (kit-overrides makes M3Button's label span display:contents),
      // so the element that owns the label text spans the whole button, as it does in EntButton (text node on the <button>).
      style={{ height: 40, paddingBlock: 0, paddingInline: 0, ...(fullWidth ? { width: '100%' } : null) }}
    >
      <span
        style={{
          display: 'flex',
          flex: '1 1 auto',
          alignSelf: 'stretch',
          alignItems: 'center',
          justifyContent: 'center',
          // M3Button's own icon slot is a 40x40 box around a 24 dp glyph (EntButton: 20 dp glyph, 4 dp gap), so the
          // icon travels inside the label wrapper instead.
          gap: 4,
          paddingInline: variant === 'text' ? 12 : 16,
        }}
      >
        {icon ? <M3Icon name={icon} size={20} /> : null}
        {children}
      </span>
    </M3Button>
  );
}

// ---------------------------------------------------------------------------------------------
// EntIconButton -> M3IconButton (adapter). Ent default variant 'standard', size 'small' (40 dp
// container inside a 48 dp target) -> generation 'standard', size 'sm'. `disabled` -> state.
// ---------------------------------------------------------------------------------------------
export interface KitIconButtonProps {
  icon: string;
  label: string;
  width?: 'narrow' | 'default' | 'wide';
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** Set by KitTooltip (MUI's Tooltip put aria-describedby on its child). */
  'aria-describedby'?: string;
}

const ICON_BUTTON_WIDTH = { narrow: 30, default: 40, wide: 60 } as const;

export function KitIconButton({
  icon,
  label,
  width = 'default',
  disabled = false,
  onClick,
  'aria-describedby': describedBy,
}: KitIconButtonProps) {
  return (
    // EntIconButton = 48 dp layout Box around a 40 dp button (narrow 30, wide 60). M3IconButton's <button> IS the 48 dp
    // target box, so the Box is reproduced here and the button is sized to the 40 dp container.
    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 48, minHeight: 48, flexShrink: 0 }}>
      <M3IconButton
        generation="standard"
        size="sm"
        icon={icon}
        label={label}
        width={width}
        state={disabled ? 'disabled' : 'enabled'}
        onClick={onClick}
        aria-describedby={describedBy}
        style={{ minWidth: 0, minHeight: 0, width: ICON_BUTTON_WIDTH[width], height: 40 }}
      />
    </span>
  );
}

// ---------------------------------------------------------------------------------------------
// EntDivider -> M3Divider (adapter). M3Divider pins a 320/120 dp frame; `length="100%"` plus a
// width/height override lets it span its container the way MUI's Divider does.
// ---------------------------------------------------------------------------------------------
export interface KitDividerProps {
  orientation?: 'horizontal' | 'vertical';
  semantic?: boolean;
}

export function KitDivider({ orientation = 'horizontal', semantic = false }: KitDividerProps) {
  if (orientation === 'vertical') {
    // MUI: flexItem + minHeight 24 + marginInline 8 — stretches to the toolbar's height.
    return (
      <M3Divider
        orientation="vertical"
        decorative={!semantic}
        length="100%"
        style={{ height: 'auto', alignSelf: 'stretch', minHeight: 24, marginInline: 8 }}
      />
    );
  }
  return <M3Divider decorative={!semantic} length="100%" style={{ width: '100%' }} />;
}

// ---------------------------------------------------------------------------------------------
// EntSegmentedButtons -> M3SegmentedButton (adapter). Ent selects by `value`, M3 by index.
// density '-2' = 40 dp, the height EntSegmentedButtons renders at its default density 0.
// ---------------------------------------------------------------------------------------------
export interface KitSegmentedButtonsProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  segments: { value: T; label: string }[];
}

export function KitSegmentedButtons<T extends string>({ label, value, onChange, segments }: KitSegmentedButtonsProps<T>) {
  const count = Math.min(5, Math.max(2, segments.length)) as 2 | 3 | 4 | 5;
  return (
    <M3SegmentedButton
      segments={count}
      density="-2"
      label={label}
      items={segments.map((s) => ({ label: s.label }))}
      selectedIndex={Math.max(0, segments.findIndex((s) => s.value === value))}
      onSelect={(i) => onChange(segments[i].value)}
      // M3SegmentedButton is full-bleed (width 100%); MUI's ToggleButtonGroup hugs its content.
      style={{ width: 'auto', flex: '0 0 auto' }}
    />
  );
}

// ---------------------------------------------------------------------------------------------
// EntToolbar — composed. MUI: Paper (bg / radius from sx) > Toolbar role="toolbar" (64 min-height,
// gap 8, padding-inline 16).
// ---------------------------------------------------------------------------------------------
export interface KitToolbarProps {
  label: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export function KitToolbar({ label, children, style }: KitToolbarProps) {
  return (
    <div style={{ background: 'var(--md-sys-color-surface)', borderRadius: 0, ...style }}>
      <div
        role="toolbar"
        aria-label={label}
        style={{
          display: 'flex',
          alignItems: 'center',
          minHeight: 64,
          gap: 8,
          paddingInline: 16,
          boxSizing: 'border-box',
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntChipGroup — composed. role="group", wraps, gap 8.
// M3's chips carry their own 48 dp target box; EntChip drew 32 dp and overlaid the 48 dp target with a ::before.
// The group is therefore fixed at 32 dp and centres its (48 dp) chips, which overflow equally above/below — the same
// visual layout, with the 48 dp targets kept.
// ---------------------------------------------------------------------------------------------
export interface KitChipGroupProps {
  label: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export function KitChipGroup({ label, children, style }: KitChipGroupProps) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: 8, height: 32, ...style }}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntCardHeader / EntCardActions — composed (M3Card has no header/trailing/actions slot that
// accepts arbitrary content next to `children`).
// ---------------------------------------------------------------------------------------------
export interface KitCardHeaderProps {
  title: string;
  subhead?: string;
  trailing?: React.ReactNode;
}

export function KitCardHeader({ title, subhead, trailing }: KitCardHeaderProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', padding: 0 }}>
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <span
          className="md-truncate"
          style={{ display: 'block', ...typeScale('title-medium'), color: 'var(--md-sys-color-on-surface)' }}
        >
          {title}
        </span>
        {subhead ? (
          <span
            className="md-truncate"
            style={{ display: 'block', ...typeScale('body-medium'), color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            {subhead}
          </span>
        ) : null}
      </div>
      {trailing ? <div style={{ flex: '0 0 auto', alignSelf: 'flex-start', margin: 0 }}>{trailing}</div> : null}
    </div>
  );
}

export function KitCardActions({ children }: { children?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, padding: 8 }}>{children}</div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntList / EntListSubheader / EntListItem — composed. M3ListItem cannot express the kit's usage:
// its leading monogram is a fixed specimen ("Ada Lovelace"), the leading icon is not nameable, a
// selected row fills tertiary-container (EntListItem: secondary-container), and there is no
// onClick / trailing-slot content. Geometry and typography follow EntListItem.
// ---------------------------------------------------------------------------------------------
export function KitList({ children, style }: { children?: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        paddingBlock: 0,
        paddingInline: 0,
        position: 'relative',
        background: 'var(--md-sys-color-surface)',
        ...style,
      }}
    >
      {children}
    </ul>
  );
}

// The M3 theme gives ListSubheader height 56 / lineHeight 56px and then spreads typescale.titleSmall
// over it, whose lineHeight (20px) wins — so the label sits at the TOP of a 56 dp box. Preserved.
export function KitListSubheader({ children }: { children?: React.ReactNode }) {
  return (
    <li
      style={{
        boxSizing: 'border-box',
        listStyle: 'none',
        height: 56,
        paddingInline: 16,
        position: 'sticky',
        top: 0,
        zIndex: 1,
        background: 'transparent',
        color: 'var(--md-sys-color-on-surface-variant)',
        ...typeScale('title-small'),
      }}
    >
      {children}
    </li>
  );
}

export interface KitListItemProps {
  headline: string;
  supportingText?: string;
  trailingText?: string;
  leadingIcon?: string;
  /** Initials rendered in the 40 dp monogram disc. */
  leadingAvatar?: string;
  trailing?: React.ReactNode;
  lines?: 1 | 2 | 3;
  selected?: boolean;
  onClick?: () => void;
}

export function KitListItem({
  headline,
  supportingText,
  trailingText,
  leadingIcon,
  leadingAvatar,
  trailing,
  lines = 1,
  selected = false,
  onClick,
}: KitListItemProps) {
  const height = lines >= 3 ? 88 : lines === 2 ? 72 : 56;
  const top = lines >= 3;
  const inner = (
    <>
      {leadingIcon ? (
        <span
          style={{
            display: 'inline-flex',
            minWidth: 0,
            marginInlineEnd: 16,
            flex: '0 0 auto',
            color: selected ? 'inherit' : 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          <M3Icon name={leadingIcon} size={24} />
        </span>
      ) : null}
      {leadingAvatar ? (
        <span style={{ display: 'inline-flex', minWidth: 0, marginInlineEnd: 16, flex: '0 0 auto' }}>
          {/* M3Avatar's monogram is 16/24 weight 400 in a span with role=img; EntListItem's Avatar is a 40 dp div at weight 500
              (title-medium) whose own text node is the initials, so the disc is composed here. */}
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              background: 'var(--md-sys-color-primary-container)',
              color: 'var(--md-sys-color-on-primary-container)',
              ...typeScale('title-medium'),
            }}
          >
            {leadingAvatar}
          </div>
        </span>
      ) : null}
      <div style={{ flex: '1 1 auto', minWidth: 0, margin: 0 }}>
        <span className="md-truncate" style={{ display: 'block', ...typeScale('body-large') }}>
          {headline}
        </span>
        {supportingText ? (
          <p
            className={top ? 'md-clamp-2' : 'md-truncate'}
            style={{
              margin: 0,
              ...typeScale('body-medium'),
              color: selected ? 'inherit' : 'var(--md-sys-color-on-surface-variant)',
            }}
          >
            {supportingText}
          </p>
        ) : null}
      </div>
      {trailingText ? (
        <p
          className="md-tabular"
          style={{
            margin: 0,
            flex: '0 0 auto',
            marginInlineStart: 16,
            ...typeScale('label-small'),
            color: selected ? 'inherit' : 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {trailingText}
        </p>
      ) : null}
      {trailing ? <div style={{ flex: '0 0 auto', marginInlineStart: 8 }}>{trailing}</div> : null}
    </>
  );

  const rowStyle: React.CSSProperties = {
    boxSizing: 'border-box',
    display: 'flex',
    width: '100%',
    minHeight: height,
    paddingInline: 16,
    paddingBlock: lines >= 3 ? 6 : 4,
    alignItems: top ? 'flex-start' : 'center',
    textAlign: 'start',
    // Baseline measurement: the selected ListItemButton paints MUI's own primary @ 10% wash
    // (".Mui-selected" outranks the sx container), not the secondary-container the component asks
    // for. Reproduced as a token mix; see PORT-NOTES.md §2.
    background: selected
      ? 'color-mix(in srgb, var(--md-sys-color-primary) 10%, transparent)'
      : 'transparent',
    color: selected ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface)',
  };

  return (
    <li style={{ display: 'block', listStyle: 'none', margin: 0, padding: 0, position: 'relative', width: '100%' }}>
      {onClick ? (
        <div
          role="button"
          tabIndex={0}
          data-kit-selected={selected ? 'true' : undefined}
          className="md-state-layer"
          onClick={onClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick();
            }
          }}
          style={{ ...rowStyle, cursor: 'pointer' }}
        >
          {inner}
        </div>
      ) : (
        <div className="md-state-layer" style={rowStyle}>
          {inner}
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------------------------------------
// EntTabPanel — composed. The same attributes EntTabPanel emits; note that nothing in M3Tabs carries
// the id `tab-<value>` the aria-labelledby points at (same dangling reference exists in the source).
// ---------------------------------------------------------------------------------------------
export function KitTabPanel({
  value,
  children,
  style,
}: {
  value: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div role="tabpanel" id={'panel-' + value} aria-labelledby={'tab-' + value} tabIndex={0} style={style}>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// EntBadge — composed wrapper around M3Badge (M3Badge is a free-standing pill). Reproduces MUI's
// circular-overlap anchor: top-right at 14% / 14%, translated by half its own size.
// ---------------------------------------------------------------------------------------------
export function KitBadge({ count, children }: { count: number; children?: React.ReactNode }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0, verticalAlign: 'middle' }}>
      {children}
      <span
        style={{
          position: 'absolute',
          zIndex: 1,
          top: '14%',
          right: '14%',
          transform: 'translate(50%, -50%)',
          transformOrigin: '100% 0%',
        }}
      >
        <M3Badge size="lg" count={count} style={{ boxShadow: '0 0 0 1px var(--md-sys-color-surface)' }} />
      </span>
    </span>
  );
}

// ---------------------------------------------------------------------------------------------
// EntTooltip — composed trigger around M3Tooltip (which is only the surface; it has no trigger,
// delay, dismissal or positioning). MUI behaviour reproduced: 500 ms enter delay, 150 ms leave
// delay, shown on hover and focus, dismissed with Escape, described-by wiring on the child.
// ---------------------------------------------------------------------------------------------
export interface KitTooltipProps {
  text: string;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactElement;
}

const TOOLTIP_POSITION: Record<NonNullable<KitTooltipProps['placement']>, React.CSSProperties> = {
  top: { bottom: '100%', insetInlineStart: '50%', transform: 'translateX(-50%)', marginBlockEnd: 14 },
  bottom: { top: '100%', insetInlineStart: '50%', transform: 'translateX(-50%)', marginBlockStart: 14 },
  left: { right: '100%', top: '50%', transform: 'translateY(-50%)', marginInlineEnd: 14 },
  right: { left: '100%', top: '50%', transform: 'translateY(-50%)', marginInlineStart: 14 },
};

export function KitTooltip({ text, placement = 'top', children }: KitTooltipProps) {
  const uid = React.useId();
  const id = 'kit-tooltip-' + uid;
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);

  const schedule = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? 500 : 150);
  };

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const trigger = React.isValidElement(children)
    ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        'aria-describedby': open ? id : undefined,
      })
    : children;

  return (
    <span
      style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={() => schedule(true)}
      onMouseLeave={() => schedule(false)}
      onFocus={() => schedule(true)}
      onBlur={() => schedule(false)}
    >
      {trigger}
      {open ? (
        <span style={{ position: 'absolute', zIndex: 'var(--md-sys-z-tooltip)', ...TOOLTIP_POSITION[placement] }}>
          <M3Tooltip id={id} type="plain" lines="multi" text={text} />
        </span>
      ) : null}
    </span>
  );
}

// ---------------------------------------------------------------------------------------------
// EntProgress (linear, determinate) — composed host around M3LinearProgress, which takes a pixel
// `width` rather than filling its container; a ResizeObserver feeds it the measured width.
// ---------------------------------------------------------------------------------------------
export function KitProgress({ value, label }: { value?: number; label: string }) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);

  React.useEffect(() => {
    const el = hostRef.current;
    if (!el) return undefined;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      style={{ flex: '1 1 0', minWidth: 0, height: LINEAR_MEASURED.height, display: 'flex', alignItems: 'center' }}
    >
      {width > 0 ? <M3LinearProgress value={value} label={label} width={width} /> : null}
    </div>
  );
}
