'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type LocalizedText } from '@/i18n';
import type { MenuCategory } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { TranslationHint } from './LanguageTabs';
import { emptyTexts, hasAnyText, localizedOf, px44, textsOf, visibleStates } from './catalog-utils';

/**
 * Adds a category or renames one: a name per language, English required. Typed names stay when a save fails.
 * With `autoTranslate` on, one language is enough: the others are translated, and each says where it stands.
 */
export function CategoryEditorDialog({
  open,
  category,
  onClose,
  onSave,
  autoTranslate = false,
}: {
  open: boolean;
  /** The category being renamed, or null for a new one. */
  category: MenuCategory | null;
  onClose: () => void;
  onSave: (names: LocalizedText) => Promise<void>;
  /** Automatic translation is on for this restaurant: one language is enough, and the others are made from it. */
  autoTranslate?: boolean;
}) {
  const { t } = useLocale();
  const [saved] = React.useState(() => (category ? textsOf(category.name) : emptyTexts()));
  const [names, setNames] = React.useState(saved);
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState(false);

  // Without automatic translation English is the one that is required; with it, any one language will do.
  const missingName = autoTranslate ? !hasAnyText(names) : !names.en.trim();
  const states = autoTranslate && category ? visibleStates(category.translationState, [names], [saved]) : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setAttempted(true);
    setSaveFailed(false);
    if (missingName) return document.getElementById('category-name-en')?.focus();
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
        {autoTranslate ? (
          <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="languages-auto-note">
            <EntIcon name="info" size={20} className="mt-0.5" />
            <span>{t('adminCatalog.translation.note')}</span>
          </p>
        ) : null}
        {LOCALES.map((l) => (
          <div key={l} lang={l} className="flex flex-col gap-1">
            <EntTextField
              id={`category-name-${l}`}
              name={`name-${l}`}
              label={t('adminCatalog.category.nameIn', { language: LOCALE_META[l].autonym })}
              required={autoTranslate ? !hasAnyText(names) : l === 'en'}
              value={names[l]}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNames((n) => ({ ...n, [l]: e.target.value }))}
              error={(autoTranslate || l === 'en') && attempted && missingName}
              errorText={l === 'en' && attempted && missingName ? t(autoTranslate ? 'adminCatalog.category.nameRequiredAny' : 'adminCatalog.category.nameRequired') : undefined}
              autoFocus={l === 'en'}
              slotProps={{ htmlInput: { maxLength: 40, autoComplete: 'off' } }}
            />
            <TranslationHint state={states?.[l]} testId={`translation-state-${l}`} />
          </div>
        ))}
      </form>
    </CatalogDialog>
  );
}
