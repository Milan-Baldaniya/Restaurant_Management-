// What the History view computes and exports: today's figures, the top dishes, and the CSV. Pure functions over the
// closed orders the service hands over.
import type { LocalizedText } from '@/i18n';
import type { Order } from '@/lib/services/types';

export interface TopDish {
  itemId: string;
  name: LocalizedText;
  quantity: number;
}

export interface TodayFigures {
  count: number;
  revenue: number;
  /** Whole minutes from accepted to closed, over the served orders that have both times. `null` when none do. */
  averagePrepMinutes: number | null;
  /** Local hour (0-23) in which most of today's served orders were placed; `null` when there are none. */
  peakHour: number | null;
  top: TopDish[];
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Served today means closed today as a served order; cancelled orders are not revenue. */
export function servedToday(history: Order[], now: number): Order[] {
  const today = new Date(now);
  return history.filter((o) => o.status === 'completed' && sameDay(new Date(o.closedAt ?? o.createdAt), today));
}

export function todayFigures(history: Order[], now: number, topCount = 5): TodayFigures {
  const served = servedToday(history, now);

  const preps = served
    .filter((o) => o.acceptedAt && o.closedAt)
    .map((o) => (new Date(o.closedAt as string).getTime() - new Date(o.acceptedAt as string).getTime()) / 60_000)
    .filter((m) => m >= 0);

  const perHour = new Map<number, number>();
  for (const o of served) {
    const hour = new Date(o.createdAt).getHours();
    perHour.set(hour, (perHour.get(hour) ?? 0) + 1);
  }
  const peak = Array.from(perHour.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];

  // A dish is its name: on a live restaurant every order line has its own id, so grouping by id would list each line separately. The chosen
  // options are not part of the key either: a Half and a Full of the same dish, or one with and one without extra cheese, count as one dish.
  const dishes = new Map<string, TopDish>();
  const keyOf = (line: Order['lines'][number]) => (line.name.en ?? Object.values(line.name)[0] ?? line.itemId).trim().toLowerCase();
  for (const o of served) {
    for (const line of o.lines) {
      const key = keyOf(line);
      const known = dishes.get(key);
      if (known) known.quantity += line.quantity;
      else dishes.set(key, { itemId: line.itemId, name: line.name, quantity: line.quantity });
    }
  }

  return {
    count: served.length,
    revenue: Math.round(served.reduce((sum, o) => sum + o.totals.total, 0) * 100) / 100,
    averagePrepMinutes: preps.length ? Math.round(preps.reduce((a, b) => a + b, 0) / preps.length) : null,
    peakHour: peak ? peak[0] : null,
    top: Array.from(dishes.values()).sort((a, b) => b.quantity - a.quantity || (a.name.en ?? '').localeCompare(b.name.en ?? '')).slice(0, topCount),
  };
}

/** A cell is quoted when it holds a comma, a quote or a line break; a cell a spreadsheet would run as a formula is defused. */
export function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** UTF-8 with a byte order mark, so Excel shows Hindi and Gujarati dish names correctly. */
export function buildCsv(header: string[], rows: (string | number)[][]): string {
  return `﻿${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2026-12-01 19:42" in the kitchen's own clock, which a spreadsheet reads as a date. */
export function csvTimestamp(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Hands the text to the browser as a file download. */
export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The click has started the download; the URL can go once the browser has taken it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
