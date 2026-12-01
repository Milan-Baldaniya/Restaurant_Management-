'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { readEntry, readGuest, refreshEntryRestaurant, type GuestEntry } from '@/lib/guest-session';
import { getServices, guestDetailsRequired } from '@/lib/services';

/** A guest who comes back to a tab left open (the phone was in a pocket) gets fresh restaurant details once this much time has passed. */
const RECHECK_AFTER_MS = 60_000;

/**
 * The restaurant and table this visit belongs to, remembered by the QR entry page. Opened without one (a bookmark, a shared
 * link) the guest is sent back through the entry, which works it out and returns them to the menu. Where the backend still
 * identifies guests by mobile number, a guest without details is sent to leave them first. Returns null until it is known.
 *
 * What is remembered is only a copy of the restaurant, taken at the scan. So on every page load (and when a tab left open comes back
 * to the front) the restaurant is asked for again in the background: if the owner has since changed the colour, name, logo, languages
 * or plan, the stored copy and the returned entry are updated and the screen follows, with the table untouched. The copy is used at
 * once, so the page never waits on this; if the call fails (offline, a blip) the copy keeps working.
 */
export function useGuestEntry({ requireDetails = false }: { requireDetails?: boolean } = {}): GuestEntry | null {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [entry, setEntry] = React.useState<GuestEntry | null>(null);

  React.useEffect(() => {
    const known = readEntry(slug);
    if (!known) return router.replace(`/r/${slug}`);
    if (requireDetails && guestDetailsRequired(slug) && !readGuest()) return router.replace(`/r/${slug}/customer`);
    setEntry(known);

    let cancelled = false;
    let lastChecked = Date.now();

    const refresh = () => {
      lastChecked = Date.now();
      // No table asked for: this is only about the restaurant, which every kind of answer carries, and the table stays what it was.
      getServices(slug)
        .menu.resolveEntry(slug, null)
        .then((result) => {
          if (cancelled || result.status === 'not-found') return;
          const next = refreshEntryRestaurant(slug, result.restaurant);
          if (next) setEntry(next);
        })
        .catch(() => {
          /* offline or a failed call: the remembered copy keeps working */
        });
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastChecked > RECHECK_AFTER_MS) refresh();
    };

    refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [slug, router, requireDetails]);

  return entry;
}
