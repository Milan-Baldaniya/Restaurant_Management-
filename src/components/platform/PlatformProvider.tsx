'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { readWho, signOutCompany } from '@/lib/platform/auth';
import { accountColour, deviceColour } from '@/lib/platform/colour';
import { PLATFORM_SEED } from '@/lib/platform/theme';
import type { PlatformWho } from '@/lib/platform/types';
import { supabase } from '@/lib/supabase/client';
import { APP_DEFAULT_SEED, useAppTheme } from '@/providers/AppThemeProvider';
import { VenueToast } from '@/components/admin/venue/VenueToast';
import { FoodLoader } from '@/components/ui/FoodLoader';
import { BTN, LinkButton } from './ui';

interface PlatformContextValue {
  who: PlatformWho;
  signOut: () => Promise<void>;
  /** One short confirmation that names what happened ("Plan changed to Pro"). */
  notify: (message: string) => void;
}

const PlatformContext = React.createContext<PlatformContextValue | null>(null);

export function usePlatform(): PlatformContextValue {
  const ctx = React.useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside <PlatformProvider>');
  return ctx;
}

/** The portal wears the company's own brand colour while it is on screen, and gives the app its default back when it is left. */
export function usePlatformTheme() {
  const { setSeed } = useAppTheme();
  React.useEffect(() => {
    setSeed(deviceColour() ?? PLATFORM_SEED);
    return () => setSeed(APP_DEFAULT_SEED);
  }, [setSeed]);
}

type State = { status: 'checking' } | { status: 'ready'; who: PlatformWho } | { status: 'not-staff' } | { status: 'failed' };

/**
 * The page-level half of the company guard. The server's route guard has already refused anyone with no sign-in; this asks the database
 * who the person is to the company. What they may read or change is decided by the platform_* functions (each one checks), never here.
 * A signed-in person who is not company staff (a restaurant's owner who typed the address) is told so and is NOT signed out of their
 * restaurant: only the sign-in page signs people out.
 */
export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();
  const [state, setState] = React.useState<State>({ status: 'checking' });
  const [attempt, setAttempt] = React.useState(0);
  const { setSeed } = useAppTheme();
  const [toast, setToast] = React.useState<string | null>(null);
  const closeToast = React.useCallback(() => setToast(null), []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!data.session) return router.replace(`/platform/login?next=${encodeURIComponent(pathname)}`);
      // The colour theme this person chose, kept on their account, so it is the same on every device.
      const colour = accountColour(data.session.user);
      if (colour) setSeed(colour);
      const who = await readWho();
      if (cancelled) return;
      setState(who === undefined ? { status: 'failed' } : who === null ? { status: 'not-staff' } : { status: 'ready', who });
    })();
    return () => {
      cancelled = true;
    };
    // The check runs once per mount (and when retried); moving between portal pages must not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, attempt]);

  const signOut = React.useCallback(async () => {
    await signOutCompany();
    router.replace('/platform/login');
  }, [router]);

  const value = React.useMemo<PlatformContextValue | null>(
    () => (state.status === 'ready' ? { who: state.who, signOut, notify: setToast } : null),
    [state, signOut],
  );

  if (state.status === 'checking') return <FoodLoader text={t('common.loading')} />;

  if (!value) {
    const notStaff = state.status === 'not-staff';
    return (
      <main className="fixed inset-0 flex items-center justify-center overflow-y-auto bg-surface p-4 text-on-surface">
        <section className="flex w-full max-w-md flex-col items-start gap-4" data-testid={notStaff ? 'platform-no-access' : 'platform-check-failed'}>
          <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-m3-md bg-surface-container-highest text-on-surface-variant">
            <EntIcon name={notStaff ? 'lock' : 'error'} size={24} />
          </span>
          <h1 className="m-0 text-m3-headline-small">{notStaff ? t('platform.noAccess.title') : t('platform.noAccess.failedTitle')}</h1>
          <p className="m-0 text-m3-body-large text-on-surface-variant">{notStaff ? t('platform.noAccess.body') : t('platform.noAccess.failedBody')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {notStaff ? (
              <LinkButton component={Link} href="/admin" icon="storefront" variant="tonal" sx={BTN}>
                {t('platform.noAccess.openAdmin')}
              </LinkButton>
            ) : (
              <EntButton icon="refresh" variant="tonal" onClick={() => { setState({ status: 'checking' }); setAttempt((n) => n + 1); }} sx={BTN}>
                {t('common.retry')}
              </EntButton>
            )}
            <EntButton variant="text" icon="logout" onClick={() => void signOut()} sx={BTN} data-testid="platform-sign-out-denied">
              {t('platform.shell.signOut')}
            </EntButton>
          </div>
        </section>
      </main>
    );
  }

  return (
    <PlatformContext.Provider value={value}>
      {children}
      <VenueToast message={toast} onClose={closeToast} />
    </PlatformContext.Provider>
  );
}
