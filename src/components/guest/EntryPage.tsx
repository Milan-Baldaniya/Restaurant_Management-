'use client';

import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { EntButton } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { readGuest, saveEntry } from '@/lib/guest-session';
import { cleanQrToken } from '@/lib/qr-token';
import { recordScan } from '@/lib/scan';
import { getServices, guestDetailsRequired, type EntryResult, type RestaurantInfo } from '@/lib/services';
import { NotFoundPage } from '@/components/not-found/NotFoundPage';
import { GuestShell } from './GuestShell';
import { PortalSplash } from './PortalSplash';
import { rememberMenuVersion } from './v2/menu-version';

type State =
  | { kind: 'loading' }
  | { kind: 'missing' } // unknown restaurant, or a table that does not exist: the not-found page, in the restaurant's voice
  | { kind: 'inactive'; restaurant: RestaurantInfo }
  | { kind: 'error' };

function Message({ restaurant, title, body, onRetry }: { restaurant: RestaurantInfo | null; title: string; body: string; onRetry?: () => void }) {
  const { t } = useLocale();
  return (
    <GuestShell restaurant={restaurant}>
      <section className="flex max-w-xl flex-col gap-4 py-8" data-testid="entry-message">
        <h1 className="text-m3-headline-large m3-medium:text-m3-display-small">{title}</h1>
        <p className="text-m3-body-large text-on-surface-variant">{body}</p>
        {onRetry ? (
          <div className="pt-2">
            <EntButton size="medium" icon="refresh" onClick={onRetry} sx={{ height: 'auto', minHeight: (theme: any) => theme.spacing(14), whiteSpace: 'normal' }}>
              {t('common.retry')}
            </EntButton>
          </div>
        ) : null}
      </section>
    </GuestShell>
  );
}

/**
 * The page behind a table's QR code. It is almost always on screen for a moment: it works out which restaurant and table
 * the link means, remembers them for the visit, and moves the guest on. It only becomes a screen when something is wrong.
 *
 * `initial` (docs/perf G5): when the server has already looked the link up and found something wrong (no such restaurant, a table that does not exist, a restaurant that
 * is switched off), it says so and the page starts on that screen: no lookup in the browser, no splash first. A link that worked never gets here (the server draws the menu).
 */
export function EntryPage({ initial }: { initial?: Exclude<EntryResult, { status: 'ok' }> } = {}) {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLocale();
  const [state, setState] = React.useState<State>(() =>
    !initial ? { kind: 'loading' } : initial.status === 'inactive' ? { kind: 'inactive', restaurant: initial.restaurant } : { kind: 'missing' },
  );
  const [attempt, setAttempt] = React.useState(0);
  const tableParam = searchParams.get('table');

  React.useEffect(() => {
    if (initial && attempt === 0) return;
    // A table's QR link with `?menu=v2` (the preview of the new menu) is redirected to /menu, which drops the address's query: remember the choice first.
    rememberMenuVersion();
    let cancelled = false;
    setState({ kind: 'loading' });

    getServices(slug)
      .menu.resolveEntry(slug, tableParam, cleanQrToken(searchParams.get('t')))
      .then((result) => {
        if (cancelled) return;
        if (result.status === 'not-found' || result.status === 'invalid-table') return setState({ kind: 'missing' });
        if (result.status === 'inactive') return setState({ kind: 'inactive', restaurant: result.restaurant });

        const { restaurant, table } = result;
        // No table in the link means takeaway (or, on the Free plan, just the menu). A table that does not exist never gets this
        // far (it is rejected above).
        saveEntry({ restaurant, table });
        recordScan({ slug, restaurantId: restaurant.id, table, token: cleanQrToken(searchParams.get('t')) });
        // A restaurant without ordering has nothing to ask a guest for: straight to its menu, never the details page.
        const ordering = restaurant.features?.ordering !== false;
        router.replace(ordering && guestDetailsRequired(slug) && !readGuest() ? `/r/${slug}/customer` : `/r/${slug}/menu`);
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'error' });
      });

    return () => {
      cancelled = true;
    };
    // `initial` is only the starting screen: it is not a reason to look the link up again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, tableParam, searchParams, attempt, router]);

  if (state.kind === 'missing') return <NotFoundPage />;
  if (state.kind === 'inactive') return <Message restaurant={state.restaurant} title={t('entry.inactiveTitle')} body={t('entry.inactiveBody')} />;
  if (state.kind === 'error') return <Message restaurant={null} title={t('entry.errorTitle')} body={t('entry.errorBody')} onRetry={() => setAttempt((n) => n + 1)} />;
  return <PortalSplash />;
}
