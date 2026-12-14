'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/i18n';
import type { AdminTable } from '@/lib/services/types';
import { tableUrl } from './qr';
import { standeeLabel, standeeSvg, type StandeeVenue } from './standee';

export interface PrintRun {
  /** A new run each time, so printing the same card twice prints twice. */
  id: number;
  numbers: number[];
}

/** One standee, 4 x 6 inches: the whole card is the picture (print.css sets the page and the card to that size). */
function PrintCard({ table, origin, slug, venue }: { table: AdminTable; origin: string; slug: string; venue?: StandeeVenue }) {
  const url = tableUrl(origin, slug, table);
  const label = standeeLabel(table);
  const markup = React.useMemo(() => standeeSvg({ url, label, venue }), [url, label, venue]);
  return <div className="print-qr-card" data-testid={`print-card-${table.number}`} data-label={label} dangerouslySetInnerHTML={{ __html: markup }} />;
}

/**
 * The pages the browser prints: only the standees asked for, one per 4 x 6 inch page. It is mounted next to the app (not inside the admin frame, whose
 * scroll box would clip it) while a print run lasts, and print.css hides everything else then.
 */
export function QrPrintSheet({ run, tables, origin, slug, venue, onDone }: { run: PrintRun | null; tables: AdminTable[]; origin: string; slug: string; venue?: StandeeVenue; onDone: () => void }) {
  const { t } = useLocale();

  React.useEffect(() => {
    if (!run) return;
    document.body.setAttribute('data-print-qr', '');
    window.addEventListener('afterprint', onDone, { once: true });
    // Print once the logo and the two fonts of the cards are ready, or the first page would come out with fallback letters.
    let cancelled = false;
    void Promise.all([document.fonts.load("700 100px 'Standee Oswald'"), document.fonts.load("500 50px 'Standee Montserrat'"), document.fonts.load("800 100px 'Standee Baloo'", 'ભૂખ'), document.fonts.load("500 50px 'Standee Baloo'", 'સ્કેન')]).catch(() => undefined).then(() => {
      if (!cancelled) window.requestAnimationFrame(() => window.print());
    });
    return () => {
      cancelled = true;
      window.removeEventListener('afterprint', onDone);
      document.body.removeAttribute('data-print-qr');
    };
  }, [run, onDone]);

  if (!run) return null;
  const wanted = tables.filter((table) => run.numbers.includes(table.number));
  return createPortal(
    <div className="print-qr-sheet" role="region" aria-label={t('adminVenue.tables.sheetLabel')} data-testid="print-sheet">
      {wanted.map((table) => (
        <PrintCard key={table.number} table={table} origin={origin} slug={slug} venue={venue} />
      ))}
    </div>,
    document.body,
  );
}
