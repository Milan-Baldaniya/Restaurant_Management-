import { Suspense } from 'react';
import type { Metadata } from 'next';
import { EntryPage } from '@/components/guest/EntryPage';
import { PortalSplash } from '@/components/guest/PortalSplash';
import { guestMetadata, renderGuestMenu } from '@/lib/guest/render';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

// The tab says the restaurant's name when the server draws the menu (flag on); with the flag off this is nothing, and the layout's title stays.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return guestMetadata({ slug: (await params).slug, route: 'entry', searchParams: await searchParams });
}

// The page behind a table's QR code: /r/<slug>?menu=v2&table=5 (or ?table=parcel). With the server-drawn menu on (src/lib/flags.ts, GUEST_SSR) it draws the menu itself, in place,
// and the guest never sees a redirect; otherwise (flag off, a demo restaurant, ?menu=v1, ?ssr=0, or a failure) it resolves the restaurant and table in the browser, then moves on.
export default async function Page({ params, searchParams }: Props) {
  const drawn = await renderGuestMenu({ slug: (await params).slug, route: 'entry', searchParams: await searchParams });
  if (drawn) return drawn;
  return (
    <Suspense fallback={<PortalSplash />}>
      <EntryPage />
    </Suspense>
  );
}
