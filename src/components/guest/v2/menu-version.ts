'use client';

import * as React from 'react';

// Which guest menu to draw: the current one (v1) or the new one (v2, docs/menu/guest-v2-spec.md). The address decides first (`?menu=v2` or `?menu=v1`); what it said
// is remembered in localStorage so the choice survives the redirect through the QR entry page and every page after it. V2 is now the product default; an explicit
// `?menu=v1` remains available as a rollback while the versioned key prevents an older remembered V1 choice from blocking the rollout.

export type MenuVersion = 'v1' | 'v2';
export const MENU_VERSION_KEY = 'rm:menu-version-v2';
export const DEFAULT_MENU_VERSION: MenuVersion = 'v2';

/** `v1` or `v2` (nothing else counts), else null. */
export const parseMenuVersion = (value: unknown): MenuVersion | null => (value === 'v1' || value === 'v2' ? value : null);

/** The address's choice, else the new rollout key's remembered choice, else the default. */
export const resolveMenuVersion = (fromAddress: unknown, remembered: unknown): MenuVersion => parseMenuVersion(fromAddress) ?? parseMenuVersion(remembered) ?? DEFAULT_MENU_VERSION;

// Where the choice lives when localStorage is blocked: for as long as the page does.
let inMemory: MenuVersion | null = null;

function readRemembered(): string | null {
  try {
    return window.localStorage.getItem(MENU_VERSION_KEY);
  } catch {
    return null;
  }
}

function fromAddress(): MenuVersion | null {
  return parseMenuVersion(new URLSearchParams(window.location.search).get('menu'));
}

/** What the address and the memory say right now. Reads only; `useMenuVersion` writes. */
function readVersion(): MenuVersion {
  return resolveMenuVersion(fromAddress(), readRemembered() ?? inMemory);
}

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  return () => window.removeEventListener('storage', notify);
};

/**
 * Remembers a choice made by the address (`?menu=v2` or `?menu=v1`), in localStorage inside try/catch and in memory when storage is blocked. Reads the address, so it
 * belongs in an effect. The QR entry page drops the query when it sends a guest on to the menu: a page that sees the address first (the entry page) can call this so the
 * choice survives that redirect.
 */
export function rememberMenuVersion(): void {
  const chosen = fromAddress();
  if (!chosen) return;
  inMemory = chosen;
  try {
    if (window.localStorage.getItem(MENU_VERSION_KEY) !== chosen) window.localStorage.setItem(MENU_VERSION_KEY, chosen);
  } catch {
    /* blocked storage: the choice lasts for this page view */
  }
}

/**
 * The menu to draw. The server and the first client render say the product default; the browser's answer follows at once (a screen that has not drawn the menu yet,
 * such as the splash, never shows a frame of the wrong one). A choice made by the address is remembered (`rememberMenuVersion`).
 */
export function useMenuVersion(): MenuVersion {
  const version = React.useSyncExternalStore(subscribe, readVersion, () => DEFAULT_MENU_VERSION);
  React.useEffect(rememberMenuVersion, []);
  return version;
}
