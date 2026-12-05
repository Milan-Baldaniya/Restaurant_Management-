'use client';

import * as React from 'react';
import { CallbackDialog } from './CallbackDialog';
import { fetchLeadToken, type LeadToken } from './leadsClient';
import { useWhatsappNumber } from './preview';

// One call-back dialog per page. The provider owns it (open or closed, where focus goes back to) and the form token: it asks for the token once
// when the browser is idle, so that by the time anyone has filled four fields the token is older than the server's minimum, and again before a
// send when the one it holds is missing or old (the server accepts a token for two hours; this asks again after 100 minutes).
// A page puts <CtaProvider> above every <CtaButtons> / <CallbackButton> and nothing else.

const TOKEN_REFRESH_AFTER_MS = 100 * 60 * 1000;
const IDLE_FALLBACK_MS = 1200;

export interface CtaApi {
  /**
   * Opens the call-back dialog. `opener` is the control focus returns to when the dialog closes (a button passes itself: Safari does not
   * focus a button on click); without one it is whatever has focus now.
   */
  openCallback: (opener?: HTMLElement | null) => void;
}

const CtaContext = React.createContext<CtaApi | null>(null);

export function useCta(): CtaApi {
  const api = React.useContext(CtaContext);
  if (!api) throw new Error('useCta() must be used below a <CtaProvider>.');
  return api;
}

export interface CtaProviderProps {
  children: React.ReactNode;
  /**
   * The WhatsApp number the dialog's "write on WhatsApp instead" fallback uses. Left out, it is the company's (CONTACT in @/lib/site); the
   * hidden lab hands a preview number (or `null` for none) so the fallback can be seen before the real number exists.
   */
  whatsappNumber?: string | null;
}

export function CtaProvider({ children, whatsappNumber }: CtaProviderProps) {
  // An explicit number wins; without one, the `?wa=` preview of the address bar (src/site/cta/preview.ts); without that, the company's.
  const fallbackNumber = useWhatsappNumber(whatsappNumber);
  const [open, setOpen] = React.useState(false);
  // A new session is a fresh form: the dialog is rebuilt the next time it opens after a lead was sent, so nothing of the last one shows.
  const [session, setSession] = React.useState(0);
  const sent = React.useRef(false);
  const opener = React.useRef<HTMLElement | null>(null);
  const token = React.useRef<LeadToken | null>(null);
  const pending = React.useRef<Promise<LeadToken | null> | null>(null);

  const getToken = React.useCallback((fresh = false): Promise<LeadToken | null> => {
    const held = token.current;
    if (!fresh && held && Date.now() - held.issuedAt < TOKEN_REFRESH_AFTER_MS) return Promise.resolve(held);
    if (!pending.current) {
      pending.current = fetchLeadToken()
        .then((next) => {
          token.current = next;
          return next;
        })
        .finally(() => {
          pending.current = null;
        });
    }
    return pending.current;
  }, []);

  // Ask for the token when the browser has nothing better to do (never in the way of the first paint).
  React.useEffect(() => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => void getToken(), { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => void getToken(), IDLE_FALLBACK_MS);
    return () => window.clearTimeout(id);
  }, [getToken]);

  const openCallback = React.useCallback(
    (from?: HTMLElement | null) => {
      const active = document.activeElement;
      opener.current = from ?? (active instanceof HTMLElement && active !== document.body ? active : null);
      if (sent.current) {
        sent.current = false;
        setSession((n) => n + 1);
      }
      setOpen(true);
      void getToken();
    },
    [getToken],
  );

  const handleClose = React.useCallback(() => {
    setOpen(false);
    const target = opener.current;
    opener.current = null;
    // The browser puts focus back by itself where it can; this makes it certain (Safari, a button that was never focused).
    if (target?.isConnected) target.focus({ preventScroll: true });
  }, []);

  const handleSent = React.useCallback(() => {
    sent.current = true;
  }, []);

  const api = React.useMemo<CtaApi>(() => ({ openCallback }), [openCallback]);

  return (
    <CtaContext.Provider value={api}>
      {children}
      <CallbackDialog key={session} open={open} onClose={handleClose} onSent={handleSent} getToken={getToken} whatsappNumber={fallbackNumber} />
    </CtaContext.Provider>
  );
}
