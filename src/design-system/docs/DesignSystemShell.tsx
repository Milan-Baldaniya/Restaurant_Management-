'use client';

// /design-system — two-pane documentation shell: collapsible, searchable sidebar generated from the source
// manifest; a canvas that shows the readme, a live template, an enterprise-console screen or a specimen;
// and a header with the four theme modes, a brand-seed switcher and a responsive viewport simulator.
// All state that identifies what is on screen lives in the URL (?item=&mode=&seed=&vp=&p=), so every view is
// linkable and the same URL (under /design-system/embed) is what the simulator iframe and the regression
// harness load.
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { M3Icon } from '@/design-system';
import '../ui_kits/enterprise-console/kit-icons';
import { DsThemeScope, composeMode, modeParts, parseMode, type DsMode } from './DsThemeScope';
import { DsViewer, templateDefaults } from './DsViewer';
import { parseProps } from './DsEmbed';
import { filterNav, findNavItem, sectionOf, type NavItem } from './nav';
import { TEMPLATES } from '../templates';
import { DEFAULT_SEED, SEED_PRESETS, isSeedHex } from '@/design-system/theme';

const VIEWPORTS = [375, 768, 1280, 1440] as const;
const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--md-sys-color-secondary)]';
const onSurface = 'text-[color:var(--md-sys-color-on-surface)]';
const onVariant = 'text-[color:var(--md-sys-color-on-surface-variant)]';
const outline = 'border-[color:var(--md-sys-color-outline)]';
const hairline = 'border-[color:var(--md-sys-color-outline-variant)]';

function useDsUrl() {
  const sp = useSearchParams();
  const update = React.useCallback((patch: Record<string, string | null>, how: 'push' | 'replace' = 'push') => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) { if (v === null) next.delete(k); else next.set(k, v); }
    const url = `${window.location.pathname}?${next.toString()}`;
    if (how === 'push') window.history.pushState(null, '', url); else window.history.replaceState(null, '', url);
  }, []);
  return { sp, update };
}

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex overflow-hidden rounded-full border ${outline}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`min-h-11 min-w-11 px-4 text-[length:var(--md-sys-typescale-label-large-size)] font-medium ${focus} ${on
              ? 'bg-[color:var(--md-sys-color-secondary-container)] text-[color:var(--md-sys-color-on-secondary-container)]'
              : `bg-transparent ${onSurface} hover:bg-[color:var(--md-sys-color-surface-container-high)]`}`}
          >{o.label}</button>
        );
      })}
    </div>
  );
}

function SeedPicker({ seed, onChange }: { seed: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = React.useState(seed);
  React.useEffect(() => setDraft(seed), [seed]);
  return (
    <div className="flex flex-wrap items-center gap-1">
      <div role="radiogroup" aria-label="Brand seed colour" className="flex flex-wrap">
        {SEED_PRESETS.map((p) => {
          const on = p.hex.toUpperCase() === seed.toUpperCase();
          return (
            <button
              key={p.hex} type="button" role="radio" aria-checked={on} aria-label={`${p.name} ${p.hex}`} title={`${p.name} ${p.hex}`}
              onClick={() => onChange(p.hex)} className={`grid min-h-11 min-w-11 place-items-center rounded-full ${focus}`}
            >
              <span
                className={`block h-6 w-6 rounded-full border-2 ${on ? 'border-[color:var(--md-sys-color-on-surface)]' : hairline}`}
                style={{ backgroundColor: p.hex }}
              />
            </button>
          );
        })}
      </div>
      <input
        aria-label="Custom brand seed hex" value={draft} spellCheck={false} inputMode="text" maxLength={7} placeholder={DEFAULT_SEED}
        onChange={(e) => { setDraft(e.target.value); if (isSeedHex(e.target.value)) onChange(e.target.value.toUpperCase()); }}
        className={`min-h-11 w-28 rounded-[var(--md-sys-shape-corner-small)] border bg-transparent px-3 font-mono text-[length:var(--md-sys-typescale-body-medium-size)] ${outline} ${onSurface} ${focus}`}
      />
    </div>
  );
}

function TemplateProps({ slug, overrides, onChange }: { slug: string; overrides: Record<string, unknown>; onChange: (next: Record<string, unknown>) => void }) {
  const t = TEMPLATES.find((x) => x.slug === slug);
  if (!t || Object.keys(t.props).length === 0) return null;
  const values = { ...templateDefaults(t), ...overrides };
  return (
    <div role="group" aria-label={`${t.name} props`} className={`flex flex-wrap items-center gap-x-6 gap-y-1 border-b px-4 py-2 ${hairline} bg-[color:var(--md-sys-color-surface-container-low)]`}>
      <span className={`text-[length:var(--md-sys-typescale-label-large-size)] font-medium ${onSurface}`}>Props</span>
      {Object.entries(t.props).map(([name, def]) => (
        <label key={name} className={`flex min-h-11 items-center gap-2 text-[length:var(--md-sys-typescale-body-medium-size)] ${onSurface}`}>
          <span className={onVariant}>{name}</span>
          {def.editor === 'boolean' ? (
            <input type="checkbox" checked={Boolean(values[name])} onChange={(e) => onChange({ ...overrides, [name]: e.target.checked })} className="h-5 w-5 accent-[color:var(--md-sys-color-primary)]" />
          ) : (
            <select
              value={String(values[name])} onChange={(e) => onChange({ ...overrides, [name]: e.target.value })}
              className={`min-h-11 rounded-[var(--md-sys-shape-corner-small)] border bg-[color:var(--md-sys-color-surface)] px-2 ${outline} ${onSurface} ${focus}`}
            >{def.options?.map((o) => <option key={o} value={o}>{o}</option>)}</select>
          )}
        </label>
      ))}
    </div>
  );
}

function Sidebar({ activeId, onSelect, query, onQuery }: { activeId: string; onSelect: (id: string) => void; query: string; onQuery: (q: string) => void }) {
  const active = findNavItem(activeId);
  const [open, setOpen] = React.useState<Record<string, boolean>>(() => ({ [sectionOf(active).id]: true }));
  React.useEffect(() => { setOpen((o) => ({ ...o, [sectionOf(active).id]: true })); }, [active]);
  const searching = query.trim().length > 0;
  const sections = filterNav(query);

  const link = (item: NavItem) => {
    const on = item.id === activeId;
    return (
      <li key={item.id}>
        <a
          href={`?item=${encodeURIComponent(item.id)}`} aria-current={on ? 'page' : undefined}
          onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onSelect(item.id); }}
          className={`flex min-h-11 items-center rounded-full px-4 text-[length:var(--md-sys-typescale-label-large-size)] ${focus} ${on
            ? 'bg-[color:var(--md-sys-color-secondary-container)] font-medium text-[color:var(--md-sys-color-on-secondary-container)]'
            : `${onSurface} hover:bg-[color:var(--md-sys-color-surface-container-high)]`}`}
        >{item.label}</a>
      </li>
    );
  };

  return (
    <nav aria-label="Design system" className="flex h-full flex-col">
      <div className="p-3">
        <input
          type="search" aria-label="Search the design system" placeholder="Search" value={query} onChange={(e) => onQuery(e.target.value)}
          className={`min-h-11 w-full rounded-full border bg-[color:var(--md-sys-color-surface-container-high)] px-4 text-[length:var(--md-sys-typescale-body-large-size)] ${outline} ${onSurface} ${focus}`}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-6">
        {sections.length === 0 ? <p role="status" className={`px-4 py-6 ${onVariant}`}>No matches for &ldquo;{query}&rdquo;.</p> : null}
        {sections.map((s) => {
          if (s.flat) return <ul key={s.id} className="mb-1">{s.items.map(link)}</ul>;
          const expanded = searching || !!open[s.id];
          const groups = Array.from(new Set(s.items.map((i) => i.group ?? '')));
          return (
            <section key={s.id} className="mb-1">
              <button
                type="button" aria-expanded={expanded} aria-controls={`nav-${s.id}`}
                onClick={() => setOpen((o) => ({ ...o, [s.id]: !expanded }))}
                className={`flex min-h-11 w-full items-center gap-2 rounded-full px-4 text-left text-[length:var(--md-sys-typescale-title-small-size)] font-medium ${onSurface} hover:bg-[color:var(--md-sys-color-surface-container-high)] ${focus}`}
              >
                <M3Icon name="ChevronRight" size={20} className={`shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`} />
                <span className="flex-1">{s.label}</span>
                <span className={`text-[length:var(--md-sys-typescale-label-medium-size)] ${onVariant}`} aria-label={`${s.items.length} items`}>{s.items.length}</span>
              </button>
              {expanded ? (
                <div id={`nav-${s.id}`} className="ml-3">
                  {groups.map((g) => (
                    <div key={g || 'all'}>
                      {g && groups.length > 1 ? <p className={`px-4 pb-1 pt-3 text-[length:var(--md-sys-typescale-label-medium-size)] uppercase tracking-wider ${onVariant}`}>{g}</p> : null}
                      <ul>{s.items.filter((i) => (i.group ?? '') === g).map(link)}</ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </nav>
  );
}

function ShellInner({ readme }: { readme: string }) {
  const { sp, update } = useDsUrl();
  const item = findNavItem(sp.get('item'));
  const mode = parseMode(sp.get('mode'));
  const seed = isSeedHex(sp.get('seed')) ? (sp.get('seed') as string).toUpperCase() : DEFAULT_SEED;
  const vpParam = Number(sp.get('vp'));
  const vp = (VIEWPORTS as readonly number[]).includes(vpParam) ? vpParam : null;
  const overrides = parseProps(sp.get('p')) ?? {};
  const [query, setQuery] = React.useState('');
  const [navOpen, setNavOpen] = React.useState(false);
  const { dark, hc } = modeParts(mode);

  const select = (id: string) => { update({ item: id, p: null }); setNavOpen(false); };
  const setMode = (m: DsMode) => update({ mode: m === 'light' ? null : m }, 'replace');
  const embedParams = new URLSearchParams({ item: item.id, mode, seed });
  if (sp.get('p')) embedParams.set('p', sp.get('p') as string);

  return (
    <DsThemeScope mode={mode} seed={seed}>
      <div data-testid="m3-contrast-surface" data-item={item.id} className={`flex h-screen flex-col overflow-hidden bg-[color:var(--md-sys-color-surface)] ${onSurface}`}>
        <header className={`flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-3 py-1 ${hairline} bg-[color:var(--md-sys-color-surface-container)]`}>
          <button
            type="button" aria-label="Toggle navigation" aria-expanded={navOpen} onClick={() => setNavOpen((o) => !o)}
            className={`grid min-h-11 min-w-11 place-items-center rounded-full md:hidden ${focus}`}
          ><span aria-hidden="true" className="text-xl leading-none">☰</span></button>
          <div className="mr-auto min-w-0">
            <p className={`truncate text-[length:var(--md-sys-typescale-title-large-size)] ${onSurface}`}>Enterprise M3 Design System</p>
          </div>
          <Segmented<'light' | 'dark'> label="Colour scheme" value={dark ? 'dark' : 'light'} onChange={(v) => setMode(composeMode(v === 'dark', hc))}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
          <button
            type="button" role="switch" aria-checked={hc} onClick={() => setMode(composeMode(dark, !hc))}
            className={`min-h-11 rounded-full border px-4 text-[length:var(--md-sys-typescale-label-large-size)] font-medium ${outline} ${focus} ${hc
              ? 'bg-[color:var(--md-sys-color-secondary-container)] text-[color:var(--md-sys-color-on-secondary-container)]'
              : `bg-transparent ${onSurface}`}`}
          >High contrast</button>
          <SeedPicker seed={seed} onChange={(hex) => update({ seed: hex.toUpperCase() === DEFAULT_SEED ? null : hex.toUpperCase() }, 'replace')} />
          <Segmented<string> label="Viewport" value={vp ? String(vp) : 'full'} onChange={(v) => update({ vp: v === 'full' ? null : v }, 'replace')}
            options={[{ value: 'full', label: 'Full' }, ...VIEWPORTS.map((w) => ({ value: String(w), label: String(w) }))]} />
        </header>

        <div className="relative flex min-h-0 flex-1">
          <aside
            className={`${navOpen ? 'absolute inset-y-0 left-0 z-20 w-72 shadow-lg' : 'hidden'} shrink-0 border-r md:static md:block md:w-72 ${hairline} bg-[color:var(--md-sys-color-surface-container-low)]`}
          >
            <Sidebar activeId={item.id} onSelect={select} query={query} onQuery={setQuery} />
          </aside>
          <main id="ds-canvas" tabIndex={-1} aria-label={item.label} className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {item.kind === 'template' && item.slug ? <TemplateProps slug={item.slug} overrides={overrides} onChange={(next) => update({ p: Object.keys(next).length ? JSON.stringify(next) : null }, 'replace')} /> : null}
            {/* The scroll container is a labelled, focusable region so keyboard users can scroll it (axe scrollable-region-focusable). */}
            <div role="region" aria-label={`${item.label} preview`} tabIndex={0} className={`min-h-0 flex-1 overflow-auto ${focus}`}>
              {vp ? (
                <div className="flex h-full min-h-[560px] items-stretch justify-center overflow-auto bg-[color:var(--md-sys-color-surface-container-low)] p-4">
                  <iframe
                    key={embedParams.toString()} title={`${item.label} at ${vp}px`} src={`/design-system/embed?${embedParams.toString()}`}
                    data-testid="ds-viewport-frame" className={`box-content shrink-0 rounded-[var(--md-sys-shape-corner-medium)] border ${hairline} bg-[color:var(--md-sys-color-surface)]`}
                    style={{ width: vp }}
                  />
                </div>
              ) : (
                <div className="h-full"><DsViewer item={item} readme={readme} templateProps={overrides} /></div>
              )}
            </div>
          </main>
        </div>
      </div>
    </DsThemeScope>
  );
}

export function DesignSystemShell({ readme }: { readme: string }) {
  return <ShellInner readme={readme} />;
}

