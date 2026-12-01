'use client';

// Chrome-less render of one item — the viewport simulator's iframe target and the visual-regression
// harness's capture surface:  /design-system/embed?item=<id>&mode=<light|dark|lightHc|darkHc>&seed=<#rrggbb>&p=<json props>&bare=1
// (bare=1: a source card exactly as its own page renders it, with no heading or frame).
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { DsThemeScope, parseMode } from './DsThemeScope';
import { DsViewer } from './DsViewer';
import { findNavItem } from './nav';
import { DEFAULT_SEED, isSeedHex } from '@/design-system/theme';

export function parseProps(raw: string | null): Record<string, unknown> | undefined {
  if (!raw) return undefined;
  try { const v = JSON.parse(raw); return v && typeof v === 'object' ? v : undefined; } catch { return undefined; }
}

export function DsEmbed({ readme }: { readme: string }) {
  const sp = useSearchParams();
  const item = findNavItem(sp.get('item'));
  const mode = parseMode(sp.get('mode'));
  const seed = isSeedHex(sp.get('seed')) ? (sp.get('seed') as string) : DEFAULT_SEED;
  return (
    <DsThemeScope mode={mode} seed={seed}>
      <div
        data-testid="m3-contrast-surface"
        data-item={item.id}
        className="h-screen overflow-auto bg-[color:var(--md-sys-color-surface)] text-[color:var(--md-sys-color-on-surface)]"
      >
        <DsViewer item={item} readme={readme} templateProps={parseProps(sp.get('p'))} bare={sp.get('bare') === '1'} />
      </div>
    </DsThemeScope>
  );
}
