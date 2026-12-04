'use client';

import * as React from 'react';
import type { TranslationStatus } from '@/lib/services';
import { useStaff } from '@/components/staff/StaffProvider';

const OFF: TranslationStatus = { enabled: false, pending: 0, failed: 0 };

/** While translations are waiting, the list is read again this often, for this long at the most. */
const POLL_EVERY_MS = 5_000;
const POLL_FOR_MS = 120_000;

/**
 * Whether automatic translation is on for the restaurant being managed, and how many translations are waiting or could not be made.
 * Read once when the screen opens; `refresh` reads it again. Until it has answered, and wherever it cannot be read, translation counts
 * as off, so a screen behaves exactly as it did before the feature (English required, the other languages optional). Once it has been
 * seen on it stays on for the life of the screen: a later read that fails (the service answers "off" for that too) must not switch
 * the editors back to English-required while one is open.
 */
export function useTranslationStatus() {
  const { restaurant, services } = useStaff();
  const admin = services?.admin ?? null;
  const [status, setStatus] = React.useState<TranslationStatus | null>(null);
  // Only the newest answer counts, and nothing is set once the screen has gone.
  const latest = React.useRef(0);

  React.useEffect(
    () => () => {
      latest.current = -1;
    },
    [],
  );

  const run = React.useCallback(
    async (call: 'status' | 'fillMissing'): Promise<TranslationStatus> => {
      if (!admin || !restaurant) return OFF;
      const ticket = ++latest.current;
      let next = OFF;
      try {
        next = await admin.translation[call](restaurant);
      } catch {
        // Treated like "off", below.
      }
      if (latest.current === ticket) setStatus((before) => (before?.enabled && !next.enabled ? before : next));
      return next;
    },
    [admin, restaurant],
  );

  const refresh = React.useCallback(() => run('status'), [run]);
  /** Queues every missing and every failed translation. Resolves with the new status, or null when it could not be queued. */
  const fillMissing = React.useCallback(async (): Promise<TranslationStatus | null> => {
    const next = await run('fillMissing');
    return next.enabled ? next : null;
  }, [run]);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, enabled: status?.enabled === true, refresh, fillMissing };
}

/**
 * Keeps a list fresh while translations are being made: with `active` on, `refresh` runs every few seconds for two minutes, then
 * stops (or sooner, when `active` goes off or the screen closes). The returned function starts the two minutes over, for when the
 * owner has just queued more.
 */
export function useTranslationPolling(active: boolean, refresh: () => Promise<unknown> | void): () => void {
  const [round, setRound] = React.useState(0);

  React.useEffect(() => {
    if (!active) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - startedAt >= POLL_FOR_MS) clearInterval(timer);
      else void refresh();
    }, POLL_EVERY_MS);
    return () => clearInterval(timer);
  }, [active, refresh, round]);

  return React.useCallback(() => setRound((n) => n + 1), []);
}
