// The kitchen board as plain data (src/lib/services/supabase/kitchen-state.ts, speed program K2): what Realtime rows, database answers and the screen's own
// actions do to it. The rules under test: unchanged orders keep their very object (so a memoised ticket is not redrawn), duplicates change nothing, a late
// echo never moves an order backwards, DELETE goes by the primary key, and an answer that is older than an event never overwrites it.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  EventLog, HISTORY_LIMIT, applyHistory, applyOrderRow, applyOrders, applyWaiterCall, emptyBoard, mergeById, readOrderRow, readWaiterRow, reconcileActive,
  removeOrders, removeWaiterCalls, rowId, sameJson, toSnapshot,
} from '../../src/lib/services/supabase/kitchen-state.ts';

const T0 = Date.parse('2026-12-14T10:00:00.000Z');
const at = (minutes) => new Date(T0 + minutes * 60_000).toISOString();

const order = (id, over = {}) => ({
  id, number: id.toUpperCase(), status: 'pending', createdAt: at(Number.parseInt(id.replace(/\D/g, ''), 10) || 0),
  table: { id: 'tb1', number: 3, isParcel: false },
  lines: [{ itemId: `${id}-l1`, menuItemId: 'm1', name: { en: 'Dal' }, price: 100, quantity: 1, dietary: 'veg', imageUrl: null, options: [] }],
  totals: { subtotal: 100, discount: 0, tax: 5, total: 105, taxRateBps: 500 }, paymentMethod: 'cash', instructions: '', promoCode: null, offer: null,
  acceptedAt: null, closedAt: null, onHold: false, prepChecked: [], ...over,
});

const row = (id, over = {}) => ({
  id, status: 'pending', on_hold: false, accepted_at: null, closed_at: null, prep_checked: [], table_id: 'tb1', restaurant_id: 'r1', updated_at: at(1), ...over,
});

const board = (...orders) => applyOrders(emptyBoard(), orders);
const ids = (list) => list.map((o) => o.id);

describe('equality that keeps identities', () => {
  test('timestamps are the same when they are the same instant, however they are written', () => {
    assert.ok(sameJson({ at: '2026-12-14T10:00:00.000Z' }, { at: '2026-12-14T10:00:00+00:00' }));
    assert.ok(sameJson('2026-12-14T10:00:00.424352+00:00', '2026-12-14T10:00:00.424Z'));
    assert.ok(!sameJson('2026-12-14T10:00:01Z', '2026-12-14T10:00:00Z'));
    assert.ok(!sameJson('Dal', 'dal'));
  });

  test('objects and arrays compare by value; a missing key equals an undefined one', () => {
    assert.ok(sameJson({ a: [1, { b: 2 }], c: null }, { c: null, a: [1, { b: 2 }] }));
    assert.ok(sameJson({ a: 1, b: undefined }, { a: 1 }));
    assert.ok(!sameJson({ a: [1, 2] }, { a: [1, 2, 3] }));
    assert.ok(!sameJson({ a: 1 }, { a: 1, b: 2 }));
    assert.ok(!sameJson([], {}));
  });

  test('mergeById keeps the old object for an equal one and hands back the old array when nothing changed', () => {
    const a = order('o1');
    const b = order('o2');
    const previous = [a, b];
    const same = mergeById(previous, [structuredClone(a), structuredClone(b)]);
    assert.equal(same, previous);
    const changed = mergeById(previous, [structuredClone(a), order('o2', { status: 'ready' })]);
    assert.notEqual(changed, previous);
    assert.equal(changed[0], a);
    assert.notEqual(changed[1], b);
    assert.equal(changed[1].status, 'ready');
  });
});

describe('reading Realtime rows', () => {
  test('a full orders row is read; the extra columns are ignored', () => {
    const read = readOrderRow(row('o1', { status: 'ready', on_hold: true, accepted_at: at(2), prep_checked: ['a', 'b'] }));
    assert.deepEqual(read, { id: 'o1', status: 'ready', onHold: true, acceptedAt: at(2), closedAt: null, prepChecked: ['a', 'b'], tableId: 'tb1' });
  });

  test('a row missing a field the board needs, or with a status it does not know, is not read (the order is read from the database instead)', () => {
    const { prep_checked: _skip, ...noTicks } = row('o1');
    assert.equal(readOrderRow(noTicks), null);
    assert.equal(readOrderRow(row('o1', { status: 'exploded' })), null);
    assert.equal(readOrderRow(row('o1', { on_hold: 'yes' })), null);
    assert.equal(readOrderRow(row('o1', { prep_checked: 'a,b' })), null);
    assert.equal(readOrderRow(row('o1', { closed_at: undefined })), null);
    assert.equal(readOrderRow(null), null);
    assert.equal(readOrderRow({ status: 'pending' }), null);
    assert.equal(rowId(noTicks), 'o1');
    assert.equal(rowId({ nope: 1 }), null);
  });

  test('a waiter row is read, and one without a table or a time is not', () => {
    assert.deepEqual(readWaiterRow({ id: 'w1', table_number: 4, created_at: at(1), acknowledged_at: null, acknowledged_by: null, restaurant_id: 'r1' }), { id: 'w1', tableNumber: 4, createdAt: at(1), acknowledgedAt: null });
    assert.equal(readWaiterRow({ id: 'w1', created_at: at(1), acknowledged_at: null }), null);
    assert.equal(readWaiterRow({ id: 'w1', table_number: 4, created_at: at(1) }), null);
  });
});

describe('orders from Realtime', () => {
  test('a row for an order the board does not know asks for the order, and changes nothing', () => {
    const b = board(order('o1'));
    const result = applyOrderRow(b, readOrderRow(row('o9')));
    assert.equal(result.board, b);
    assert.equal(result.fetch, true);
  });

  test('a status change patches that order only: the others keep their very object', () => {
    const o1 = order('o1');
    const o2 = order('o2');
    const b = board(o1, o2);
    const { board: next, fetch } = applyOrderRow(b, readOrderRow(row('o1', { status: 'accepted', accepted_at: at(3) })));
    assert.equal(fetch, false);
    assert.notEqual(next, b);
    assert.equal(next.active[1], o2);
    assert.equal(next.active[0].status, 'accepted');
    assert.equal(next.active[0].acceptedAt, at(3));
    assert.equal(next.active[0].lines, o1.lines, 'the dishes are not copied');
    assert.deepEqual(ids(next.active), ['o1', 'o2']);
  });

  test('the same row twice changes nothing the second time (the board is the same object)', () => {
    const b = board(order('o1'));
    const r = readOrderRow(row('o1', { status: 'preparing', accepted_at: at(2), prep_checked: ['x'] }));
    const once = applyOrderRow(b, r).board;
    const twice = applyOrderRow(once, r);
    assert.equal(twice.board, once);
    assert.equal(twice.fetch, false);
  });

  test('a late echo of an earlier status never moves an order back', () => {
    const b = board(order('o1', { status: 'ready', acceptedAt: at(1) }));
    const echo = applyOrderRow(b, readOrderRow(row('o1', { status: 'preparing', accepted_at: at(1) })));
    assert.equal(echo.board, b);
    assert.equal(echo.board.active[0].status, 'ready');
    // Cancelling is allowed from anywhere, and a forward step is applied.
    assert.equal(applyOrderRow(b, readOrderRow(row('o1', { status: 'cancelled', accepted_at: at(1), closed_at: at(5) }))).board.history[0].status, 'cancelled');
    assert.equal(applyOrderRow(b, readOrderRow(row('o1', { status: 'completed', accepted_at: at(1), closed_at: at(5) }))).board.history[0].status, 'completed');
  });

  test('hold and prep ticks go both ways', () => {
    let b = board(order('o1', { status: 'preparing' }));
    b = applyOrderRow(b, readOrderRow(row('o1', { status: 'preparing', on_hold: true, prep_checked: ['a'] }))).board;
    assert.equal(b.active[0].onHold, true);
    assert.deepEqual(b.active[0].prepChecked, ['a']);
    b = applyOrderRow(b, readOrderRow(row('o1', { status: 'preparing', on_hold: false, prep_checked: [] }))).board;
    assert.equal(b.active[0].onHold, false);
    assert.deepEqual(b.active[0].prepChecked, []);
  });

  test('a closed order leaves the board for the history, newest first, with the times from the row', () => {
    const o1 = order('o1', { status: 'ready', acceptedAt: at(1) });
    const o2 = order('o2');
    const old = order('o0', { status: 'completed', closedAt: at(0) });
    const b = { ...board(o1, o2), history: [old], historyLoaded: true };
    const next = applyOrderRow(b, readOrderRow(row('o1', { status: 'completed', accepted_at: at(1), closed_at: at(9) }))).board;
    assert.deepEqual(ids(next.active), ['o2']);
    assert.equal(next.active[0], o2);
    assert.deepEqual(ids(next.history), ['o1', 'o0'], 'o1 was placed after o0');
    assert.equal(next.history[0].closedAt, at(9));
    assert.equal(next.history[1], old);
  });

  test('a closed order is remembered even before the History view has loaded the rest', () => {
    const b = board(order('o1', { status: 'ready', acceptedAt: at(1) }));
    assert.equal(b.historyLoaded, false);
    const next = applyOrderRow(b, readOrderRow(row('o1', { status: 'completed', accepted_at: at(1), closed_at: at(9) }))).board;
    assert.deepEqual(ids(next.history), ['o1']);
    assert.equal(next.historyLoaded, false);
  });

  test('the history keeps at most 200 orders, the newest', () => {
    let b = { ...emptyBoard(), history: Array.from({ length: HISTORY_LIMIT }, (_, i) => order(`h${i + 10}`, { status: 'completed' })) };
    b = applyOrders(b, [order('o1', { status: 'ready' })]);
    b = applyOrderRow(b, readOrderRow(row('o1', { status: 'completed', closed_at: at(9) }))).board;
    assert.equal(b.history.length, HISTORY_LIMIT);
    assert.equal(b.history[0].id, 'h209', 'newest placed first');
    assert.ok(!ids(b.history).includes('o1'), 'o1 (placed at minute 1) is older than all the others and falls off');
  });

  test('a row that moves the table (the table was deleted) patches the fields and asks for the order', () => {
    const b = board(order('o1'));
    const { board: next, fetch } = applyOrderRow(b, readOrderRow(row('o1', { status: 'accepted', accepted_at: at(2), table_id: null })));
    assert.equal(fetch, true);
    assert.equal(next.active[0].status, 'accepted');
  });

  test('an order with no table matches a row with no table', () => {
    const b = board(order('o1', { table: null }));
    assert.equal(applyOrderRow(b, readOrderRow(row('o1', { table_id: null }))).fetch, false);
  });
});

describe('whole orders from the database', () => {
  test('an order that is not on the board is added in its place (oldest first); an equal one keeps its object', () => {
    const o1 = order('o1');
    const o3 = order('o3');
    const b = board(o1, o3);
    const next = applyOrders(b, [order('o2'), structuredClone(o1)]);
    assert.deepEqual(ids(next.active), ['o1', 'o2', 'o3']);
    assert.equal(next.active[0], o1);
    assert.equal(next.active[2], o3);
    assert.equal(applyOrders(next, [structuredClone(o1), structuredClone(o3)]), next, 'nothing new, the same board');
  });

  test('a changed order replaces the old one', () => {
    const b = board(order('o1'));
    const next = applyOrders(b, [order('o1', { lines: [], instructions: 'no onion' })]);
    assert.equal(next.active[0].instructions, 'no onion');
    assert.equal(next.active.length, 1);
  });

  test('a closed order from the database moves to the history, and is taken off the board', () => {
    const b = board(order('o1'), order('o2'));
    const next = applyOrders(b, [order('o1', { status: 'completed', closedAt: at(5) })]);
    assert.deepEqual(ids(next.active), ['o2']);
    assert.deepEqual(ids(next.history), ['o1']);
  });

  test('DELETE removes by the primary key, and an unknown key changes nothing', () => {
    const b = board(order('o1'), order('o2'));
    const next = removeOrders(b, ['o1']);
    assert.deepEqual(ids(next.active), ['o2']);
    assert.equal(removeOrders(next, ['zzz']), next);
  });
});

describe('waiter calls', () => {
  const call = (id, minutes, over = {}) => ({ id, tableNumber: 2, createdAt: at(minutes), acknowledgedAt: null, ...over });

  test('a new call is added oldest first, the same call twice changes nothing, an acknowledged one goes', () => {
    let b = applyWaiterCall(emptyBoard(), call('w2', 5));
    b = applyWaiterCall(b, call('w1', 3));
    assert.deepEqual(ids(b.waiterCalls), ['w1', 'w2']);
    assert.equal(applyWaiterCall(b, call('w1', 3)), b);
    const acked = applyWaiterCall(b, call('w1', 3, { acknowledgedAt: at(6) }));
    assert.deepEqual(ids(acked.waiterCalls), ['w2']);
    assert.equal(acked.waiterCalls[0], b.waiterCalls[1]);
    assert.equal(applyWaiterCall(acked, call('w1', 3, { acknowledgedAt: at(6) })), acked, 'acknowledging twice is fine');
  });

  test('DELETE removes by id; an unknown id changes nothing', () => {
    const b = applyWaiterCall(emptyBoard(), call('w1', 3));
    assert.deepEqual(removeWaiterCalls(b, ['w1']).waiterCalls, []);
    assert.equal(removeWaiterCalls(b, ['nope']), b);
  });
});

describe('a full read of the open orders (reconcile)', () => {
  const server = (active, waiterCalls = []) => ({ active, waiterCalls });

  test('an answer equal to the board gives the very same board', () => {
    const b = { ...board(order('o1'), order('o2')), waiterCalls: [{ id: 'w1', tableNumber: 1, createdAt: at(1), acknowledgedAt: null }] };
    const result = reconcileActive(b, server([structuredClone(b.active[0]), structuredClone(b.active[1])], [structuredClone(b.waiterCalls[0])]));
    assert.equal(result.board, b);
    assert.deepEqual(result.gone, []);
  });

  test('one changed order is replaced, the others keep their objects, a new one is added, a missing one is reported gone', () => {
    const o1 = order('o1');
    const o2 = order('o2');
    const o3 = order('o3');
    const b = board(o1, o2, o3);
    const result = reconcileActive(b, server([structuredClone(o1), order('o2', { status: 'accepted', acceptedAt: at(4) }), order('o4')]));
    assert.deepEqual(ids(result.board.active), ['o1', 'o2', 'o4']);
    assert.equal(result.board.active[0], o1);
    assert.equal(result.board.active[1].status, 'accepted');
    assert.deepEqual(result.gone, ['o3']);
  });

  test('an order whose event came after the read was asked for is left as the board has it', () => {
    const o1 = order('o1', { status: 'ready', acceptedAt: at(1) });
    const o2 = order('o2');
    const b = board(o1, o2);
    // The answer was cut before o1 became ready, and before o2's arrival event was fetched.
    const stale = server([order('o1', { status: 'accepted', acceptedAt: at(1) })]);
    const result = reconcileActive(b, stale, new Set(['o1', 'o2']));
    assert.equal(result.board, b, 'nothing is taken from a stale answer');
    assert.deepEqual(result.gone, []);
  });

  test('an order closed by an event stays out although an older answer still lists it as open; an order the answer lacks but the board just got stays', () => {
    const closedByEvent = { ...board(order('o2')), history: [order('o1', { status: 'completed', closedAt: at(8) })] };
    const result = reconcileActive(closedByEvent, server([order('o1'), order('o2')]), new Set(['o1']));
    assert.deepEqual(ids(result.board.active), ['o2']);
    const fresh = reconcileActive(board(order('o5')), server([]), new Set(['o5']));
    assert.deepEqual(ids(fresh.board.active), ['o5']);
    assert.deepEqual(fresh.gone, []);
  });

  test('waiter calls are replaced by the answer, except those an event touched since', () => {
    const calls = [{ id: 'w1', tableNumber: 1, createdAt: at(1), acknowledgedAt: null }, { id: 'w2', tableNumber: 2, createdAt: at(2), acknowledgedAt: null }];
    const b = { ...emptyBoard(), waiterCalls: calls };
    const plain = reconcileActive(b, server([], [calls[1]]));
    assert.deepEqual(ids(plain.board.waiterCalls), ['w2']);
    assert.equal(plain.board.waiterCalls[0], calls[1]);
    const guarded = reconcileActive(b, server([], [calls[1]]), new Set(['w1']));
    assert.deepEqual(ids(guarded.board.waiterCalls), ['w1', 'w2']);
  });
});

describe('the History view', () => {
  test('the read replaces the history, marks it loaded, keeps the equal objects, and keeps what closed while it was being read', () => {
    const kept = order('h1', { status: 'completed', closedAt: at(1) });
    const justClosed = order('h9', { status: 'completed', closedAt: at(30) });
    const b = { ...emptyBoard(), history: [justClosed, kept] };
    const next = applyHistory(b, [structuredClone(kept), order('h0', { status: 'cancelled', closedAt: at(0) })], new Set(['h9']));
    assert.equal(next.historyLoaded, true);
    assert.deepEqual(ids(next.history), ['h9', 'h1', 'h0']);
    assert.equal(next.history[0], justClosed);
    assert.equal(next.history[1], kept);
  });

  test('a second read that changes nothing gives the same board', () => {
    const kept = order('h1', { status: 'completed', closedAt: at(1) });
    const first = applyHistory(emptyBoard(), [kept]);
    assert.equal(applyHistory(first, [structuredClone(kept)]), first);
  });

  test('a read never puts an open order into the history, and never more than 200', () => {
    const many = Array.from({ length: 230 }, (_, i) => order(`h${i + 1}`, { status: 'completed' }));
    const next = applyHistory(emptyBoard(), [...many, order('o1')]);
    assert.equal(next.history.length, HISTORY_LIMIT);
    assert.ok(!ids(next.history).includes('o1'));
    assert.equal(next.history[0].id, 'h230');
  });
});

describe('which events are newer than a read', () => {
  test('ids with an event after the read was asked for are reported, the others are not', () => {
    const log = new EventLog();
    log.note('o1');
    const since = log.now();
    log.note('o2');
    log.note('o1');
    assert.deepEqual([...log.after(since)].sort(), ['o1', 'o2']);
    assert.deepEqual([...log.after(log.now())], []);
  });

  test('old marks are dropped when there are very many', () => {
    const log = new EventLog();
    for (let i = 0; i < 5000; i += 1) log.note(`id${i}`);
    assert.ok(log.after(0).size <= 4000);
    assert.ok(log.after(0).has('id4999'));
  });
});

describe('the snapshot the screen reads', () => {
  test('carries the lists as they are, so an unchanged list is the same array', () => {
    const b = board(order('o1'));
    const snapshot = toSnapshot(b);
    assert.equal(snapshot.active, b.active);
    assert.equal(snapshot.history, b.history);
    assert.equal(snapshot.waiterCalls, b.waiterCalls);
    assert.equal(snapshot.historyLoaded, false);
  });
});
