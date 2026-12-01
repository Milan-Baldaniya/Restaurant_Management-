import { Suspense } from 'react';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Metadata } from 'next';
import { DsEmbed } from '@/design-system/docs/DsEmbed';

export const metadata: Metadata = { title: 'Design system embed', robots: { index: false }, icons: { icon: 'data:,' } };

const readReadme = () => fs.readFile(path.join(process.cwd(), 'src/design-system/docs/README.md'), 'utf8');

// Chrome-less render of one design-system item. Loaded by the shell's viewport simulator (iframe) and by the
// visual-regression harness. See DsEmbed for the query contract.
export default async function DesignSystemEmbedPage() {
  const readme = await readReadme();
  return (
    <Suspense fallback={null}>
      <DsEmbed readme={readme} />
    </Suspense>
  );
}
