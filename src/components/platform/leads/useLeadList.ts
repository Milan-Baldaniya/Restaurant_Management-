'use client';

import * as React from 'react';
import { platform } from '@/lib/platform/service';
import type { LeadFilterStatus, LeadPage } from '@/lib/platform/types';

export const PAGE_SIZE = 50;
/** The most the database returns in one answer; a refresh after a change asks for as many rows as are on screen, up to this. */
const MAX_REFRESH = 200;

/**
 * The list the page shows: the first page for the current search and status, more of it on request, and a refresh that keeps as many rows on
 * screen as there already were (so moving one lead along does not send the person back to the top of a long list). An answer that arrives
 * after a newer question was asked is ignored. Every request reads the search and status as they are NOW (not as they were when the caller's
 * render happened): a status change that finishes after the person has switched the filter refreshes the filter they are looking at.
 */
export function useLeadList(q: string, status: LeadFilterStatus) {
  const [data, setData] = React.useState<LeadPage | null>(null);
  const [error, setError] = React.useState<unknown>(null);
  const [loading, setLoading] = React.useState(true);
  const [moreBusy, setMoreBusy] = React.useState(false);
  const [moreError, setMoreError] = React.useState<unknown>(null);
  const latest = React.useRef(0);
  const shown = React.useRef(0);
  const query = React.useRef({ q, status });
  shown.current = data?.rows.length ?? 0;
  query.current = { q, status };

  const load = React.useCallback(async (keep: number) => {
    const ticket = ++latest.current;
    const { q: search, status: wanted } = query.current;
    setLoading(true);
    try {
      const page = await platform.leads({ q: search, status: wanted, limit: Math.min(MAX_REFRESH, Math.max(PAGE_SIZE, keep)), offset: 0 });
      if (ticket !== latest.current) return;
      setData(page);
      setError(null);
      setMoreError(null);
    } catch (failure) {
      if (ticket === latest.current) setError(failure);
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, []);

  // A new search or status asks for the first page again.
  React.useEffect(() => {
    void load(0);
  }, [load, q, status]);

  const reload = React.useCallback(() => load(shown.current), [load]);

  const more = React.useCallback(async () => {
    const ticket = latest.current;
    const { q: search, status: wanted } = query.current;
    setMoreBusy(true);
    setMoreError(null);
    try {
      const page = await platform.leads({ q: search, status: wanted, limit: PAGE_SIZE, offset: shown.current });
      if (ticket !== latest.current) return;
      setData((prev) => {
        if (!prev) return page;
        const have = new Set(prev.rows.map((row) => row.id));
        return { ...page, rows: [...prev.rows, ...page.rows.filter((row) => !have.has(row.id))] };
      });
    } catch (failure) {
      if (ticket === latest.current) setMoreError(failure);
    } finally {
      setMoreBusy(false);
    }
  }, []);

  return { data, error, loading, moreBusy, moreError, reload, more };
}
