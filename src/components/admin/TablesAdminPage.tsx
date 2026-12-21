'use client';

import * as React from 'react';
import { EntButton, EntDialog } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { AdminTable } from '@/lib/services/types';
import { AdminPage } from './AdminPage';
import { PageState } from './venue/PageState';
import { QrPrintSheet, type PrintRun } from './venue/QrPrintSheet';
import { TableNameDialog } from './venue/TableNameDialog';
import { TableQrCard, useTableName } from './venue/TableQrCard';
import { VenueToast } from './venue/VenueToast';
import { saveFile, tableFilename, tableUrl } from './venue/qr';
import { standeeLabel } from './venue/standee';
import { standeeFileMarkup, standeePngBlob, standeeSvgBlob } from './venue/standeeFiles';
import { useResource, useVenue } from './venue/useVenue';
import { useVenueLogo } from './venue/venueLogo';
import { changeErrorText } from './venue/venueErrors';

const px44 = (theme: any) => theme.spacing(11);

/** Tables first, in order, and the parcel counter after them. */
const display = (tables: AdminTable[]) => [...tables.filter((t) => t.number > 0), ...tables.filter((t) => t.number === 0)];

/**
 * A QR standee (the 4 x 6 inch card, one design for every restaurant) for every table and the parcel counter. Each can be given its own name on the card,
 * downloaded, printed or given a new secret, and a table can be switched off so guests who scan it are told it is not taking orders.
 */
export function TablesAdminPage() {
  const { t } = useLocale();
  const nameOf = useTableName();
  const { restaurant, admin } = useVenue();
  const { data, failed, reload, set } = useResource<AdminTable[]>(() => admin.tables.list(restaurant));
  // The header of every standee reads "restonu x <this restaurant>": its logo when that is a wide mark, otherwise its name.
  const venueLogo = useVenueLogo(restaurant.logoUrl);
  const venue = React.useMemo(() => ({ name: restaurant.name, logo: venueLogo }), [restaurant.name, venueLogo]);
  const [origin, setOrigin] = React.useState('');
  const [toast, setToast] = React.useState<string | null>(null);
  const [rotating, setRotating] = React.useState<number | null>(null);
  const [deleting, setDeleting] = React.useState<number | null>(null);
  const [editing, setEditing] = React.useState<number | null>(null);
  const [printRun, setPrintRun] = React.useState<PrintRun | null>(null);
  const closeToast = React.useCallback(() => setToast(null), []);
  const endPrint = React.useCallback(() => setPrintRun(null), []);

  React.useEffect(() => setOrigin(window.location.origin), []);

  if (!data || !origin) {
    return (
      <AdminPage>
        <PageState failed={failed} onRetry={reload} />
      </AdminPage>
    );
  }

  const tables = display(data);
  const find = (number: number) => data.find((table) => table.number === number)!;

  // A change the server refuses (no permission, a dropped connection) says so, and leaves the screen as it was.
  const attempt = async (change: () => Promise<void>) => {
    try {
      await change();
    } catch (error) {
      setToast(changeErrorText(t, error));
    }
  };

  const addTable = () =>
    attempt(async () => {
      const next = await admin.tables.add(restaurant);
      const added = Math.max(...next.map((table) => table.number));
      set(next);
      setToast(t('adminVenue.tables.addedToast', { name: nameOf(added) }));
      window.requestAnimationFrame(() => document.querySelector(`[data-testid="table-card-${added}"]`)?.scrollIntoView({ block: 'nearest' }));
    });

  const setActive = (number: number, isActive: boolean) =>
    attempt(async () => {
      set(await admin.tables.setActive(restaurant, number, isActive));
      setToast(t(isActive ? 'adminVenue.tables.onToast' : 'adminVenue.tables.offToast', { name: nameOf(number) }));
    });

  const download = async (number: number, kind: 'svg' | 'png') => {
    try {
      const table = find(number);
      const markup = await standeeFileMarkup(tableUrl(origin, restaurant.slug, table), standeeLabel(table), { name: restaurant.name, logoUrl: restaurant.logoUrl });
      saveFile(kind === 'svg' ? standeeSvgBlob(markup) : await standeePngBlob(markup), tableFilename(restaurant.slug, number, kind));
    } catch {
      setToast(t('adminVenue.tables.downloadFailed'));
    }
  };

  const saveName = async (label: string) => {
    if (editing === null) return;
    const number = editing;
    setEditing(null);
    await attempt(async () => {
      set(await admin.tables.setLabel(restaurant, number, label));
      setToast(t('adminVenue.tables.nameSavedToast', { name: nameOf(number) }));
    });
  };

  const confirmRotate = async () => {
    if (rotating === null) return;
    const number = rotating;
    setRotating(null);
    await attempt(async () => {
      set(await admin.tables.rotate(restaurant, number));
      setToast(t('adminVenue.tables.rotatedToast', { name: nameOf(number) }));
    });
  };

  const confirmDelete = async () => {
    if (deleting === null) return;
    const number = deleting;
    setDeleting(null);
    await attempt(async () => {
      set(await admin.tables.delete(restaurant, number));
      setToast(t('adminVenue.tables.deletedToast', { name: nameOf(number) }));
    });
  };

  return (
    <AdminPage
      description={t('adminVenue.tables.description')}
      actions={
        <>
          {tables.length > 0 ? (
            <EntButton variant="outlined" icon="print" onClick={() => setPrintRun({ id: Date.now(), numbers: tables.map((table) => table.number) })} sx={{ minHeight: px44 }} data-testid="print-all">
              {t('adminVenue.tables.printAll')}
            </EntButton>
          ) : null}
          <EntButton variant="tonal" icon="add" onClick={() => void addTable()} sx={{ minHeight: px44 }} data-testid="add-table">
            {t('adminVenue.tables.add')}
          </EntButton>
        </>
      }
    >
      {tables.length === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-6" data-testid="tables-empty">
          <h2 className="m-0 text-m3-title-large">{t('adminVenue.tables.emptyTitle')}</h2>
          <p className="m-0 max-w-xl text-m3-body-large text-on-surface-variant">{t('adminVenue.tables.emptyBody')}</p>
          <EntButton icon="add" onClick={() => void addTable()} sx={{ minHeight: px44 }} data-testid="empty-add-table">
            {t('adminVenue.tables.add')}
          </EntButton>
        </section>
      ) : null}

      <ul aria-label={t('adminVenue.tables.listLabel')} className="m-0 grid list-none grid-cols-1 gap-4 p-0 m3-medium:grid-cols-2 m3-large:grid-cols-3" data-testid="table-grid">
        {tables.map((table) => (
          <li key={table.number} className="flex min-w-0 flex-col">
            <TableQrCard
              table={table}
              origin={origin}
              slug={restaurant.slug}
              venue={venue}
              onActiveChange={(n, on) => void setActive(n, on)}
              onEditName={setEditing}
              onDownload={(n, kind) => void download(n, kind)}
              onPrint={(n) => setPrintRun({ id: Date.now(), numbers: [n] })}
              onRotate={setRotating}
              onDelete={setDeleting}
            />
          </li>
        ))}
      </ul>

      {editing !== null ? <TableNameDialog key={editing} table={find(editing)} origin={origin} slug={restaurant.slug} venue={venue} onClose={() => setEditing(null)} onSave={saveName} /> : null}

      <EntDialog
        open={rotating !== null}
        destructive
        icon="autorenew"
        title={t('adminVenue.tables.rotateTitle', { name: rotating === null ? '' : nameOf(rotating) })}
        onClose={() => setRotating(null)}
        actions={
          <>
            <EntButton variant="text" onClick={() => setRotating(null)} sx={{ minHeight: px44 }}>
              {t('adminVenue.shared.cancel')}
            </EntButton>
            <EntButton variant="text" onClick={() => void confirmRotate()} sx={{ minHeight: px44 }} data-testid="rotate-confirm">
              {t('adminVenue.tables.rotateConfirm')}
            </EntButton>
          </>
        }
      >
        {t('adminVenue.tables.rotateBody')}
      </EntDialog>

      <EntDialog
        open={deleting !== null}
        destructive
        icon="delete"
        title={t('adminVenue.tables.deleteTitle', { name: deleting === null ? '' : nameOf(deleting) })}
        onClose={() => setDeleting(null)}
        data-testid="delete-dialog"
        actions={
          <>
            <EntButton variant="text" onClick={() => setDeleting(null)} sx={{ minHeight: px44 }}>
              {t('adminVenue.shared.cancel')}
            </EntButton>
            <EntButton variant="text" onClick={() => void confirmDelete()} sx={{ minHeight: px44 }} data-testid="delete-confirm">
              {t('adminVenue.tables.deleteConfirm')}
            </EntButton>
          </>
        }
      >
        {t('adminVenue.tables.deleteBody', { name: deleting === null ? '' : nameOf(deleting) })}
      </EntDialog>

      <QrPrintSheet run={printRun} tables={data} origin={origin} slug={restaurant.slug} venue={venue} onDone={endPrint} />
      <VenueToast message={toast} onClose={closeToast} />
    </AdminPage>
  );
}
