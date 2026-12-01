'use client';

// Local compositions that reproduce the DOM and geometry of the source's Ent* components
// (components/navigation/EntNavigationRail.jsx, EntAppBar.jsx, EntToolbar.jsx, components/actions/EntButton.jsx),
// which do not exist in this project. No M3* component can reach their geometry: M3NavigationRail is a 96dp
// specimen with a hard-wired FAB, M3AppBar always reserves a 48dp leading box and renders no <h1>, M3Button's
// "sm" size is 48dp tall with a 40dp icon slot and wraps its label in a <span>, and M3Toolbar is a fixed 412dp
// bar. Everything below is built from --md-sys-* tokens, `.md-state-layer` / `.md-truncate` (tokens/state.css,
// base.css) and M3Icon / M3IconButton for glyphs; there are no colour literals. Inline style objects are kept on
// purpose: this folder is the design system's own reference composition.

import * as React from 'react';
import { M3Icon, M3IconButton } from '@/design-system';

// MUI `typography: 'labelLarge'` etc.: an M3 role expands to the four declarations MUI emitted.
type TypeRole = 'title-large' | 'label-large' | 'label-medium';
const typeRole = (role: TypeRole, emphasized = false): React.CSSProperties => ({
  fontSize: `var(--md-sys-typescale-${role}-size)`,
  lineHeight: `var(--md-sys-typescale-${role}-line-height)`,
  fontWeight: `var(--md-sys-typescale-${role}-weight${emphasized ? '-emphasized' : ''})`,
  letterSpacing: `var(--md-sys-typescale-${role}-tracking)`,
});

// ---------------------------------------------------------------------------------------------
// EntNavigationRail (collapsed, no FAB): 80dp <nav aria-label="Main">, destinations are links with
// aria-current="page"; a 56x32 pill behind the glyph, label below, optional MUI-style standard badge.
// ---------------------------------------------------------------------------------------------
export interface ConsoleNavItem {
  value: string;
  label: string;
  icon: string;
  badge?: number;
}

interface ConsoleNavigationRailProps {
  items: ConsoleNavItem[];
  value: string;
  onChange: (value: string) => void;
}

function RailDestination({ item, on, onChange }: { item: ConsoleNavItem; on: boolean; onChange: (value: string) => void }) {
  const glyph = (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        width: 56,
        height: 32,
        borderRadius: 'var(--md-sys-shape-corner-full)',
        background: on ? 'var(--md-sys-color-secondary-container)' : 'transparent',
      }}
    >
      <M3Icon name={item.icon} size={24} />
    </div>
  );
  return (
    <a
      href="#"
      className="md-state-layer"
      aria-current={on ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault();
        onChange(item.value);
      }}
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        flex: '0 0 auto',
        minHeight: 56,
        width: '100%',
        paddingBlock: 8,
        paddingInline: 0,
        borderRadius: 'var(--md-sys-shape-corner-medium)',
        textDecoration: 'none',
        color: on ? 'var(--md-sys-color-on-secondary-container)' : 'var(--md-sys-color-on-surface-variant)',
      }}
    >
      {item.badge != null ? (
        // MUI Badge root: inline-flex, positioned; the badge sits on the top-right corner of the glyph box.
        <span style={{ position: 'relative', display: 'inline-flex', verticalAlign: 'middle', flexShrink: 0 }}>
          {glyph}
          <span
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              transform: 'translate(50%, -50%)',
              zIndex: 1,
              display: 'flex',
              flexFlow: 'row wrap',
              placeContent: 'center',
              alignItems: 'center',
              boxSizing: 'border-box',
              minWidth: 16,
              height: 16,
              padding: '0 6px',
              borderRadius: 'var(--md-sys-shape-corner-full)',
              fontSize: 11,
              lineHeight: '16px',
              fontWeight: 500,
              letterSpacing: '0.5px',
              background: 'var(--md-sys-color-error)',
              color: 'var(--md-sys-color-on-error)',
            }}
          >
            {item.badge}
          </span>
        </span>
      ) : (
        glyph
      )}
      {/* PASS B (improvement): the link sets on-secondary-container for the glyph inside the pill. The label sits BELOW the pill,
          on the page surface; in the high-contrast schemes secondary-container is dark, so its on-colour is white and the
          selected label was white-on-light (1.05:1). The label takes on-surface, which is what M3 specifies for it. */}
      <p className="md-truncate" style={{ margin: 0, ...typeRole('label-medium', on), ...(on ? { color: 'var(--md-sys-color-on-surface)' } : null), maxWidth: '100%', textAlign: 'center' }}>
        {item.label}
      </p>
    </a>
  );
}

export function ConsoleNavigationRail({ items, value, onChange }: ConsoleNavigationRailProps) {
  return (
    <nav
      aria-label="Main"
      style={{
        boxSizing: 'border-box',
        width: 80,
        flex: '0 0 auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 12,
        paddingBlock: 12,
        paddingInline: 0,
        background: 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      {items.slice(0, 6).map((item) => (
        <RailDestination key={item.value} item={item} on={item.value === value} onChange={onChange} />
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------
// EntAppBar (small, no leading, no actions): sticky <header>, surface at rest; a 64dp toolbar row with
// the title as an <h1> in title-large.
// ---------------------------------------------------------------------------------------------
export function ConsoleAppBar({ title }: { title: string }) {
  return (
    <header
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        width: '100%',
        position: 'sticky',
        top: 0,
        zIndex: 1100,
        minHeight: 64,
        background: 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      <div style={{ boxSizing: 'border-box', display: 'flex', alignItems: 'center', minHeight: 64, gap: 8, paddingInline: 16 }}>
        <h1 className="md-truncate" style={{ flex: 1, minWidth: 0, margin: 0, ...typeRole('title-large') }}>
          {title}
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }} />
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------------------------
// EntButton (size "small": 40dp, pill, icon 20, label-large). The label is the <button>'s own text node,
// the icon sits in a leading span. `.md-state-layer` supplies hover / focus / pressed.
// ---------------------------------------------------------------------------------------------
export interface ConsoleButtonProps {
  variant: 'filled' | 'tonal';
  icon?: string;
  children: string;
}

export function ConsoleButton({ variant, icon, children }: ConsoleButtonProps) {
  return (
    <button
      type="button"
      data-ent-button={variant}
      className="md-state-layer"
      style={{
        appearance: 'none',
        border: 'none',
        margin: 0,
        cursor: 'pointer',
        boxSizing: 'border-box',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: 40,
        minHeight: 40,
        minWidth: 64,
        paddingBlock: 6,
        paddingInline: 16,
        borderRadius: 'var(--md-sys-shape-corner-full)',
        whiteSpace: 'nowrap',
        ...typeRole('label-large'),
        background: variant === 'filled' ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-secondary-container)',
        color: variant === 'filled' ? 'var(--md-sys-color-on-primary)' : 'var(--md-sys-color-on-secondary-container)',
      }}
    >
      {icon ? (
        <span style={{ display: 'inherit', marginInlineEnd: 4 }}>
          <M3Icon name={icon} size={20} />
        </span>
      ) : null}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------------------------
// EntToolbar (docked): Paper on surface > <div role="toolbar"> 64dp min-height, gap 8, padding-inline 16.
// The source's style="background:surface-container;border-radius:12px" never reached it (see PORT-NOTES D1).
// ---------------------------------------------------------------------------------------------
export function ConsoleToolbar({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--md-sys-color-surface)', borderRadius: 0 }}>
      <div
        role="toolbar"
        aria-label={label}
        style={{ boxSizing: 'border-box', display: 'flex', alignItems: 'center', minHeight: 64, gap: 8, paddingInline: 16 }}
      >
        {children}
      </div>
    </div>
  );
}

// EntIconButton (standard, small): 40dp container inside a 48dp target, 24dp glyph = M3IconButton "sm".
export function ConsoleIconButton({ icon, label }: { icon: string; label: string }) {
  return <M3IconButton generation="standard" size="sm" icon={icon} label={label} />;
}
