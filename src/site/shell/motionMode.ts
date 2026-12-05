// The site's motion tier, "Halka mode" (design-system-site.md D4.45, D4.46): ONE static tier for three entrances (the visitor's switch, the phone's
// prefers-reduced-motion setting, no JavaScript). It is `<html data-motion>`: `static` (the value src/lib/haptics.ts and src/site/motion/wobble.ts
// already read) or `full`. The page itself never has to ask a component: CSS keys on the attribute, and the attribute is the one source of truth,
// so the switch derives its state from <html> and can never claim what the system will not honour (interaction-lessons 12).
//
// The visitor's choice is kept in localStorage under MOTION_KEY ('static' or 'full'); without one, the phone's setting decides. MOTION_BOOT_SCRIPT
// runs in <head> BEFORE first paint, so the full tier never flashes. Without JavaScript the attribute is absent, and every rule that moves or hides
// something is written under `html[data-motion]`, so the no-JS page is the static tier by construction (D4.37).

/** Where the visitor's choice is kept. One switch for motion and haptics: the static tier blocks vibration in src/lib/haptics.ts. */
export const MOTION_KEY = 'rm:v1:motion';

export type MotionTier = 'full' | 'static';

const isTier = (value: string | null | undefined): value is MotionTier => value === 'static' || value === 'full';

/** The inline script of the layout's <head>: stored choice, else the phone's setting. Plain ES5, no dependencies, never throws. */
export const MOTION_BOOT_SCRIPT = `(function(){var d=document.documentElement,s=null,r=false;try{s=localStorage.getItem('${MOTION_KEY}')}catch(e){}try{r=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}d.setAttribute('data-motion',s==='static'||s==='full'?s:r?'static':'full')})();`;

/** The page is in its static tier right now (read from <html>, the one source of truth). */
export function isStaticTier(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.motion === 'static';
}

function storedTier(): MotionTier | null {
  try {
    const value = window.localStorage.getItem(MOTION_KEY);
    return isTier(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * The switch's handler. It writes <html data-motion> SYNCHRONOUSLY, before React runs any effect: the switch has no feedback of its own, and the
 * tier a tap changes is already in place for everything that reads it afterwards (interaction-lessons 11).
 */
export function setMotionTier(tier: MotionTier): void {
  document.documentElement.dataset.motion = tier;
  try {
    window.localStorage.setItem(MOTION_KEY, tier);
  } catch {
    /* the choice just will not persist */
  }
}

/** For useSyncExternalStore: tells a component when <html data-motion> changes, whoever wrote it (the switch, a test, another tab's choice below). */
export function subscribeMotion(notify: () => void): () => void {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => observer.disconnect();
}

/**
 * Keeps the tier in step with what changes under an open page: the visitor's choice in another tab, and the phone's setting while the visitor
 * has made no choice. Returns the cleanup.
 */
export function watchMotionPreference(): () => void {
  const html = document.documentElement;
  const onStorage = (event: StorageEvent) => {
    if (event.key === MOTION_KEY && isTier(event.newValue)) html.dataset.motion = event.newValue;
  };
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onQuery = () => {
    if (storedTier() === null) html.dataset.motion = query.matches ? 'static' : 'full';
  };
  window.addEventListener('storage', onStorage);
  query.addEventListener('change', onQuery);
  return () => {
    window.removeEventListener('storage', onStorage);
    query.removeEventListener('change', onQuery);
  };
}
