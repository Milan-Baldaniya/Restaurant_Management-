import { supabase } from '@/lib/supabase/client';

/**
 * Whether the person who has just signed in is still on the temporary password they were handed (the system marks a new account with
 * `must_change_password`). A demo account has no real session, and any trouble asking is treated as "no": the person simply lands
 * where they were going.
 */
export async function mustChoosePassword(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getUser();
    return data.user?.user_metadata?.must_change_password === true;
  } catch {
    return false;
  }
}
