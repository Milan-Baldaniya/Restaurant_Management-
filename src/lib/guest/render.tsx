// The server-drawn guest menu (docs/perf G5), shared by the QR entry page (/r/<slug>?menu=v2&table=2&t=...) and /r/<slug>/menu.
//
// `renderGuestMenu` returns the finished page, or null when the visit keeps the OLD path (the entry page that looks the link up in the browser, then the menu that loads
// itself): the flag is off for this restaurant, it is a demo restaurant (served from in-memory data), the link says `?menu=v1` or `?ssr=0`, or anything the server asked of the
// database failed. The page then renders exactly what it rendered before this existed, so nothing here can make a menu unreachable.
//
// What the server draws is the SAME screen the browser draws (MenuPage, or the entry page's own message for a link that is wrong), with the data it would have fetched:
//   - the restaurant, and the table of this scan (checked against the table's secret on EVERY scan, never cached);
//   - the menu and the offers (cached 60 s per restaurant, purged when the owner saves);
//   - the restaurant's colour for the first paint, and the guest's language (the `rm-locale` cookie, then Accept-Language, then English) through the nested LocaleProvider.
import 'server-only';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { EntryPage } from '@/components/guest/EntryPage';
import { GuestBootstrap } from '@/components/guest/GuestBootstrap';
import { GuestLocaleFrame } from '@/components/guest/GuestLocaleFrame';
import { MenuPage } from '@/components/guest/MenuPage';
import { LocaleProvider } from '@/i18n';
import { getSurfaceMessages, resolveLocaleFromRequest } from '@/i18n/server';
import { guestSsrEnabled } from '@/lib/flags';
import { cleanQrToken } from '@/lib/qr-token';
import { isDemoSlug } from '@/lib/demo/slugs';
import type { EntryResult, MenuCategory, Offer, RestaurantInfo, TableRef } from '@/lib/services/types';
import { getEntry, getGuestMenuData, guestTiming, serverTimingValue } from './server-data';
import { firstParam, ssrOptOut, type SearchParams } from './ssr-optout';
import { guestFirstPaintCss } from './theme-css';

export type GuestRoute = 'entry' | 'menu';

/** Whether the server may draw this visit at all (before it asks the database anything). */
function applies(slug: string, searchParams: SearchParams): boolean {
  return guestSsrEnabled(slug) && !isDemoSlug(slug) && ssrOptOut(searchParams) === null;
}

/**
 * What the visit asked the database about the table. On the entry route, the link's `?table=` and `?t=` (the secret in a printed code). On /menu there is no link to read:
 * the table is in the browser (session storage), so the server asks only about the restaurant, as the browser's own recheck does.
 */
function entryArgs(route: GuestRoute, searchParams: SearchParams): [tableParam: string | null, token: string | null] {
  return route === 'entry' ? [firstParam(searchParams.table) ?? null, cleanQrToken(firstParam(searchParams.t))] : [null, null];
}

/** The tab's title: the restaurant's name (the layout's "Restonu" otherwise). Reads the same cached lookup the page uses, so the database is asked once. */
export async function guestMetadata({ slug, route, searchParams }: { slug: string; route: GuestRoute; searchParams: SearchParams }): Promise<Metadata> {
  if (!applies(slug, searchParams)) return {};
  try {
    const entry = await getEntry(slug, ...entryArgs(route, searchParams));
    return entry.status === 'not-found' ? {} : { title: entry.restaurant.name };
  } catch {
    return {};
  }
}

type Drawn =
  | { kind: 'menu'; restaurant: RestaurantInfo; table: TableRef | null | undefined; categories: MenuCategory[]; offers: Offer[] }
  | { kind: 'problem'; entry: Exclude<EntryResult, { status: 'ok' }> };

async function load(slug: string, route: GuestRoute, searchParams: SearchParams): Promise<Drawn | null> {
  try {
    const entry = await getEntry(slug, ...entryArgs(route, searchParams));
    if (entry.status !== 'ok') {
      // On /menu the browser's way of handling a restaurant that is gone or off is to send the guest back to the entry page, which says so: keep that.
      return route === 'entry' ? { kind: 'problem', entry } : null;
    }
    const { categories, offers } = await getGuestMenuData(entry.restaurant.id);
    // The table is known only at the QR link; at /menu it is in the browser.
    return { kind: 'menu', restaurant: entry.restaurant, table: route === 'entry' ? entry.table : undefined, categories, offers };
  } catch (error) {
    console.error('guest menu: the server could not draw it, the browser will', error instanceof Error ? error.message : error);
    return null;
  }
}

export async function renderGuestMenu({ slug, route, searchParams }: { slug: string; route: GuestRoute; searchParams: SearchParams }): Promise<ReactNode | null> {
  if (!applies(slug, searchParams)) return null;
  const drawn = await load(slug, route, searchParams);
  if (!drawn) return null;

  const restaurant = drawn.kind === 'menu' ? drawn.restaurant : 'restaurant' in drawn.entry ? drawn.entry.restaurant : null;
  const allowed = restaurant?.enabledLocales;
  const requestHeaders = await headers();
  const locale = resolveLocaleFromRequest({
    cookie: requestHeaders.get('cookie'),
    acceptLanguage: requestHeaders.get('accept-language'),
    lang: firstParam(searchParams.lang),
    allowed,
  });
  // English is registered statically on the guest screens; another language is handed over as props so its first paint already has its words.
  const messages = locale === 'en' ? undefined : { locale, dictionary: await getSurfaceMessages('guest', locale) };
  const initial = { locale, ...(allowed ? { allowedLocales: allowed } : {}), ...(restaurant ? { currency: restaurant.currency } : {}) };

  if (drawn.kind === 'problem') {
    return (
      <GuestLocaleFrame>
        <LocaleProvider initial={initial} messages={messages}>
          <EntryPage initial={drawn.entry} />
        </LocaleProvider>
      </GuestLocaleFrame>
    );
  }

  const css = guestFirstPaintCss(drawn.restaurant.brandSeed);
  return (
    <GuestLocaleFrame>
      <LocaleProvider initial={initial} messages={messages}>
        {css ? <style id="guest-first-paint" dangerouslySetInnerHTML={{ __html: css }} /> : null}
        {/* `Server-Timing` cannot be set from a page, so what the server spent is written into the document for the measuring scripts (scripts/perf) to read. (Not a <meta>: React
            moves those into the head, away from where the server wrote them.) */}
        <span hidden data-rm-server-timing={serverTimingValue(guestTiming())} />
        <GuestBootstrap slug={slug} source={route} restaurant={drawn.restaurant} table={drawn.table} categories={drawn.categories} offers={drawn.offers}>
          <MenuPage />
        </GuestBootstrap>
      </LocaleProvider>
    </GuestLocaleFrame>
  );
}
