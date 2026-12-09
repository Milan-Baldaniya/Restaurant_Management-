'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type LocalizedText, type MessageKey } from '@/i18n';
import { CATEGORY_ICONS, iconFromName, isCategoryIcon, type CategoryIcon } from '@/lib/menu/category-icons';
import type { MenuCategory } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { TranslationHint } from './LanguageTabs';
import { emptyTexts, hasAnyText, localizedOf, px44, textsOf, visibleStates } from './catalog-utils';

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary';

/**
 * Adds a category or renames one: a name per language, English required. Typed names stay when a save fails.
 * With `autoTranslate` on, one language is enough: the others are translated, and each says where it stands.
 * With `chooseIcon` on, the owner also picks the icon of the category's tab in the guest menu: "Automatic" (from the name) or one of the list. A choice made here is
 * handed to `onSave` as the second argument (null for Automatic); when the field was not touched, or `chooseIcon` is off, `onSave` is called with the names alone and the
 * icon stays as it is stored.
 */
export function CategoryEditorDialog({
  open,
  category,
  onClose,
  onSave,
  autoTranslate = false,
  chooseIcon = false,
}: {
  open: boolean;
  /** The category being renamed, or null for a new one. */
  category: MenuCategory | null;
  onClose: () => void;
  /** `icon`: the owner's choice (a name from CATEGORY_ICONS, or null for Automatic); not passed when the field is off or was left alone. */
  onSave: (names: LocalizedText, icon?: string | null) => Promise<void>;
  /** Automatic translation is on for this restaurant: one language is enough, and the others are made from it. */
  autoTranslate?: boolean;
  /** Show the Icon field. Off (the default), the form is names only and the icon is not mentioned to `onSave`. */
  chooseIcon?: boolean;
}) {
  const { t } = useLocale();
  const [saved] = React.useState(() => (category ? textsOf(category.name) : emptyTexts()));
  const [names, setNames] = React.useState(saved);
  const [icon, setIcon] = React.useState<CategoryIcon | null>(() => {
    const stored = category?.icon;
    return isCategoryIcon(stored) ? stored : null;
  });
  // Only an icon the owner actually chose here is handed to `onSave`: an untouched field leaves what is stored exactly as it is (even a name this version does not know).
  const [iconChosen, setIconChosen] = React.useState(false);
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
      if (chooseIcon && iconChosen) await onSave(localizedOf(names), icon);
      else await onSave(localizedOf(names));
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
        {chooseIcon ? (
          <CategoryIconField
            value={icon}
            onChange={(next) => {
              setIcon(next);
              setIconChosen(true);
            }}
            automatic={iconFromName(localizedOf(names))}
          />
        ) : null}
      </form>
    </CatalogDialog>
  );
}

/**
 * The Icon field: one radio group of "Automatic" and the 24 icons. Automatic says which icon the name gives right now (`automatic`, it follows what is typed). Each icon
 * is a 48 px button named by what it looks like; the chosen one has a filled tile, a thick border and a filled glyph, so colour is never the only cue. One tab stop for the
 * whole group; the arrow keys, Home and End move through the icons and choose the one they land on, like any radio group.
 */
function CategoryIconField({ value, onChange, automatic }: { value: CategoryIcon | null; onChange: (icon: CategoryIcon | null) => void; automatic: CategoryIcon }) {
  const { t } = useLocale();
  const labelId = React.useId();
  const hintId = React.useId();
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([]);
  const nameOf = (icon: CategoryIcon) => t(`adminCatalog.categoryIcon.names.${icon}` as MessageKey);

  const choices: (CategoryIcon | null)[] = [null, ...CATEGORY_ICONS];
  const stop = value === null ? 0 : 1 + CATEGORY_ICONS.indexOf(value);
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = choices.length - 1;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next < 0) return;
    event.preventDefault();
    buttons.current[next]?.focus();
    onChange(choices[next]);
  };

  const automaticChosen = value === null;
  return (
    <div className="flex flex-col gap-2" data-testid="category-icon-field">
      <div className="flex flex-col gap-1">
        <p id={labelId} className="m-0 text-m3-title-small">
          {t('adminCatalog.categoryIcon.label')}
        </p>
        <p id={hintId} className="m-0 text-m3-body-small text-on-surface-variant">
          {t('adminCatalog.categoryIcon.hint')}
        </p>
      </div>
      <div role="radiogroup" aria-labelledby={labelId} aria-describedby={hintId} className="flex flex-col gap-3">
        <button
          ref={(node) => {
            buttons.current[0] = node;
          }}
          type="button"
          role="radio"
          aria-checked={automaticChosen}
          tabIndex={stop === 0 ? 0 : -1}
          onClick={() => onChange(null)}
          onKeyDown={(event) => onKeyDown(event, 0)}
          data-testid="category-icon-auto"
          className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-m3-lg border-2 px-3 py-2 text-start ${FOCUS} ${
            automaticChosen ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container-high'
          }`}
        >
          <span data-testid="category-icon-auto-preview" data-icon={automatic} className="flex shrink-0">
            <EntIcon name={automatic} size={24} fill={automaticChosen ? 1 : 0} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-m3-label-large">{t('adminCatalog.categoryIcon.automatic')}</span>
            <span className={`break-words text-m3-body-small ${automaticChosen ? 'text-on-primary-container' : 'text-on-surface-variant'}`}>
              {t('adminCatalog.categoryIcon.automaticFrom', { icon: nameOf(automatic) })}
            </span>
          </span>
        </button>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] justify-items-center gap-2" data-testid="category-icon-grid">
          {CATEGORY_ICONS.map((name, i) => {
            const index = i + 1;
            const chosen = value === name;
            const label = nameOf(name);
            return (
              <button
                key={name}
                ref={(node) => {
                  buttons.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={chosen}
                aria-label={label}
                title={label}
                tabIndex={stop === index ? 0 : -1}
                onClick={() => onChange(name)}
                onKeyDown={(event) => onKeyDown(event, index)}
                data-testid={`category-icon-${name}`}
                className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-m3-lg border-2 ${FOCUS} ${
                  chosen ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <EntIcon name={name} size={24} fill={chosen ? 1 : 0} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
