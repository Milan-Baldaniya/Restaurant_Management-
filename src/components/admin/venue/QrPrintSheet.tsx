'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n';
import type { AdminTable } from '@/lib/services/types';
import { tableUrl, useQrMarkup } from './qr';
import { useTableName } from './TableQrCard';

export interface PrintRun {
  /** A new run each time, so printing the same card twice prints twice. */
  id: number;
  numbers: number[];
}

function PrintCard({ table, origin, slug, restaurantName }: { table: AdminTable; origin: string; slug: string; restaurantName: string }) {
  const { t } = useLocale();
  const nameOf = useTableName();
  const svg = useQrMarkup(tableUrl(origin, slug, table));
  return (
    <div className="print-qr-card" data-testid={`print-card-${table.number}`}>
      <p className="print-qr-restaurant">{restaurantName}</p>
      <h2 className="print-qr-title">{nameOf(table.number)}</h2>
      <div className="print-qr-code" dangerouslySetInnerHTML={{ __html: svg ?? '' }} />
      <p className="print-qr-hint">{t('adminVenue.tables.printScan')}</p>
    </div>
  );
}

/**
 * The sheet the browser prints: only the cards asked for, laid out as a plain grid. It is mounted next to the app (not inside
 * the admin frame, whose scroll box would clip it) while a print run lasts, and print.css hides everything else then.
 */
export function QrPrintSheet({ run, tables, origin, slug, restaurantName, onDone }: { run: PrintRun | null; tables: AdminTable[]; origin: string; slug: string; restaurantName: string; onDone: () => void }) {
  const { t } = useLocale();

  React.useEffect(() => {
    if (!run) return;
    document.body.setAttribute('data-print-qr', '');
    window.addEventListener('afterprint', onDone, { once: true });
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', onDone);
      document.body.removeAttribute('data-print-qr');
    };
  }, [run, onDone]);

  if (!run) return null;
  const wanted = tables.filter((table) => run.numbers.includes(table.number));
  return createPortal(
    <div className="print-qr-sheet" role="region" aria-label={t('adminVenue.tables.sheetLabel')} data-testid="print-sheet">
      {wanted.map((table) => (
        <PrintCard key={table.number} table={table} origin={origin} slug={slug} restaurantName={restaurantName} />
      ))}
    </div>,
    document.body,
  );
}
