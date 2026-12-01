'use client';

import * as React from 'react';
import { M3Fab, M3RailItem } from '@/design-system';
import { NAV, type KitPage } from './data';
import { KitBadge, KitIconButton, typeScale } from './composed';
import { KitSearch } from './composed-inputs';

// ---------------------------------------------------------------------------------------------
// EntNavigationRail — composed. M3NavigationRail is a 96 dp specimen whose FAB is hard-wired
// (edit / "Edit", no onClick) and whose width / spacing do not match the 80 dp rail the kit uses;
// the destinations are M3RailItem, the FAB slot takes the M3Fab the kit passes in.
// ---------------------------------------------------------------------------------------------
interface KitNavigationRailProps {
  items: { value: KitPage; label: string; icon: string; badge?: number }[];
  value: KitPage;
  onChange: (value: KitPage) => void;
  fab?: React.ReactNode;
  style?: React.CSSProperties;
}

function KitNavigationRail({ items, value, onChange, fab, style }: KitNavigationRailProps) {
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
        gap: 12,
        paddingBlock: 12,
        background: 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
        ...style,
      }}
    >
      {fab ? <div style={{ display: 'flex', justifyContent: 'center', paddingBlockEnd: 8 }}>{fab}</div> : null}
      {items.slice(0, 6).map((item) => (
        <M3RailItem
          key={item.value}
          selected={item.value === value}
          labelText={item.label}
          icon={item.icon}
          badge={item.badge != null ? 'large' : 'none'}
          badgeCount={item.badge}
          onSelect={() => onChange(item.value)}
          // M3RailItem is a 104x64 cell with 4 dp gap; EntNavigationRail: 80 dp rail, 66 dp items (8 dp padding, 2 dp gap).
          style={{ width: '100%', height: 66, paddingBlock: 8, paddingInline: 0, gap: 2 }}
        />
      ))}
    </nav>
  );
}

// ---------------------------------------------------------------------------------------------
// EntAppBar — composed. M3AppBar always renders a leading slot + its own headline block and cannot
// host the search combobox, badge and avatar the kit places in the action area. Sticky, surface at
// rest and surface-container once the content has scrolled (a colour change, not a shadow).
// ---------------------------------------------------------------------------------------------
interface KitAppBarProps {
  title: string;
  scrolled?: boolean;
  actions?: React.ReactNode;
}

function KitAppBar({ title, scrolled = false, actions }: KitAppBarProps) {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 'var(--md-sys-z-app-bar)',
        minHeight: 64,
        flex: '0 0 auto',
        background: scrolled ? 'var(--md-sys-color-surface-container)' : 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
        transition: 'background-color var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', minHeight: 64, gap: 8, paddingInline: 16, boxSizing: 'border-box' }}>
        <h1 className="md-truncate" style={{ flex: 1, minWidth: 0, margin: 0, ...typeScale('title-large') }}>
          {title}
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>{actions}</div>
      </div>
    </header>
  );
}

export interface ShellProps {
  page: KitPage;
  onPage: (page: KitPage) => void;
  title: string;
  query: string;
  onQuery: (query: string) => void;
  children?: React.ReactNode;
  onCreate: () => void;
}

export function Shell({ page, onPage, title, query, onQuery, children, onCreate }: ShellProps) {
  const [scrolled, setScrolled] = React.useState(false);
  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 0, background: 'var(--md-sys-color-surface)' }}>
      <KitNavigationRail
        items={NAV}
        value={page}
        onChange={onPage}
        fab={<M3Fab icon="add" label="Create invoice" color="primary-container" onClick={onCreate} />}
        style={{ borderInlineEnd: '1px solid var(--md-sys-color-outline-variant)' }}
      />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <KitAppBar
          title={title}
          scrolled={scrolled}
          actions={
            <>
              <KitSearch
                label="Search invoices"
                width={280}
                value={query}
                onChange={onQuery}
                onClear={() => onQuery('')}
                suggestions={[
                  { value: '1', label: 'Invoice 4821', recent: true },
                  { value: '2', label: 'Northwind Traders', recent: true },
                  { value: '3', label: 'Overdue this month' },
                ]}
              />
              <KitBadge count={3}>
                <KitIconButton icon="notifications" label="Notifications, 3 unread" />
              </KitBadge>
              <KitIconButton icon="help" label="Help" />
              <span
                style={{
                  width: 40,
                  height: 40,
                  marginInlineStart: 8,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--md-sys-color-primary-container)',
                  color: 'var(--md-sys-color-on-primary-container)',
                  fontSize: 'var(--md-sys-typescale-title-medium-size)',
                  fontWeight: 500,
                }}
              >
                AL
              </span>
            </>
          }
        />
        <main
          style={{ flex: 1, minHeight: 0, overflow: 'auto' }}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
