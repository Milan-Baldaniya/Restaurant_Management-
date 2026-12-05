import type { Metadata } from 'next';
import { PlatformSettingsPage } from '@/components/platform/settings/PlatformSettingsPage';

export const metadata: Metadata = { title: 'Settings · Company portal' };

export default function Page() {
  return <PlatformSettingsPage />;
}
