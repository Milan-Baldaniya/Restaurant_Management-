import type { Metadata } from 'next';
import { PlatformTranslationsPage } from '@/components/platform/translations/PlatformTranslationsPage';

export const metadata: Metadata = { title: 'Translations · Company portal' };

export default function Page() {
  return <PlatformTranslationsPage />;
}
