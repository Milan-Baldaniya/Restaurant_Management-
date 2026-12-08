// Pure helpers for the kitchen display: how a ticket ages, which column it sits in, what the next step is, and whether it
// matches the search. Nothing here touches React or the services, so the rules are easy to read and to test.
import { resolveLocalizedText, type Locale } from '@/i18n/types';
import type { Order, OrderStatus } from '@/lib/services/types';

export type KdsFilter = 'all' | 'new' | 'progress' | 'ready';
export type ColumnKey = Exclude<KdsFilter, 'all'>;

export const COLUMNS: { key: ColumnKey; icon: string; statuses: OrderStatus[] }[] = [
  { key: 'new', icon: 'receipt_long', statuses: ['pending'] },
  { key: 'progress', icon: 'skillet', statuses: ['accepted', 'preparing'] },
  { key: 'ready', icon: 'notifications_active', statuses: ['ready'] },
];

export const columnOf = (status: OrderStatus): ColumnKey | null => COLUMNS.find((c) => c.statuses.includes(status))?.key ?? null;

export const isClosed = (status: OrderStatus) => status === 'completed' || status === 'cancelled';

/** The one primary action each status offers: the step the cook takes next. */
export const NEXT_STEP: Partial<Record<OrderStatus, { to: 'accepted' | 'preparing' | 'ready' | 'completed'; labelKey: 'kds.action.accept' | 'kds.action.start' | 'kds.action.ready' | 'kds.action.complete' }>> = {
  pending: { to: 'accepted', labelKey: 'kds.action.accept' },
  accepted: { to: 'preparing', labelKey: 'kds.action.start' },
  preparing: { to: 'ready', labelKey: 'kds.action.ready' },
  ready: { to: 'completed', labelKey: 'kds.action.complete' },
};

export type AgeTone = 'fresh' | 'slow' | 'late';

/** Fresh under 10 minutes, slow from 10, late from 20. The header tone says it and so does a word and an icon. */
export function ageTone(createdAt: string, now: number): AgeTone {
  const minutes = (now - new Date(createdAt).getTime()) / 60_000;
  return minutes >= 20 ? 'late' : minutes >= 10 ? 'slow' : 'fresh';
}

export const AGE_STYLE: Record<AgeTone, { tone: string; icon: string; labelKey: 'kds.age.fresh' | 'kds.age.slow' | 'kds.age.late' }> = {
  fresh: { tone: 'bg-info-container text-on-info-container', icon: 'schedule', labelKey: 'kds.age.fresh' },
  slow: { tone: 'bg-warning-container text-on-warning-container', icon: 'hourglass_top', labelKey: 'kds.age.slow' },
  late: { tone: 'bg-error-container text-on-error-container', icon: 'warning', labelKey: 'kds.age.late' },
};

const pad = (n: number) => String(n).padStart(2, '0');

/** "07:42", or "1:07:42" once an order is an hour old. Digits are always Western so the columns of figures line up. */
export function formatClock(elapsedMs: number): string {
  const total = Math.max(0, Math.floor(elapsedMs / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** Oldest first, and by id when two orders arrive in the same millisecond, so a ticket never changes place under a finger. */
export const byCreatedAt = (a: Order, b: Order) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id);

/** How far the cook has got: lines ticked off the prep checklist, out of all lines. A line is the checklist's unit (its `itemId`), so the same dish with two different choices is two rows. */
export function prepProgress(order: Pick<Order, 'lines' | 'prepChecked'>): { done: number; total: number } {
  const checked = order.prepChecked ?? [];
  return { done: order.lines.filter((l) => checked.includes(l.itemId)).length, total: order.lines.length };
}

/**
 * Order number, table, dish names (in the shown language and in English), the chosen options ("large", "extra cheese", and together with the dish:
 * "burger large") and the note all count.
 */
export function matchesQuery(order: Order, query: string, locale: Locale, tableLabel: string): boolean {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  if (!q) return true;
  const languages: Locale[] = locale === 'en' ? ['en'] : [locale, 'en'];
  const lineTexts = order.lines.flatMap((l) =>
    languages.flatMap((language) => {
      const name = resolveLocalizedText(l.name, language);
      const choices = (l.options ?? []).map((o) => resolveLocalizedText(o.choiceName, language)).filter(Boolean);
      return choices.length > 0 ? [name, ...choices, `${name} ${choices.join(' ')}`] : [name];
    }),
  );
  const haystack = [order.number, tableLabel, order.instructions, ...lineTexts];
  return haystack.some((s) => s.toLowerCase().includes(q));
}
