'use client';

import * as React from 'react';
import { EntButton, EntDialog } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { FormAlert } from './FormAlert';
import { px44 } from './catalog-utils';

/**
 * Asks before something is deleted for good. The title names the thing, the body says what else goes with it, and Cancel comes
 * before the destructive button, so Tab reaches it first.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  onConfirm,
  onCancel,
  busy = false,
  error,
}: {
  open: boolean;
  title: string;
  body: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  error?: string | null;
}) {
  const { t } = useLocale();
  return (
    <EntDialog
      open={open}
      destructive
      title={title}
      onClose={onCancel}
      data-testid="confirm-dialog"
      actions={
        <>
          <EntButton variant="text" onClick={onCancel} sx={{ minHeight: px44 }} data-testid="confirm-cancel">
            {t('adminCatalog.shared.cancel')}
          </EntButton>
          <EntButton variant="text" icon="delete" loading={busy} onClick={onConfirm} sx={{ minHeight: px44, color: 'error.main' }} data-testid="confirm-delete">
            {t('adminCatalog.shared.delete')}
          </EntButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-m3-body-medium">{body}</p>
        {error ? <FormAlert>{error}</FormAlert> : null}
      </div>
    </EntDialog>
  );
}
