import type { StaffRole } from '@/lib/services/types';

export const KITCHEN_HOME = '/kitchen';
export const ADMIN_HOME = '/admin';

// Owners and managers land in the back office; kitchen and waiter staff land on the kitchen display.
export function staffLanding(role: StaffRole | null): string {
  return role === 'owner' || role === 'manager' ? ADMIN_HOME : KITCHEN_HOME;
}

/** A `?next=` target is honoured only when it is a path on this site, never an absolute or protocol-relative URL. */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes(String.fromCharCode(92))) return null;
  return next;
}
