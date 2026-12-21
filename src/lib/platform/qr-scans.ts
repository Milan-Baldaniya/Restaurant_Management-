// The pure parts of the QR scans screen: which days a range means, how a figure changed, the scale of a chart and the CSV. No React, no network, so they can be tested.
// Days are "YYYY-MM-DD" in India (Asia/Kolkata), the one reporting zone the database also uses (platform_qr_scans), so a figure here is the figure the database counted.

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 5.5 * 3_600_000;
/** The database refuses a longer range. */
export const MAX_RANGE_DAYS = 366;

export type RangePreset = 'today' | '7d' | '30d' | 'month' | 'custom';
export const PRESETS: readonly RangePreset[] = ['today', '7d', '30d', 'month', 'custom'];

export interface DayRange {
  preset: RangePreset;
  from: string;
  to: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar day written "YYYY-MM-DD". */
export function isDay(value: string | null | undefined): value is string {
  if (!value || !DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Today in India. */
export const todayIst = (now = Date.now()): string => new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);

export function addDays(day: string, days: number): string {
  return new Date(new Date(`${day}T00:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

/** How many days the range covers, both ends included. */
export const daysIn = (from: string, to: string): number => Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / DAY_MS) + 1;

/** The first and last day a preset means as of `now`. "Custom" has no days of its own: it keeps what was typed (see `readRange`). */
export function presetRange(preset: Exclude<RangePreset, 'custom'>, now = Date.now()): { from: string; to: string } {
  const today = todayIst(now);
  if (preset === 'today') return { from: today, to: today };
  if (preset === '7d') return { from: addDays(today, -6), to: today };
  if (preset === '30d') return { from: addDays(today, -29), to: today };
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

/**
 * The range the address asks for (`?range=30d`, or `?range=custom&from=…&to=…`). Anything unreadable falls back to the last 7 days; a custom range is put in order,
 * stops at today (no scans in the future) and is cut to what the database accepts.
 */
export function readRange(params: { range?: string | null; from?: string | null; to?: string | null }, now = Date.now()): DayRange {
  const preset = params.range as RangePreset | null | undefined;
  if (preset === 'today' || preset === '7d' || preset === '30d' || preset === 'month') return { preset, ...presetRange(preset, now) };
  if (preset === 'custom' && isDay(params.from) && isDay(params.to)) {
    const today = todayIst(now);
    let [from, to] = params.from <= params.to ? [params.from, params.to] : [params.to, params.from];
    if (to > today) to = today;
    if (from > to) from = to;
    if (daysIn(from, to) > MAX_RANGE_DAYS) from = addDays(to, -(MAX_RANGE_DAYS - 1));
    return { preset: 'custom', from, to };
  }
  return { preset: '7d', ...presetRange('7d', now) };
}

/** True when the range runs up to today, so its newest day is still changing and worth refreshing. */
export const includesToday = (range: { to: string }, now = Date.now()): boolean => range.to >= todayIst(now);

export interface Change {
  /** Whole percent against the period before; null when that period had nothing to compare with. */
  percent: number | null;
  direction: 'up' | 'down' | 'same';
}

export function changeOf(now: number, before: number): Change {
  if (before <= 0) return { percent: null, direction: now > 0 ? 'up' : 'same' };
  const percent = Math.round(((now - before) / before) * 100);
  return { percent, direction: percent > 0 ? 'up' : percent < 0 ? 'down' : 'same' };
}

export interface Scale {
  max: number;
  step: number;
  /** The gridline values, from 0 to the top of the scale. */
  ticks: number[];
}

/**
 * The scale of a chart of whole counts: a round step (1, 2 or 5 times a power of ten, never below 1) that fits the peak in at most four steps, so the gridlines fall on round numbers
 * (a peak of 23 is a scale of 0, 10, 20, 30). Nothing to draw still gets a small scale (0 to 4), so an empty chart is not a blank.
 */
export function scale(peak: number): Scale {
  if (!(peak > 0)) return { max: 4, step: 1, ticks: [0, 1, 2, 3, 4] };
  const raw = peak / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * power).find((candidate) => raw <= candidate) ?? 10 * power);
  const intervals = Math.ceil(peak / step);
  return { max: intervals * step, step, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) };
}

/** Show every n-th label so that labels `minPx` wide do not touch on a chart `width` px across. */
export function labelStep(points: number, width: number, minPx = 44): number {
  if (points <= 1 || width <= 0) return 1;
  return Math.max(1, Math.ceil((points * minPx) / width));
}

/** Quote a CSV cell when it needs it (a comma, a quote or a line break), doubling the quotes inside. */
const cell = (value: string | number) => {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** The date-wise table as CSV for a spreadsheet: a header row, then one line per day. A leading byte-order mark makes Excel read it as UTF-8. */
export function dailyCsv(rows: readonly { date: string; scans: number; visitors: number }[], header: readonly [string, string, string]): string {
  const lines = [header.map(cell).join(','), ...rows.map((r) => [r.date, r.scans, r.visitors].map(cell).join(','))];
  return `﻿${lines.join('\r\n')}\r\n`;
}
