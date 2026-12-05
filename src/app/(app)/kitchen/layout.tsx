'use client';

import { StaffProvider } from '@/components/staff/StaffProvider';

// The kitchen display is for the kitchen and for anyone above it. Everyone else is sent to sign in or to their own home.
export default function KitchenLayout({ children }: { children: React.ReactNode }) {
  return <StaffProvider roles={['owner', 'manager', 'kitchen', 'waiter']}>{children}</StaffProvider>;
}
