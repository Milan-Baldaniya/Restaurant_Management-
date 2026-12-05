import * as React from 'react';
import { parseWhatsapp } from '@/lib/site';

// Previewing the WhatsApp button before the real number is connected (CONTACT.whatsapp comes from a build-time environment variable, so without it
// the buttons are simply not drawn). Open any page of the site with `?wa=91XXXXXXXXXX` (any usual way of writing an Indian mobile works: +91, spaces,
// dashes) and every WhatsApp button, the top bar's, the page's pairs and the call-back dialog's fallback link, uses that number in this browser tab.
// Nothing is stored and nothing is sent: it is the address bar's own query string, checked by the same `parseWhatsapp` as the real number, so a typo
// turns into "no preview", never into a link that opens the wrong chat.
//
// useSyncExternalStore with a server snapshot of '' means the server HTML (and the first client render) carry no preview, and the preview appears
// right after hydration without a mismatch.

function subscribe(notify: () => void): () => void {
  window.addEventListener('popstate', notify);
  return () => window.removeEventListener('popstate', notify);
}

const getSearch = (): string => window.location.search;
const getServerSearch = (): string => '';

/** The preview number in a query string (`?wa=...`) as 91XXXXXXXXXX, or null. */
export function previewWhatsappFrom(search: string): string | null {
  const raw = new URLSearchParams(search).get('wa');
  return raw ? parseWhatsapp(raw) : null;
}

/** The number in this tab's `?wa=` query, validated; null when there is none (and always null on the server). */
export function usePreviewWhatsapp(): string | null {
  const search = React.useSyncExternalStore(subscribe, getSearch, getServerSearch);
  return React.useMemo(() => previewWhatsappFrom(search), [search]);
}

/**
 * The number a WhatsApp button should use: an explicit `number` prop wins (`null` = draw no button, as before); without one, the `?wa=` preview;
 * without that, `undefined`, which `whatsappHref` turns into the company's own number (CONTACT in @/lib/site).
 */
export function useWhatsappNumber(explicit?: string | null): string | null | undefined {
  const preview = usePreviewWhatsapp();
  return explicit === undefined ? (preview ?? undefined) : explicit;
}
