// Time zones and time words for the order history and the activity log. "Today" and "yesterday" mean the restaurant's own days,
// whatever zone the person's browser is in, so every day boundary here is worked out in the restaurant's IANA zone.
import type { Locale } from '@/i18n/types';

// Western digits in every language, like src/i18n/format.ts (which does not export its tags).
const TAG: Record<Locale, string> = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' };

export const browserZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

/** The zone if the runtime knows it, otherwise the browser's own. */
export function usableZone(zone: string | null | undefined): string {
  if (!zone) return browserZone();
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return zone;
  } catch {
    return browserZone();
  }
}

// Making an Intl formatter is far slower than using one, and a list of orders asks for hundreds of day keys.
const wallFormatters = new Map<string, Intl.DateTimeFormat>();

/** The wall clock in `zone` at an instant, as numbers. */
function wallClock(ms: number, zone: string) {
  let formatter = wallFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    wallFormatters.set(zone, formatter);
  }
  const parts = formatter.formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), mi: get('minute'), s: get('second') };
}

/** How far `zone` is ahead of UTC at an instant, in ms. */
function zoneOffsetMs(ms: number, zone: string): number {
  const w = wallClock(ms, zone);
  return Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s) - Math.floor(ms / 1000) * 1000;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" of an instant in `zone`. */
export function dayKey(ms: number, zone: string): string {
  const w = wallClock(ms, zone);
  return `${w.y}-${pad(w.m)}-${pad(w.d)}`;
}

/** The calendar day `days` after (or before, when negative) a "YYYY-MM-DD" key. Pure calendar arithmetic, no zone involved. */
export function shiftDayKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d + days));
  return `${moved.getUTCFullYear()}-${pad(moved.getUTCMonth() + 1)}-${pad(moved.getUTCDate())}`;
}

export const isDayKey = (value: string | null | undefined): value is string => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

/** The instant a calendar day starts in `zone`. The second pass settles days whose offset differs from the guess's (daylight saving). */
export function startOfDay(key: string, zone: string): number {
  const [y, m, d] = key.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const first = guess - zoneOffsetMs(guess, zone);
  return guess - zoneOffsetMs(first, zone);
}

export interface ZoneFormat {
  zone: string;
  /** "6:42 pm" */
  time: (ms: number) => string;
  /** "1 Dec, 6:42 pm" (with the year when it is not this year) */
  dateTime: (ms: number) => string;
  /** "1 Dec 2026" */
  date: (ms: number) => string;
  /** "Tuesday, 1 December", with the year when it is not this year's */
  longDate: (ms: number) => string;
  /** "2 hours ago", "yesterday", "now" */
  relative: (ms: number, now: number) => string;
}

export function zoneFormat(locale: Locale, zone: string): ZoneFormat {
  const tag = TAG[locale];
  const time = new Intl.DateTimeFormat(tag, { timeZone: zone, hour: 'numeric', minute: '2-digit' });
  const day = new Intl.DateTimeFormat(tag, { timeZone: zone, day: 'numeric', month: 'short' });
  const dayYear = new Intl.DateTimeFormat(tag, { timeZone: zone, day: 'numeric', month: 'short', year: 'numeric' });
  const long = new Intl.DateTimeFormat(tag, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long' });
  const longYear = new Intl.DateTimeFormat(tag, { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
  const thisYear = dayKey(Date.now(), zone).slice(0, 4);

  return {
    zone,
    time: (ms) => time.format(ms),
    dateTime: (ms) => {
      const sameYear = dayKey(ms, zone).slice(0, 4) === thisYear;
      return `${(sameYear ? day : dayYear).format(ms)}, ${time.format(ms)}`;
    },
    date: (ms) => dayYear.format(ms),
    longDate: (ms) => (dayKey(ms, zone).slice(0, 4) === thisYear ? long : longYear).format(ms),
    relative: (ms, now) => {
      const seconds = Math.round((ms - now) / 1000);
      const abs = Math.abs(seconds);
      if (abs < 45) return rtf.format(0, 'second');
      if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
      if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
      // "Yesterday" means the calendar day, not 24 hours ago, so late-evening orders do not read "1 day ago" the next morning.
      const calendarDays = Math.round((Date.parse(`${dayKey(ms, zone)}T00:00:00Z`) - Date.parse(`${dayKey(now, zone)}T00:00:00Z`)) / 86_400_000);
      if (Math.abs(calendarDays) < 31) return rtf.format(calendarDays, 'day');
      const months = Math.round(calendarDays / 30);
      if (Math.abs(months) < 12) return rtf.format(months, 'month');
      return rtf.format(Math.round(months / 12), 'year');
    },
  };
}

/** Whole minutes between two instants, rounded to the nearest minute, never negative. */
export const minutesBetween = (fromMs: number, toMs: number) => Math.max(0, Math.round((toMs - fromMs) / 60_000));
