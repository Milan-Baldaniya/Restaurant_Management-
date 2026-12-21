'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';

export interface RankRow {
  key: string;
  name: string;
  value: number;
  /** A second line under the name ("3 visitors · 2 tables"). */
  note?: string;
  /** Makes the row a button (choosing a restaurant to look at alone). */
  onPick?: () => void;
}

/**
 * A ranked list of horizontal bars: the name and the number carry the meaning, the bar only repeats it (so it is hidden from assistive technology). A row with `onPick`
 * is a 44px button. The share is of the whole list, so the rows add up to 100%.
 */
export function RankList({ rows, unit, unitOne, emptyText, testId }: { rows: readonly RankRow[]; unit: string; unitOne?: string; emptyText: string; testId?: string }) {
  const { number } = useLocale();
  const total = rows.reduce((n, r) => n + r.value, 0);
  const peak = rows.reduce((m, r) => Math.max(m, r.value), 0);
  if (total === 0) {
    return (
      <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid={testId ? `${testId}-empty` : undefined}>
        {emptyText}
      </p>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid={testId}>
      {rows.map((row) => {
        const share = Math.round((row.value / total) * 100);
        const inner = (
          <>
            <span className="flex min-w-0 items-baseline justify-between gap-3">
              <span className="min-w-0 break-words text-m3-body-large text-on-surface">{row.name}</span>
              <span className="shrink-0 text-m3-body-medium tabular-nums text-on-surface">
                {number(row.value)} <span className="text-on-surface-variant">{row.value === 1 ? (unitOne ?? unit) : unit}</span>
                <span className="text-on-surface-variant"> · {number(share)}%</span>
              </span>
            </span>
            <span aria-hidden="true" className="block h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${peak > 0 ? Math.max(row.value > 0 ? 2 : 0, (row.value / peak) * 100) : 0}%` }} />
            </span>
            {row.note ? <span className="text-m3-body-small text-on-surface-variant">{row.note}</span> : null}
          </>
        );
        return (
          <li key={row.key} data-testid={testId ? `${testId}-${row.key}` : undefined}>
            {row.onPick ? (
              <button
                type="button"
                onClick={row.onPick}
                className="md-state-layer flex min-h-11 w-full cursor-pointer flex-col gap-1 rounded-m3-md border-0 bg-transparent px-2 py-2 text-start"
              >
                {inner}
              </button>
            ) : (
              <div className="flex min-h-11 flex-col gap-1 px-2 py-2">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
