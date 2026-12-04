// What the owner sees per language of a dish, category or offer, from the rows of `content_translations`.
export type RowState = 'manual' | 'auto' | 'pending' | 'failed' | 'skipped';

export interface StateRow {
  entity: string;
  entity_id: string;
  field: string;
  locale: string;
  origin: string;
  status: string;
}

/** Worst first: one failed field makes the language "failed" even if the other field is fine. */
const WORST_FIRST: RowState[] = ['failed', 'pending', 'skipped', 'auto', 'manual'];

export function rowState(row: Pick<StateRow, 'origin' | 'status'>): RowState {
  if (row.origin === 'manual') return 'manual';
  if (row.status === 'failed') return 'failed';
  if (row.status === 'skipped') return 'skipped';
  if (row.status === 'done') return 'auto';
  return 'pending';
}

/** `"menu_item:<id>"` to `{ hi: 'auto', gu: 'pending' }`: one state per language, the worst of the item's fields. */
export function aggregateStates(rows: StateRow[]): Map<string, Record<string, RowState>> {
  const out = new Map<string, Record<string, RowState>>();
  for (const row of rows) {
    const key = `${row.entity}:${row.entity_id}`;
    const states = out.get(key) ?? {};
    const next = rowState(row);
    const current = states[row.locale];
    if (!current || WORST_FIRST.indexOf(next) < WORST_FIRST.indexOf(current)) states[row.locale] = next;
    out.set(key, states);
  }
  return out;
}
