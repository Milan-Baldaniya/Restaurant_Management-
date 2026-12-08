// What the History view computes and exports: today's figures, the top dishes, and the CSV. Pure functions over the
// closed orders the service hands over.
import type { LocalizedText } from '@/i18n';
import { dishUnitsOfLine } from '@/lib/menu/links';
import type { Order } from '@/lib/services/types';

export interface TopDish {
  /** What the dish is counted under (unique in the list): `dish:<dish id>`, or `name:<English name, lower case>` for a legacy line that carries no dish id. */
  key: string;
  /** The dish; null for a legacy line that was counted by its name. */
  dishId: string | null;
  /** The newest name the dish had on a served order (a renamed dish shows its new name; a typed name can no longer split it). */
  name: LocalizedText;
  /** Units of the dish: sold alone plus the units inside combos (line quantity x the part's count). A combo also counts as itself. */
  quantity: number;
  /** Of `quantity`, the units that were inside combos. */
  inCombos: number;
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

  // A dish is its id (`menuItemId`), never the name somebody typed: "Burger" and "Barger" are two dishes only when two dishes exist. A line's own id is
  // not the dish (on a live restaurant every order line has its own row id), and the chosen options are not part of the key: a Half and a Full of the
  // same dish count as one. A line with no dish id (stored before ids were kept, or its dish was deleted) is counted by its English name. The units of
  // a combo's parts count with the dish they stand for (`dishUnitsOfLine`), so a burger sold alone and inside combos is one entry.
  const dishes = new Map<string, TopDish>();
  const namedAt = new Map<string, number>();
  for (const o of served) {
    const at = new Date(o.closedAt ?? o.createdAt).getTime();
    for (const line of o.lines) {
      dishUnitsOfLine(line).forEach((entry, index) => {
        const key = entry.dishId ? `dish:${entry.dishId}` : `name:${(entry.name.en ?? Object.values(entry.name)[0] ?? line.itemId).trim().toLowerCase()}`;
        const inside = index > 0 ? entry.units : 0;
        const known = dishes.get(key);
        if (!known) {
          dishes.set(key, { key, dishId: entry.dishId || null, name: entry.name, quantity: entry.units, inCombos: inside });
          namedAt.set(key, at);
          return;
        }
        known.quantity += entry.units;
        known.inCombos += inside;
        // The newest served order names the dish (a later line of the same order wins a tie).
        if (at >= (namedAt.get(key) ?? 0)) {
          known.name = entry.name;
          namedAt.set(key, at);
        }
      });
    }
  }

  const byPopularity = (a: TopDish, b: TopDish) => b.quantity - a.quantity || (a.name.en ?? '').localeCompare(b.name.en ?? '') || a.key.localeCompare(b.key);
  return {
    count: served.length,
    revenue: Math.round(served.reduce((sum, o) => sum + o.totals.total, 0) * 100) / 100,
    averagePrepMinutes: preps.length ? Math.round(preps.reduce((a, b) => a + b, 0) / preps.length) : null,
    peakHour: peak ? peak[0] : null,
    top: Array.from(dishes.values()).sort(byPopularity).slice(0, topCount),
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
