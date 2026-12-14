'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntSwitch } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { AdminTable } from '@/lib/services/types';
import { tableUrl } from './qr';
import { standeeLabel, standeeSvg, type StandeeVenue } from './standee';

const px44 = (theme: any) => theme.spacing(11);
const action = { minHeight: px44, flexGrow: 1 };

export function useTableName() {
  const { t } = useLocale();
  return (n: number) => (n === 0 ? t('adminVenue.tables.parcel') : t('adminVenue.tables.name', { n }));
}

/**
 * One table's standee: the printable 4 x 6 inch QR card (the same design for every table, in every theme: it is paper, not screen), the link it
 * opens, whether the table takes orders, and what to do with it (change the name on it, download, print, replace its secret). A table that is
 * switched off says so and keeps its standee visible.
 */
export function TableQrCard({
  table,
  origin,
  slug,
  venue,
  onActiveChange,
  onEditName,
  onDownload,
  onPrint,
  onRotate,
  onDelete,
}: {
  table: AdminTable;
  origin: string;
  slug: string;
  /** The restaurant shown after "restonu x" on the card. */
  venue?: StandeeVenue;
  onActiveChange: (number: number, isActive: boolean) => void;
  onEditName: (number: number) => void;
  onDownload: (number: number, kind: 'svg' | 'png') => void;
  onPrint: (number: number) => void;
  onRotate: (number: number) => void;
  onDelete: (number: number) => void;
}) {
  const { t, date, time } = useLocale();
  const nameOf = useTableName();
  const name = nameOf(table.number);
  const url = tableUrl(origin, slug, table);
  const label = standeeLabel(table);
  const markup = React.useMemo(() => standeeSvg({ url, label, venue }), [url, label, venue]);
  const titleId = `table-${table.number}-title`;

  return (
    <article
      aria-labelledby={titleId}
      data-testid={`table-card-${table.number}`}
      data-active={table.isActive}
      className={`flex min-w-0 flex-col gap-4 rounded-m3-lg border border-outline-variant p-4 ${table.isActive ? 'bg-surface-container-low' : 'bg-surface-container'}`}
    >
      <div className="flex min-h-8 items-start justify-between gap-3">
        <h3 id={titleId} className="m-0 text-m3-title-large">
          {name}
        </h3>
        {table.isActive ? null : (
          <span data-testid="off-badge" className="inline-flex items-center gap-1 rounded-m3-sm bg-surface-container-highest px-2 py-1 text-m3-label-medium text-on-surface">
            <EntIcon name="block" size={18} />
            {t('adminVenue.tables.off')}
          </span>
        )}
      </div>

      <div
        role="img"
        aria-label={t('adminVenue.tables.qrLabel', { name })}
        data-testid="qr"
        className="mx-auto aspect-[2/3] w-full max-w-60 overflow-hidden rounded-m3-md border border-outline-variant [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: markup }}
      />

      <div className="flex flex-col gap-1">
        <p data-testid="qr-url" className="m-0 break-all text-m3-body-small text-on-surface-variant">
          {url}
        </p>
        <p className="m-0 text-m3-body-small text-on-surface-variant" data-testid="qr-rotated">
          {t('adminVenue.tables.rotatedAt', { date: `${date(table.qrRotatedAt)}, ${time(table.qrRotatedAt)}` })}
        </p>
        {table.isActive ? null : <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminVenue.tables.offNote')}</p>}
      </div>

      <EntSwitch label={t('adminVenue.tables.active')} checked={table.isActive} onChange={(e) => onActiveChange(table.number, e.target.checked)} />

      <div className="flex flex-wrap gap-2">
        <EntButton variant="outlined" icon="edit" onClick={() => onEditName(table.number)} aria-label={t('adminVenue.tables.editNameLabel', { name })} sx={action} data-testid="edit-name">
          {t('adminVenue.tables.editName')}
        </EntButton>
        <EntButton variant="outlined" icon="download" onClick={() => onDownload(table.number, 'svg')} aria-label={t('adminVenue.tables.svgLabel', { name })} sx={action}>
          {t('adminVenue.tables.svg')}
        </EntButton>
        <EntButton variant="outlined" icon="download" onClick={() => onDownload(table.number, 'png')} aria-label={t('adminVenue.tables.pngLabel', { name })} sx={action}>
          {t('adminVenue.tables.png')}
        </EntButton>
        <EntButton variant="outlined" icon="print" onClick={() => onPrint(table.number)} aria-label={t('adminVenue.tables.printLabel', { name })} sx={action}>
          {t('adminVenue.tables.print')}
        </EntButton>
        <EntButton variant="outlined" icon="autorenew" onClick={() => onRotate(table.number)} aria-label={t('adminVenue.tables.rotateLabel', { name })} sx={action} data-testid="rotate">
          {t('adminVenue.tables.rotate')}
        </EntButton>
        {table.number > 0 ? (
          <EntButton variant="outlined" icon="delete" onClick={() => onDelete(table.number)} aria-label={t('adminVenue.tables.deleteLabel', { name })} sx={action} data-testid="delete-table">
            {t('adminVenue.tables.delete')}
          </EntButton>
        ) : null}
      </div>
    </article>
  );
}
