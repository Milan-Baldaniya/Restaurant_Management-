'use client';

import * as React from 'react';
import { EntButton, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { dailyCsv } from '@/lib/platform/qr-scans';
import type { QrScanAnalysis } from '@/lib/platform/types';
import { BTN, Panel } from '../ui';

const INTL = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' } as const;

/** The day-by-day numbers as a table (cards on a phone), newest first, with a CSV for a spreadsheet. The same figures as the daily chart, in the order a ledger reads. */
export function ScanTable({ analysis }: { analysis: QrScanAnalysis }) {
  const { t, number, locale } = useLocale();
  const size = useWindowSizeClass();
  const rows = React.useMemo(() => [...analysis.daily].reverse(), [analysis.daily]);
  const day = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), [locale]);
  const label = (date: string) => day.format(new Date(`${date}T00:00:00Z`));

  const download = () => {
    const csv = dailyCsv(analysis.daily, [t('platform.qrScans.table.date'), t('platform.qrScans.table.scans'), t('platform.qrScans.table.visitors')]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `qr-scans-${analysis.range.from}-to-${analysis.range.to}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Panel
      title={t('platform.qrScans.table.title')}
      data-testid="qr-table-panel"
      actions={
        <EntButton variant="tonal" icon="download" onClick={download} sx={BTN} data-testid="qr-download">
          {t('platform.qrScans.table.download')}
        </EntButton>
      }
    >
      {size === 'compact' ? (
        <ul className="m-0 flex list-none flex-col p-0" data-testid="qr-table-cards">
          {rows.map((r) => (
            <li key={r.date} className="flex items-baseline justify-between gap-3 border-b border-outline-variant py-3 last:border-b-0">
              <span className="text-m3-body-large">{label(r.date)}</span>
              <span className="text-m3-body-medium tabular-nums">
                {number(r.scans)} <span className="text-on-surface-variant">{t('platform.qrScans.charts.unit')} · {number(r.visitors)} {t('platform.qrScans.table.visitors').toLowerCase()}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="max-h-[28rem] overflow-auto" data-testid="qr-table">
          <table className="w-full border-collapse text-start text-m3-body-medium">
            <thead className="sticky top-0 bg-surface-container-low">
              <tr className="border-b border-outline-variant text-start text-m3-label-large text-on-surface-variant">
                <th scope="col" className="py-2 pe-4 text-start font-medium">{t('platform.qrScans.table.date')}</th>
                <th scope="col" className="py-2 pe-4 text-end font-medium">{t('platform.qrScans.table.scans')}</th>
                <th scope="col" className="py-2 text-end font-medium">{t('platform.qrScans.table.visitors')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date} className="border-b border-outline-variant last:border-b-0">
                  <th scope="row" className="py-2 pe-4 text-start font-normal">{label(r.date)}</th>
                  <td className="py-2 pe-4 text-end tabular-nums">{number(r.scans)}</td>
                  <td className="py-2 text-end tabular-nums text-on-surface-variant">{number(r.visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
