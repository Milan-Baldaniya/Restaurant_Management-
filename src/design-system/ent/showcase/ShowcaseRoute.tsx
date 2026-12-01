'use client';

// Client body of /design-system/showcase-app — the document the "Kitchen sink" card embeds in an <iframe>.
// Same providers as /design-system/embed: the shell's theme scope, driven by ?mode=<light|dark|lightHc|darkHc>[&seed=#rrggbb].
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { DsThemeScope, parseMode } from '@/design-system/docs/DsThemeScope';
import { DEFAULT_SEED, isSeedHex } from '@/design-system/theme';
import ShowcaseApp from './ShowcaseApp';

export default function ShowcaseRoute() {
  const sp = useSearchParams();
  const mode = parseMode(sp.get('mode'));
  const seed = isSeedHex(sp.get('seed')) ? (sp.get('seed') as string) : DEFAULT_SEED;
  return (
    <DsThemeScope mode={mode} seed={seed}>
      <ShowcaseApp />
    </DsThemeScope>
  );
}
