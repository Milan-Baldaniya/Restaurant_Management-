'use client';

import * as React from 'react';
import { EntButton, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type LocalizedText } from '@/i18n';
import type { MenuCategory } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { emptyTexts, localizedOf, px44, textsOf } from './catalog-utils';

/** Adds a category or renames one: a name per language, English required. Typed names stay when a save fails. */
export function CategoryEditorDialog({
  open,
  category,
  onClose,
  onSave,
}: {
  open: boolean;
  /** The category being renamed, or null for a new one. */
  category: MenuCategory | null;
  onClose: () => void;
  onSave: (names: LocalizedText) => Promise<void>;
}) {
  const { t } = useLocale();
  const [names, setNames] = React.useState(() => (category ? textsOf(category.name) : emptyTexts()));
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState(false);

  const missingEnglish = !names.en.trim();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setAttempted(true);
    setSaveFailed(false);
    if (missingEnglish) return document.getElementById('category-name-en')?.focus();
    setSaving(true);
    try {
      await onSave(localizedOf(names));
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CatalogDialog
      open={open}
      title={category ? t('adminCatalog.category.renameTitle') : t('adminCatalog.category.addTitle')}
      onClose={onClose}
      data-testid="category-editor"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="category-cancel">
            {t('adminCatalog.shared.cancel')}
          </EntButton>
          <EntButton type="submit" form="category-form" loading={saving} sx={{ minHeight: px44 }} data-testid="category-save">
            {t('adminCatalog.shared.save')}
          </EntButton>
        </>
      }
    >
      <form id="category-form" noValidate onSubmit={submit} className="flex flex-col gap-4 pt-2 text-on-surface">
        {saveFailed ? <FormAlert>{t('adminCatalog.shared.saveError')}</FormAlert> : null}
        {LOCALES.map((l) => (
          <div key={l} lang={l}>
            <EntTextField
              id={`category-name-${l}`}
              name={`name-${l}`}
              label={t('adminCatalog.category.nameIn', { language: LOCALE_META[l].autonym })}
              required={l === 'en'}
              value={names[l]}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNames((n) => ({ ...n, [l]: e.target.value }))}
              error={l === 'en' && attempted && missingEnglish}
              errorText={l === 'en' && attempted && missingEnglish ? t('adminCatalog.category.nameRequired') : undefined}
              autoFocus={l === 'en'}
              slotProps={{ htmlInput: { maxLength: 40, autoComplete: 'off' } }}
            />
          </div>
        ))}
      </form>
    </CatalogDialog>
  );
}
