'use client';

import { usePathname } from 'next/navigation';
import { AdminShell, AdminUnavailable } from '@/components/admin/AdminShell';
import { StaffProvider, useStaff } from '@/components/staff/StaffProvider';
import '@/i18n/surfaces/admin';

const BARE = new Set(['/admin/login', '/admin/set-password', '/admin/forgot-password']);

function Gate({ children }: { children: React.ReactNode }) {
  const { services } = useStaff();
  // Every restaurant has an admin service now; this only trips when the person's restaurant could not be loaded at all, and the shell then says so instead of showing broken screens.
  return <AdminShell>{services?.admin ? children : <AdminUnavailable />}</AdminShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The sign-in page is part of /admin but is not behind the sign-in. The page where someone asks for a password-reset link is bare too, and so is the page where a new member chooses a password: it
  // needs only a session (the route guard checks that), not an owner or manager role, because a cook arrives there from the same link.
  if (BARE.has(pathname)) return <>{children}</>;
  return (
    <StaffProvider roles={['owner', 'manager']}>
      <Gate>{children}</Gate>
    </StaffProvider>
  );
}
