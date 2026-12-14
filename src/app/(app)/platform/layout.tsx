'use client';

import { usePathname } from 'next/navigation';
import { PlatformProvider, usePlatformTheme } from '@/components/platform/PlatformProvider';
import { PlatformShell } from '@/components/platform/PlatformShell';
import '@/i18n/surfaces/platform';

const BARE = new Set(['/platform/login', '/platform/forgot-password', '/platform/set-password']);

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // One brand colour for the whole area, sign-in included, so moving from the sign-in page into the portal does not flash another one.
  usePlatformTheme();
  // The sign-in and forgot-password pages are part of /platform but are not behind the sign-in (the route guard leaves them open); the
  // choose-a-password page is bare too, because it needs a session but not company staff yet (the portal checks that after it).
  if (BARE.has(pathname)) return <>{children}</>;
  return (
    <PlatformProvider>
      <PlatformShell>{children}</PlatformShell>
    </PlatformProvider>
  );
}
