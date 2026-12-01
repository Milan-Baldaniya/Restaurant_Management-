'use client';

// Canvas content for one sidebar item: the readme, a live template, a kit screen, or a card specimen.
// Shared by the shell (inline) and the embed route (the viewport simulator's iframe).
import * as React from 'react';
import { EnterpriseConsole } from '../ui_kits/enterprise-console';
import { TEMPLATES, type TemplateEntry } from '../templates';
import { ReadmeView } from './ReadmeView';
import { CardView } from './CardView';
import { SPECIMEN_META, TierView } from './specimens';
import type { NavItem } from './nav';

export const templateDefaults = (t: TemplateEntry): Record<string, unknown> =>
  Object.fromEntries(Object.entries(t.props).map(([k, v]) => [k, v.default]));

export function DsViewer({ item, readme, templateProps, bare = false }: { item: NavItem; readme: string; templateProps?: Record<string, unknown>; bare?: boolean }) {
  switch (item.kind) {
    case 'readme':
      return <ReadmeView source={readme} />;
    case 'template': {
      const t = TEMPLATES.find((x) => x.slug === item.slug);
      if (!t) return <p role="alert">Template {item.slug} is not available.</p>;
      const Template = t.Component;
      return (
        <div data-testid="ds-template" data-template={t.slug}>
          <Template {...templateDefaults(t)} {...templateProps} />
        </div>
      );
    }
    case 'kit':
      return (
        <div data-testid="ds-kit" className="h-full min-h-[640px]">
          <EnterpriseConsole key={item.id} initialPage={item.kitPage === 'app' ? 'invoices' : item.kitPage} />
        </div>
      );
    case 'card':
      if (!item.card) return null;
      return <CardView card={item.card} bare={bare} />;
    case 'specimens':
      return (
        <div data-testid="ds-specimens" className="flex flex-col gap-10">
          {Array.from(new Set(SPECIMEN_META.map((s) => s.tier))).map((tier) => (
            <section key={tier} aria-label={tier}>
              <TierView tier={tier} />
            </section>
          ))}
        </div>
      );
  }
}
