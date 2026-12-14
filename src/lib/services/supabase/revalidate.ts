// Tells the server that a restaurant's guest menu has changed, so the copy it keeps (src/lib/guest/server-data.ts) is dropped and the next guest gets the new menu at once.
// Called by the back office's services (admin.ts) after every saved change a guest can see. Fire and forget, like `kickTranslation`: it is never awaited, never throws and
// never fails a save. If it does not arrive (offline, the tab was closed) the copy expires by itself within a minute.
//
// A bulk import saves many dishes in a row: calls for one restaurant within half a second become ONE request, sent after the last of them.

const DEBOUNCE_MS = 500;
const pending = new Map<string, ReturnType<typeof setTimeout>>();

function send(restaurantId: string): void {
  try {
    void fetch('/api/admin/revalidate-menu', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ restaurantId }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* no network layer at all (a test runner, an old browser): nothing to tell */
  }
}

/** Sends everything that is still waiting, now (the page is being hidden or closed: a timer would not get to run). */
function flush(): void {
  for (const [restaurantId, timer] of pending) {
    clearTimeout(timer);
    send(restaurantId);
  }
  pending.clear();
}

let listening = false;
function listenForLeaving(): void {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
}

export function kickRevalidate(restaurantId: string): void {
  try {
    if (typeof window === 'undefined' || !restaurantId) return;
    listenForLeaving();
    const waiting = pending.get(restaurantId);
    if (waiting !== undefined) clearTimeout(waiting);
    pending.set(
      restaurantId,
      setTimeout(() => {
        pending.delete(restaurantId);
        send(restaurantId);
      }, DEBOUNCE_MS),
    );
  } catch {
    /* never fails a save */
  }
}
