import * as React from 'react';

/** OWNED EXTENSION (ruling #306) — the M3 kit ships no data-table family; the canonical
 *  "Data table workspace" layout presupposes one. Contracts: column priority (P1 never hidden),
 *  selection & bulk bar per 4-patterns/selection-and-bulk-actions.md, operational states per
 *  1-foundations/operational-states.md. Status: built; proof board pending. */

export interface M3DataTableColumn<Row = any> {
  key: string;
  header: string;
  /** Responsive priority, layout/responsive-transformations.md: 1 identity (never hidden) · 2 status/primary metric · 3 secondary · 4 metadata. Default 3. */
  priority?: 1 | 2 | 3 | 4;
  /** End-aligned + tabular-nums. */
  numeric?: boolean;
  sortable?: boolean;
  width?: number | string;
  render?: (row: Row) => React.ReactNode;
}

export interface M3DataTableBulkAction {
  label: string;
  icon?: string;
  /** Rendered last, error ink (selection pattern). */
  destructive?: boolean;
  disabled?: boolean;
  /** Shown as the disabled reason (state 12). */
  reason?: string;
  onClick?: (selectedIds: Array<string | number>) => void;
}

export type M3DataTableSort = { key: string; dir: 'asc' | 'desc' } | null;
export type M3DataTableOpState = 'populated' | 'loading' | 'empty' | 'filtered-zero' | 'error';

export interface M3DataTablePagination {
  from: number; to: number; total: number;
  onPrevious?: () => void; onNext?: () => void;
}

export interface M3DataTableProps<Row = any> {
  /** Accessible name (visually hidden <caption>). */
  caption?: string;
  columns?: M3DataTableColumn<Row>[];
  rows?: Row[];
  /** Key holding each row's unique id. Default 'id'. */
  rowId?: string;
  /** 0 | -2 | -4 — each step removes 4 dp of row height (52/48/44). */
  density?: 0 | -2 | -4;
  selectable?: boolean;
  /** Controlled selection (row ids); omit for uncontrolled. */
  selected?: Array<string | number>;
  defaultSelected?: Array<string | number>;
  onSelectionChange?: (ids: Array<string | number>) => void;
  /** Rendered in the bulk bar while selection >= 1. */
  bulkActions?: M3DataTableBulkAction[];
  /** Controlled sort; omit for uncontrolled (local comparator). */
  sort?: M3DataTableSort;
  defaultSort?: M3DataTableSort;
  onSortChange?: (sort: M3DataTableSort) => void;
  /** Render columns with priority <= N (the layout decides N per size class). Default 4. */
  visiblePriority?: 1 | 2 | 3 | 4;
  /** Operational state of the region. Default 'populated'. */
  opState?: M3DataTableOpState;
  /** Overrides for the state rendering (empty state should pass the object's own glyph + copy). */
  stateIcon?: string;
  stateText?: string;
  stateActionLabel?: string;
  onStateAction?: () => void;
  loadingRows?: number;
  pagination?: M3DataTablePagination;
  onRowClick?: (row: Row) => void;
  style?: React.CSSProperties;
}

export declare function M3DataTable<Row = any>(props: M3DataTableProps<Row>): React.ReactElement;
export declare const DATATABLE_MEASURED: { row: number; header: number; densityStep: number; cellPadInline: number; checkboxCol: number };
export declare const DATATABLE_DENSITIES: number[];
export declare const DATATABLE_OP_STATES: M3DataTableOpState[];
export default M3DataTable;
