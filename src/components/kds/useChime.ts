'use client';

import * as React from 'react';
import type { KitchenSnapshot } from '@/lib/services/types';

const STORAGE_KEY = 'rm:v1:kds-chime';
const SOUND = '/sounds/new-order.mp3';

/** Whether the kitchen wants the bell. On until a cook turns it off, and the choice stays on this device. */
export function useChimePreference(): [boolean, (on: boolean) => void] {
  const [on, setOn] = React.useState(true);

  React.useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '0') setOn(false);
    } catch {
      /* blocked storage: the default stands */
    }
  }, []);

  const set = React.useCallback((next: boolean) => {
    setOn(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* the choice just won't persist */
    }
  }, []);

  return [on, set];
}

/**
 * Rings for a pending order or a waiter call that shows up after the first snapshot, never for what was already on the
 * board when the screen opened. A browser that refuses to play before the first tap is ignored: the board still updates.
 */
export function useArrivalChime(snapshot: KitchenSnapshot | null, enabled: boolean) {
  const knownOrders = React.useRef<Set<string> | null>(null);
  const knownCalls = React.useRef<Set<string> | null>(null);
  const audio = React.useRef<HTMLAudioElement | null>(null);

  React.useEffect(() => {
    if (!snapshot) {
      knownOrders.current = null;
      knownCalls.current = null;
      return;
    }
    const orders = knownOrders.current;
    const calls = knownCalls.current;
    if (orders && calls && enabled) {
      const newOrder = snapshot.active.some((o) => o.status === 'pending' && !orders.has(o.id));
      const newCall = snapshot.waiterCalls.some((c) => !calls.has(c.id));
      if (newOrder || newCall) {
        try {
          audio.current ??= new Audio(SOUND);
          audio.current.currentTime = 0;
          void audio.current.play()?.catch(() => undefined);
        } catch {
          /* no audio on this device */
        }
      }
    }
    knownOrders.current = new Set(Array.from(orders ?? []).concat(snapshot.active.map((o) => o.id)));
    knownCalls.current = new Set(Array.from(calls ?? []).concat(snapshot.waiterCalls.map((c) => c.id)));
  }, [snapshot, enabled]);
}
