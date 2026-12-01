import { Suspense } from 'react';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Metadata } from 'next';
import { DesignSystemShell } from '@/design-system/docs/DesignSystemShell';

// icons: an empty data URI stops the browser requesting /favicon.ico (the app ships none), which showed up as a 404 on every view.
export const metadata: Metadata = { title: 'Design system — Enterprise M3', icons: { icon: 'data:,' } };

// The readme is a byte-for-byte copy of the source design system's readme.md; it is read at build time.
const readReadme = () => fs.readFile(path.join(process.cwd(), 'src/design-system/docs/README.md'), 'utf8');

export default async function DesignSystemPage() {
  const readme = await readReadme();
  return (
    <Suspense fallback={null}>
      <DesignSystemShell readme={readme} />
    </Suspense>
  );
}
