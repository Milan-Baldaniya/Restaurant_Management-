'use client';

import * as React from 'react';
import { EntButton, EntDialog } from '@/design-system/ent';
import { useLocale, type Locale } from '@/i18n';
import { joinNames, px44 } from './catalog-utils';

/** A dish that cannot be deleted yet, and the names of the combos that still use it. */
export interface BlockedPart {
  dish: string;
  combos: string[];
}

/**
 * Said instead of the "Delete?" question when a dish (or a category, or a selection) holds dishes that combos still use: the rows stay as they are, and each dish is named
 * with the combos that use it, so the owner knows where to take it out first. Nothing here deletes anything.
 */
export function DeleteBlockedDialog({
  open,
  title,
  body,
  parts,
  locale,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  parts: BlockedPart[];
  locale: Locale;
  onClose: () => void;
}) {
  const { t } = useLocale();
  return (
    <EntDialog
      open={open}
      title={title}
      onClose={onClose}
      data-testid="delete-blocked"
      actions={
        <EntButton onClick={onClose} sx={{ minHeight: px44 }} data-testid="delete-blocked-close">
          {t('adminCatalog.shared.close')}
        </EntButton>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="m-0 text-m3-body-medium">{body}</p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="delete-blocked-list">
          {parts.map((part, i) => (
            <li key={`${part.dish}-${i}`} className="rounded-m3-md bg-surface-container-low px-3 py-2 text-m3-body-medium">
              {t('adminCatalog.combo.blockedLine', { dish: part.dish, combos: joinNames(part.combos, locale) })}
            </li>
          ))}
        </ul>
      </div>
    </EntDialog>
  );
}
