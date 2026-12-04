// The colour theme a company staff member chose for the portal. It is kept on their ACCOUNT (the sign-in's user data), so it follows them to
// any device, and copied to this browser so the portal paints the right colour before the account has been read (the sign-in page, a reload).
// Only the ready-made themes are accepted: whatever is stored is checked against that list before it is used.
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import { PLATFORM_COLOURS } from './theme';

// v2: the portal's default colour became the brand orange, and a colour remembered under the old key (from before the logo) is not carried over.
const DEVICE_KEY = 'rm:v2:platform-colour';
const ACCOUNT_KEY = 'platform_colour';

const known = (value: unknown): value is string =>
  typeof value === 'string' && PLATFORM_COLOURS.some((c) => c.hex.toUpperCase() === value.toUpperCase());

/** The theme remembered on this device, if there is one. */
export function deviceColour(): string | null {
  try {
    const value = window.localStorage.getItem(DEVICE_KEY);
    return known(value) ? value : null;
  } catch {
    return null;
  }
}

function rememberOnDevice(hex: string) {
  try {
    window.localStorage.setItem(DEVICE_KEY, hex);
  } catch {
    /* private mode or blocked storage: the account still has it */
  }
}

/** The theme saved on the signed-in person's account, if there is one. Also remembers it on this device. */
export function accountColour(user: User | null | undefined): string | null {
  const value = user?.user_metadata?.[ACCOUNT_KEY];
  if (!known(value)) return null;
  rememberOnDevice(value);
  return value;
}

/** Saves the choice on this device and on the account. Resolves false when the account could not be updated (the device still has it). */
export async function saveColour(hex: string): Promise<boolean> {
  if (!known(hex)) return false;
  rememberOnDevice(hex);
  try {
    const { error } = await supabase.auth.updateUser({ data: { [ACCOUNT_KEY]: hex } });
    return !error;
  } catch {
    return false;
  }
}
