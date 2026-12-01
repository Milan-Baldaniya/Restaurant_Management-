'use client';

import * as React from 'react';
import { EntButton, EntIcon, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { Order } from '@/lib/services/types';
import { COLUMNS, byCreatedAt, columnOf, type KdsFilter } from './kds-utils';
import { KdsTicketCard } from './KdsTicketCard';

interface Props {
  /** The orders to show, already narrowed by the search and the status filter. */
  orders: Order[];
  /** How many orders are on the board before any search or filter, to tell "all caught up" from "nothing matches". */
  activeTotal: number;
  filter: KdsFilter;
  busyIds: ReadonlySet<string>;
  onAdvance: (order: Order) => void;
  onOpen: (order: Order) => void;
  onClearFilters: () => void;
}

/**
 * The live board. One list on a phone, two columns on a tablet, and from 1200px a Kanban of New, In progress and Ready.
 * Within any list the tickets are ordered by when they were placed and by nothing else, so a ticket never moves while a cook
 * is reaching for it; it only changes place when its own status moves it to another column.
 */
export function KdsBoard({ orders, activeTotal, filter, busyIds, onAdvance, onOpen, onClearFilters }: Props) {
  const { t, number } = useLocale();
  const sizeClass = useWindowSizeClass();
  const kanban = sizeClass === 'large' || sizeClass === 'xlarge';

  const sorted = React.useMemo(() => [...orders].sort(byCreatedAt), [orders]);
  const card = (order: Order) => <KdsTicketCard order={order} busy={busyIds.has(order.id)} onAdvance={onAdvance} onOpen={onOpen} />;

  if (activeTotal === 0) {
    return (
      <section className="flex flex-col items-start gap-2 py-10" data-testid="kds-empty">
        <EntIcon name="task_alt" size={48} color="var(--md-sys-color-on-surface-variant)" />
        <h2 className="m-0 text-m3-headline-small">{t('kds.board.emptyTitle')}</h2>
        <p className="m-0 max-w-prose text-m3-body-large text-on-surface-variant">{t('kds.board.emptyBody')}</p>
      </section>
    );
  }

  if (sorted.length === 0) {
    return (
      <section className="flex flex-col items-start gap-3 py-10" data-testid="kds-no-match">
        <h2 className="m-0 text-m3-headline-small">{t('kds.board.noMatchTitle')}</h2>
        <p className="m-0 max-w-prose text-m3-body-large text-on-surface-variant">{t('kds.board.noMatchBody')}</p>
        <EntButton variant="tonal" onClick={onClearFilters} sx={{ minHeight: (theme: any) => theme.spacing(11) }}>
          {t('kds.board.clearFilters')}
        </EntButton>
      </section>
    );
  }

  if (!kanban) {
    return (
      <ul className="m-0 grid list-none grid-cols-1 items-start gap-4 p-0 m3-medium:grid-cols-2" data-testid="kds-board" data-layout="list">
        {sorted.map((order) => (
          <li key={order.id} className="min-w-0">
            {card(order)}
          </li>
        ))}
      </ul>
    );
  }

  // The filter hides the columns it excludes, so the ones left share the width.
  const columns = COLUMNS.filter((c) => filter === 'all' || c.key === filter);
  return (
    <div className={`grid items-start gap-4 ${columns.length === 3 ? 'grid-cols-3' : columns.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`} data-testid="kds-board" data-layout="kanban">
      {columns.map((column) => {
        const inColumn = sorted.filter((o) => columnOf(o.status) === column.key);
        const headingId = `kds-column-${column.key}-title`;
        return (
          <section key={column.key} aria-labelledby={headingId} data-testid={`kds-column-${column.key}`} className="flex min-w-0 flex-col gap-3 rounded-m3-lg bg-surface-container-low p-3">
            <h2 id={headingId} className="m-0 flex items-center gap-2 px-1 text-m3-title-medium">
              <EntIcon name={column.icon} size={24} />
              <span className="min-w-0 flex-1">{t(`kds.column.${column.key}`)}</span>
              <span className="rounded-m3-full bg-surface-container-highest px-3 py-0.5 font-mono text-m3-label-large tabular-nums" data-testid={`kds-column-${column.key}-count`}>
                {number(inColumn.length)}
              </span>
            </h2>
            {inColumn.length > 0 ? (
              <ul className="m-0 flex list-none flex-col gap-4 p-0">
                {inColumn.map((order) => (
                  <li key={order.id} className="min-w-0">
                    {card(order)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 px-1 py-4 text-m3-body-medium text-on-surface-variant">{t('kds.column.empty')}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
