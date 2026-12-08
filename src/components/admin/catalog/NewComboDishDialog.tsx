'use client';

import * as React from 'react';
import { EntButton, EntSegmentedButtons, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALE_META, resolveLocalizedText, useLocale, type Locale, type MessageKey } from '@/i18n';
import type { Dietary, MenuCategory, MenuItem } from '@/lib/services';
import { AppSelect } from '@/components/ui/AppSelect';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { MAX_PRICE, SEGMENTS_WRAP, emptyTexts, hasAnyText, localizedOf, parseAmount, px44, saveErrorKey, type Texts } from './catalog-utils';

type DietChoice = Dietary | 'none';
const OTHER_LANGUAGES: Exclude<Locale, 'en'>[] = ['hi', 'gu'];

/**
 * "Create a new dish" from inside the combo picker: the few things a simple solo dish needs (name, price, category, veg / non-veg / egg, whether it shows on the menu).
 * It is an ordinary dish, saved through the same service as any other; a photo, a description and the rest can be added later from the menu. A refusal from the service is
 * explained in words and what was typed stays.
 */
export function NewComboDishDialog({
  open,
  categories,
  defaultCategoryId,
  autoTranslate,
  onClose,
  onCreate,
}: {
  open: boolean;
  categories: MenuCategory[];
  defaultCategoryId: string;
  autoTranslate: boolean;
  onClose: () => void;
  /** Saves the dish. Rejects when the service refuses, so the form can say so and keep what was typed. */
  onCreate: (dish: MenuItem) => Promise<void>;
}) {
  const { t, locale, number } = useLocale();
  const [names, setNames] = React.useState<Texts>(emptyTexts);
  const [price, setPrice] = React.useState('');
  const [categoryId, setCategoryId] = React.useState(defaultCategoryId);
  const [dietary, setDietary] = React.useState<DietChoice>('none');
  const [listed, setListed] = React.useState(true);
  const [languages, setLanguages] = React.useState(false);
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState<MessageKey | null>(null);

  const priceValue = parseAmount(price);
  const problems = {
    name: autoTranslate ? !hasAnyText(names) : !names.en.trim(),
    price: priceValue === null || priceValue <= 0 || priceValue > MAX_PRICE,
    category: !categories.some((c) => c.id === categoryId),
  };
  const priceText: MessageKey = priceValue !== null && priceValue > MAX_PRICE ? 'adminCatalog.dish.priceTooHigh' : 'adminCatalog.dish.priceInvalid';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // This dialog is drawn on top of the dish form, in React's tree beneath it: without this, its submit would reach the dish form's own submit as well.
    e.stopPropagation();
    if (saving) return;
    setAttempted(true);
    setFailed(null);
    if (problems.name || problems.price || problems.category) {
      // The first field to fix gets the keyboard.
      const first = problems.name ? 'combo-new-name' : problems.price ? 'combo-new-price' : 'combo-new-category';
      document.getElementById(first)?.focus();
      return;
    }
    setSaving(true);
    try {
      await onCreate({
        id: '',
        categoryId,
        name: localizedOf(names),
        description: {},
        price: priceValue as number,
        options: [],
        badges: [],
        imageUrl: null,
        dietary: dietary === 'none' ? null : dietary,
        spiceLevel: null,
        prepMinutes: null,
        isAvailable: true,
        isListed: listed,
        isPopular: false,
      });
    } catch (error) {
      setFailed(saveErrorKey(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <CatalogDialog
      open={open}
      title={t('adminCatalog.combo.newTitle')}
      onClose={onClose}
      data-testid="combo-new-dish"
      actions={
        <>
          <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="combo-new-cancel">
            {t('adminCatalog.shared.cancel')}
          </EntButton>
          <EntButton type="submit" form="combo-new-dish-form" loading={saving} sx={{ minHeight: px44 }} data-testid="combo-new-save">
            {t('adminCatalog.combo.newSave')}
          </EntButton>
        </>
      }
    >
      <form id="combo-new-dish-form" noValidate onSubmit={submit} className="flex flex-col gap-5 pt-2 text-on-surface">
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.combo.newIntro')}</p>
        {attempted && (problems.name || problems.price || problems.category) ? <FormAlert>{t('adminCatalog.shared.formError')}</FormAlert> : null}
        {failed ? <FormAlert>{t(failed)}</FormAlert> : null}

        <EntTextField
          id="combo-new-name"
          name="combo-new-name"
          label={t('adminCatalog.dish.name')}
          required={autoTranslate ? !hasAnyText(names) : true}
          value={names.en}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNames((n) => ({ ...n, en: e.target.value }))}
          error={attempted && problems.name}
          errorText={attempted && problems.name ? t(autoTranslate ? 'adminCatalog.dish.nameRequiredAny' : 'adminCatalog.dish.nameRequired') : undefined}
          autoFocus
          slotProps={{ htmlInput: { maxLength: 80, autoComplete: 'off' } }}
        />
        <div>
          <EntButton
            variant="text"
            icon={languages ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
            aria-expanded={languages}
            aria-controls="combo-new-languages"
            onClick={() => setLanguages((open) => !open)}
            sx={{ minHeight: px44, height: 'auto', whiteSpace: 'normal', textAlign: 'start', lineHeight: 1.4, py: 1 }}
            data-testid="combo-new-languages-toggle"
          >
            {t('adminCatalog.options.otherLanguages')}
          </EntButton>
        </div>
        {languages ? (
          <div id="combo-new-languages" className="grid gap-3 m3-medium:grid-cols-2">
            {OTHER_LANGUAGES.map((l) => (
              <div key={l} lang={l}>
                <EntTextField
                  name={`combo-new-name-${l}`}
                  label={t('adminCatalog.options.nameIn', { language: LOCALE_META[l].autonym })}
                  value={names[l]}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNames((n) => ({ ...n, [l]: e.target.value }))}
                  slotProps={{ htmlInput: { maxLength: 80, autoComplete: 'off' } }}
                />
              </div>
            ))}
          </div>
        ) : null}

        <div className="grid gap-4 m3-medium:grid-cols-2">
          <EntTextField
            id="combo-new-price"
            name="combo-new-price"
            label={t('adminCatalog.dish.price')}
            supportingText={t('adminCatalog.dish.priceHint')}
            value={price}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPrice(e.target.value)}
            error={attempted && problems.price}
            errorText={attempted && problems.price ? t(priceText, { max: number(MAX_PRICE + 0.01) }) : undefined}
            slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
          />
          <AppSelect
            id="combo-new-category"
            name="combo-new-category"
            label={t('adminCatalog.dish.category')}
            placeholder={t('adminCatalog.dish.categoryPlaceholder')}
            value={categoryId}
            onChange={setCategoryId}
            options={categories.map((c) => ({ value: c.id, label: resolveLocalizedText(c.name, locale) }))}
            errorText={attempted && problems.category ? t('adminCatalog.dish.categoryRequired') : undefined}
            data-testid="combo-new-category"
          />
        </div>

        <div className="flex flex-col gap-2">
          <p className="m-0 text-m3-title-small">{t('adminCatalog.dish.dietary')}</p>
          <EntSegmentedButtons
            label={t('adminCatalog.dish.dietary')}
            value={dietary}
            onChange={(v: DietChoice) => setDietary(v)}
            segments={[
              { value: 'none', label: t('adminCatalog.dish.dietaryNone') },
              { value: 'veg', label: t('menu.vegShort') },
              { value: 'non_veg', label: t('menu.nonVegShort') },
              { value: 'egg', label: t('menu.eggShort') },
            ]}
            sx={SEGMENTS_WRAP}
            data-testid="combo-new-diet"
          />
        </div>

        <div className="flex flex-col divide-y divide-outline-variant rounded-m3-lg border border-outline-variant px-4 py-1">
          <EntSwitch
            label={t('adminCatalog.dish.listed')}
            supportingText={t('adminCatalog.combo.newListedHint')}
            checked={listed}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setListed(e.target.checked)}
            data-testid="combo-new-listed"
          />
        </div>
      </form>
    </CatalogDialog>
  );
}
