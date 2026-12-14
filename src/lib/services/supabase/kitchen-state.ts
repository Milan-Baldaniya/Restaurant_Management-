// The kitchen board as plain data, for the incremental mode (docs/perf/PROGRESS.md K2). No React, no network, no clock, no value imports:
// kitchen.ts feeds it Realtime rows and database answers and gets the next board back. Every function keeps the objects that did not change
// (the very same object, not a copy), so a memoised ticket is redrawn only when its own order changed and a board that did not change is
// the same board.
//
// What Realtime tells us about an order is a row of the `orders` table: its status, hold, accepted and closed times and the prep ticks,
// but not its dishes or its table number. So a row for an order we know patches those few fields, and a row for an order we do not know
// (or whose table changed) means "go and read that order" (kitchen_orders). DELETE is never trusted beyond the primary key.
import type { KitchenSnapshot, Order, OrderStatus, WaiterCall } from '../types';

/** The most closed orders the board keeps (the same as the database's own limit). */
export const HISTORY_LIMIT = 200;

export interface Board {
  /** Open orders, oldest first. */
  active: Order[];
  /** Closed orders, newest first. Orders that closed while the screen was open are kept here even before the History view has asked for the rest. */
  history: Order[];
  /** True once the History view has loaded the closed orders from the database (`history` is then the real list, not just what closed today on this screen). */
  historyLoaded: boolean;
  /** Calls nobody has acknowledged, oldest first. */
  waiterCalls: WaiterCall[];
}

export const emptyBoard = (): Board => ({ active: [], history: [], historyLoaded: false, waiterCalls: [] });

export function toSnapshot(board: Board): KitchenSnapshot {
  return { active: board.active, history: board.history, waiterCalls: board.waiterCalls, historyLoaded: board.historyLoaded };
}

export const isClosedStatus = (status: OrderStatus) => status === 'completed' || status === 'cancelled';

const STATUSES: readonly string[] = ['pending', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'];
// An order only moves forward (the database refuses a step back; cancelling is the one move from anywhere), so a row that carries an earlier status than the
// board already has is a late echo of something older: it is ignored.
const RANK: Record<OrderStatus, number> = { pending: 0, accepted: 1, preparing: 2, ready: 3, completed: 4, cancelled: 4 };

// ── Equality that keeps identities ─────────────────────────────────────────────────────────────────────────────────────

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Deep equality of two JSON values. Two timestamp strings are equal when they are the same instant, whatever way each was written ("Z" or "+00:00"). */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === 'string' && typeof b === 'string') return ISO_TIME.test(a) && ISO_TIME.test(b) && Date.parse(a) === Date.parse(b);
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => sameJson(value, b[i]));
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left).filter((key) => left[key] !== undefined);
  if (keys.length !== Object.keys(right).filter((key) => right[key] !== undefined).length) return false;
  return keys.every((key) => sameJson(left[key], right[key]));
}

/** `next` with every element that equals the one with the same id in `previous` replaced by that very object; `previous` itself when nothing at all changed. */
export function mergeById<T extends { id: string }>(previous: readonly T[], next: readonly T[]): T[] {
  const known = new Map(previous.map((item) => [item.id, item]));
  const merged = next.map((item) => {
    const before = known.get(item.id);
    return before !== undefined && sameJson(before, item) ? before : item;
  });
  return merged.length === previous.length && merged.every((item, i) => item === previous[i]) ? (previous as T[]) : merged;
}

const instant = (iso: string) => Date.parse(iso) || 0;
const oldestFirst = (a: { id: string; createdAt: string }, b: { id: string; createdAt: string }) => instant(a.createdAt) - instant(b.createdAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const newestFirst = (a: { id: string; createdAt: string }, b: { id: string; createdAt: string }) => oldestFirst(b, a);

/** Puts `item` into a sorted list in place of the one with its id (or in addition). Returns the same list when the stored one is equal. */
function upsert<T extends { id: string; createdAt: string }>(list: T[], item: T, order: (a: T, b: T) => number): T[] {
  const at = list.findIndex((existing) => existing.id === item.id);
  if (at >= 0) {
    if (sameJson(list[at], item)) return list;
    const copy = list.slice();
    copy[at] = item;
    return copy.sort(order);
  }
  return list.concat(item).sort(order);
}

const without = <T extends { id: string }>(list: T[], ids: ReadonlySet<string>): T[] => (list.some((item) => ids.has(item.id)) ? list.filter((item) => !ids.has(item.id)) : list);

const closedList = (history: Order[], order: Order): Order[] => upsert(history, order, newestFirst).slice(0, HISTORY_LIMIT);

// ── Orders from Realtime ───────────────────────────────────────────────────────────────────────────────────────────────

/** The part of an `orders` row the board reads. */
export interface OrderRow {
  id: string;
  status: OrderStatus;
  onHold: boolean;
  acceptedAt: string | null;
  closedAt: string | null;
  prepChecked: string[];
  tableId: string | null;
}

/** The id of a Realtime row, when it has one. */
export const rowId = (raw: unknown): string | null =>
  raw && typeof raw === 'object' && typeof (raw as { id?: unknown }).id === 'string' ? (raw as { id: string }).id : null;

/** An `orders` row as Realtime delivers it (`new`), or null when a field the board needs is missing or of another kind: the order is then read from the database instead. */
export function readOrderRow(raw: unknown): OrderRow | null {
  const id = rowId(raw);
  if (id === null) return null;
  const r = raw as Record<string, unknown>;
  const time = (value: unknown) => value === null || typeof value === 'string';
  if (typeof r.status !== 'string' || !STATUSES.includes(r.status)) return null;
  if (typeof r.on_hold !== 'boolean') return null;
  if (!time(r.accepted_at) || !time(r.closed_at)) return null;
  if (!Array.isArray(r.prep_checked) || !r.prep_checked.every((tick) => typeof tick === 'string')) return null;
  if (!time(r.table_id)) return null;
  return {
    id,
    status: r.status as OrderStatus,
    onHold: r.on_hold,
    acceptedAt: r.accepted_at as string | null,
    closedAt: r.closed_at as string | null,
    prepChecked: r.prep_checked as string[],
    tableId: r.table_id as string | null,
  };
}

const sameTime = (a: string | null | undefined, b: string | null) => (a ?? null) === b || (a != null && b !== null && sameJson(a, b));
const sameList = (a: readonly string[] | undefined, b: readonly string[]) => (a ?? []).length === b.length && b.every((value, i) => (a ?? [])[i] === value);

/** The order with the row's fields applied; the same object when the row says nothing new. */
function patchOrder(order: Order, row: OrderRow): Order {
  const same =
    order.status === row.status &&
    (order.onHold ?? false) === row.onHold &&
    sameTime(order.acceptedAt, row.acceptedAt) &&
    sameTime(order.closedAt, row.closedAt) &&
    sameList(order.prepChecked, row.prepChecked);
  if (same) return order;
  return {
    ...order,
    status: row.status,
    onHold: row.onHold,
    acceptedAt: sameTime(order.acceptedAt, row.acceptedAt) ? order.acceptedAt : row.acceptedAt,
    closedAt: sameTime(order.closedAt, row.closedAt) ? order.closedAt : row.closedAt,
    prepChecked: sameList(order.prepChecked, row.prepChecked) ? order.prepChecked : row.prepChecked,
  };
}

export interface RowResult {
  board: Board;
  /** The order has to be read from the database: it is not on the board, or something besides these few fields changed (its table). */
  fetch: boolean;
}

/** A row of an order that changed. Known orders are patched in place; a closed order moves from the board to the history. */
export function applyOrderRow(board: Board, row: OrderRow): RowResult {
  const open = board.active.find((o) => o.id === row.id);
  const closed = open ? undefined : board.history.find((o) => o.id === row.id);
  const known = open ?? closed;
  if (!known) return { board, fetch: true };

  if (RANK[row.status] < RANK[known.status]) return { board, fetch: false };

  const fetch = (known.table?.id ?? null) !== row.tableId;
  const patched = patchOrder(known, row);
  if (patched === known) return { board, fetch };

  if (isClosedStatus(patched.status)) {
    const active = open ? without(board.active, new Set([row.id])) : board.active;
    return { board: { ...board, active, history: closedList(board.history, patched) }, fetch };
  }
  if (open) return { board: { ...board, active: upsert(board.active, patched, oldestFirst) }, fetch };
  // An order in the history that is open again cannot happen (the database refuses it); the next full read will say.
  return { board: { ...board, history: upsert(board.history, patched, newestFirst) }, fetch: true };
}

/** Whole orders as the database sent them (kitchen_orders, or the answer to toggling a prep tick): they replace what the board has, and a closed order goes to the history. */
export function applyOrders(board: Board, orders: readonly Order[]): Board {
  let { active, history } = board;
  for (const order of orders) {
    if (isClosedStatus(order.status)) {
      active = without(active, new Set([order.id]));
      history = closedList(history, order);
    } else {
      history = without(history, new Set([order.id]));
      active = upsert(active, order, oldestFirst);
    }
  }
  return active === board.active && history === board.history ? board : { ...board, active, history };
}

/** Orders the database no longer has (deleted), or that a full read no longer lists as open and that the board must drop. */
export function removeOrders(board: Board, ids: Iterable<string>): Board {
  const set = new Set(ids);
  const active = without(board.active, set);
  const history = without(board.history, set);
  return active === board.active && history === board.history ? board : { ...board, active, history };
}

// ── Waiter calls from Realtime ─────────────────────────────────────────────────────────────────────────────────────────

/** A `waiter_calls` row as Realtime delivers it, or null when it is not readable. */
export function readWaiterRow(raw: unknown): WaiterCall | null {
  const id = rowId(raw);
  if (id === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.table_number !== 'number' || typeof r.created_at !== 'string') return null;
  if (!(r.acknowledged_at === null || typeof r.acknowledged_at === 'string')) return null;
  return { id, tableNumber: r.table_number, createdAt: r.created_at, acknowledgedAt: r.acknowledged_at as string | null };
}

/** An INSERT or UPDATE of a call: it is on the board while nobody has acknowledged it. */
export function applyWaiterCall(board: Board, call: WaiterCall): Board {
  if (call.acknowledgedAt !== null) return removeWaiterCalls(board, [call.id]);
  const waiterCalls = upsert(board.waiterCalls, call, oldestFirst);
  return waiterCalls === board.waiterCalls ? board : { ...board, waiterCalls };
}

export function removeWaiterCalls(board: Board, ids: Iterable<string>): Board {
  const waiterCalls = without(board.waiterCalls, new Set(ids));
  return waiterCalls === board.waiterCalls ? board : { ...board, waiterCalls };
}

// ── Full reads ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ReconcileResult {
  board: Board;
  /** Orders the board had as open and the database no longer lists as open: they closed (or went) while no event told us. */
  gone: string[];
}

/**
 * The answer of an active-only read. It replaces the open orders and the waiter calls, keeping every object that is equal. `protectedIds` are the
 * ids that had an event AFTER the read was asked for: the answer may be older than what the board knows about them, so for those the board wins.
 */
export function reconcileActive(board: Board, server: { active: readonly Order[]; waiterCalls: readonly WaiterCall[] }, protectedIds: ReadonlySet<string> = new Set()): ReconcileResult {
  const mine = new Map(board.active.map((o) => [o.id, o]));
  const serverIds = new Set(server.active.map((o) => o.id));
  const next: Order[] = [];
  for (const order of server.active) {
    if (!protectedIds.has(order.id)) next.push(order);
    else {
      // Something newer than this answer happened to the order: the board's version stands, and if the board no longer has it (an event closed it) it stays out.
      const own = mine.get(order.id);
      if (own) next.push(own);
    }
  }
  const gone: string[] = [];
  for (const order of board.active) {
    if (serverIds.has(order.id)) continue;
    // Not listed as open: it closed or went while no event told us, unless the board learned of it after the read was asked for (a new order the answer predates).
    if (protectedIds.has(order.id)) next.push(order);
    else gone.push(order.id);
  }
  const active = mergeById(board.active, next.sort(oldestFirst));

  const calls: WaiterCall[] = server.waiterCalls.filter((c) => !protectedIds.has(c.id));
  const callsById = new Map(board.waiterCalls.map((c) => [c.id, c]));
  for (const call of server.waiterCalls) if (protectedIds.has(call.id) && callsById.has(call.id)) calls.push(callsById.get(call.id) as WaiterCall);
  const listed = new Set(server.waiterCalls.map((c) => c.id));
  for (const call of board.waiterCalls) if (!listed.has(call.id) && protectedIds.has(call.id)) calls.push(call);
  const waiterCalls = mergeById(board.waiterCalls, calls.sort(oldestFirst));

  if (active === board.active && waiterCalls === board.waiterCalls) return { board, gone };
  return { board: { ...board, active, waiterCalls }, gone };
}

/** The answer of the History view's read: the real list of closed orders (newest first). Orders that closed after the read was asked for stay. */
export function applyHistory(board: Board, server: readonly Order[], protectedIds: ReadonlySet<string> = new Set()): Board {
  const incoming = server.filter((o) => isClosedStatus(o.status) && !protectedIds.has(o.id));
  const recent = board.history.filter((o) => protectedIds.has(o.id));
  const history = mergeById(board.history, incoming.concat(recent).sort(newestFirst).slice(0, HISTORY_LIMIT));
  if (history === board.history && board.historyLoaded) return board;
  return { ...board, history, historyLoaded: true };
}

// ── Which events are newer than a read ─────────────────────────────────────────────────────────────────────────────────

/**
 * A counter that numbers every event (and every action of this screen) per order. A read notes the counter when it is asked for; when the
 * answer arrives, the ids with a higher number are the ones something newer happened to, so the answer must not overwrite them.
 */
export class EventLog {
  private counter = 0;
  private marks = new Map<string, number>();

  /** Records that something happened to `id`, and returns the new number. */
  note(id: string): number {
    this.counter += 1;
    this.marks.set(id, this.counter);
    if (this.marks.size > 4000) this.prune();
    return this.counter;
  }

  /** The number to remember when a read is asked for. */
  now(): number {
    return this.counter;
  }

  /** Ids that something happened to after `since`. */
  after(since: number): Set<string> {
    const out = new Set<string>();
    this.marks.forEach((mark, id) => {
      if (mark > since) out.add(id);
    });
    return out;
  }

  private prune() {
    const oldest = this.counter - 2000;
    this.marks.forEach((mark, id) => {
      if (mark <= oldest) this.marks.delete(id);
    });
  }
}
