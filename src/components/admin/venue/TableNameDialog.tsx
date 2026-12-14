'use client';

import * as React from 'react';
import { EntButton, EntTextField } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { AdminTable } from '@/lib/services/types';
import { CatalogDialog } from '../catalog/CatalogDialog';
import { tableUrl } from './qr';
import { MAX_LABEL_LENGTH, standeeLabel, standeeSvg, type StandeeVenue } from './standee';
import { useTableName } from './TableQrCard';

const px44 = (theme: any) => theme.spacing(11);

/**
 * Changes the name printed on a table's standee ("TABLE NO.03" by default; "GARDEN 2", "FAMILY ROOM" or anything up to 24 characters). The standee beside the field
 * shows the name as it will print. An empty name puts the default back. The table's number and its QR link do not change.
 */
export function TableNameDialog({
  table,
  origin,
  slug,
  venue,
  onClose,
  onSave,
}: {
  table: AdminTable;
  origin: string;
  slug: string;
  venue?: StandeeVenue;
  onClose: () => void;
  onSave: (label: string) => void | Promise<void>;
}) {
  const { t } = useLocale();
  const nameOf = useTableName();
  const [value, setValue] = React.useState(table.label ?? '');
  const [saving, setSaving] = React.useState(false);
  const url = tableUrl(origin, slug, table);
  const markup = React.useMemo(() => standeeSvg({ url, label: standeeLabel({ number: table.number, label: value }), venue }), [url, table.number, value, venue]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave(value.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <CatalogDialog
      open
      title={t('adminVenue.tables.nameTitle', { name: nameOf(table.number) })}
      onClose={onClose}
      data-testid="name-dialog"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }}>
            {t('adminVenue.shared.cancel')}
          </EntButton>
          <EntButton type="submit" form="table-name-form" loading={saving} sx={{ minHeight: px44 }} data-testid="name-save">
            {t('adminVenue.tables.nameSave')}
          </EntButton>
        </>
      }
    >
      <form id="table-name-form" noValidate onSubmit={submit} className="flex flex-col items-center gap-4 pt-2 text-on-surface">
        <div
          aria-hidden="true"
          data-testid="name-preview"
          className="aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-m3-md border border-outline-variant [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: markup }}
        />
        <div className="w-full">
          <EntTextField
            id="table-name-field"
            name="label"
            label={t('adminVenue.tables.nameField')}
            value={value}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
            supportingText={t('adminVenue.tables.nameHelp', { default: standeeLabel({ number: table.number }) })}
            autoFocus
            slotProps={{ htmlInput: { maxLength: MAX_LABEL_LENGTH, autoComplete: 'off' } }}
          />
        </div>
      </form>
    </CatalogDialog>
  );
}
