'use client';

import * as React from 'react';
import { EntButton, EntIcon, EntSegmentedButtons, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALES, LOCALE_META, resolveLocalizedText, useLocale, type Locale, type LocalizedText, type MessageKey } from '@/i18n';
import { isLibraryImage } from '@/lib/food-library/library-image';
import { comboFromGroups, comboProblems, groupsFromCombo, splitGroups, wholeDishProblems, type ComboGroupDraft } from '@/lib/menu/combo-draft';
import { combosUsing, linkedItemIds } from '@/lib/menu/links';
import { draftFromGroups, groupsFromDraft, takenIds, type GroupDraft } from '@/lib/menu/option-draft';
import type { Dietary, DishBadge, ItemOptionGroup, MenuCategory, MenuItem } from '@/lib/services';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { AppSelect } from '@/components/ui/AppSelect';
import { FileUploadDropzone } from '@/components/ui/FileUploadDropzone';
import { CatalogDialog } from './CatalogDialog';
import { CategoryEditorDialog } from './CategoryEditorDialog';
import { CopyOptionsDialog } from './CopyOptionsDialog';
import { DishComboSection } from './DishComboSection';
import { DishOptionsSection } from './DishOptionsSection';
import { DishTagsSection } from './DishTagsSection';
import { FoodLibraryPicker } from './FoodLibraryPicker';
import { FormAlert } from './FormAlert';
import { LanguageTabs } from './LanguageTabs';
import { MAX_PRICE, amountText, emptyTexts, hasAnyText, localizedOf, parseAmount, parsePrepMinutes, px44, saveErrorKey, textsOf, visibleStates, type TabStatus, type Texts } from './catalog-utils';

type DietChoice = Dietary | 'none';
/** 'none' is "not said"; the rest are the stored levels, 0 (mild) to 3 (extra hot). */
type SpiceChoice = 'none' | '0' | '1' | '2' | '3';

interface Draft {
  names: Texts;
  descriptions: Texts;
  price: string;
  categoryId: string;
  dietary: DietChoice;
  spice: SpiceChoice;
  prep: string;
  isAvailable: boolean;
  /** "Show on the menu": off keeps the dish off the guest menu (it can still be part of a combo). */
  isListed: boolean;
  isPopular: boolean;
  imageUrl: string | null;
  /** The sizes and extras as text boxes (see src/lib/menu/option-draft.ts). */
  options: GroupDraft[];
  /** The combo's parts: groups of dishes picked from the menu (see src/lib/menu/combo-draft.ts). */
  combo: ComboGroupDraft[];
  badges: DishBadge[];
}

interface Problems {
  name?: MessageKey;
  price?: MessageKey;
  category?: MessageKey;
  prep?: MessageKey;
  /** Something in the sizes and extras is wrong; the section says what. */
  options?: boolean;
  /** Something in the combo is wrong; the section says what. */
  combo?: boolean;
}

type Field = keyof Problems;

const FIELD_ORDER: Field[] = ['name', 'price', 'category', 'prep', 'options', 'combo'];
const FIELD_ID: Record<Field, string> = { name: 'dish-name', price: 'dish-price', category: 'dish-category', prep: 'dish-prep', options: 'dish-options', combo: 'dish-combo' };
const DIET_NAME: Record<Dietary, 'dietary.veg' | 'dietary.nonVeg' | 'dietary.egg'> = { veg: 'dietary.veg', non_veg: 'dietary.nonVeg', egg: 'dietary.egg' };

/** Segmented buttons sized to the 44px floor, wrapping their words rather than overflowing in a longer language. */
const SEGMENTS_SX = { width: '100%', height: 'auto', '& .MuiToggleButton-root.MuiToggleButton-root': { flex: '1 1 auto', height: 'auto', minHeight: px44, minWidth: 0, whiteSpace: 'normal', lineHeight: 1.5 } };

function draftOf(item: MenuItem | null, categoryId: string): Draft {
  if (!item) {
    return { names: emptyTexts(), descriptions: emptyTexts(), price: '', categoryId, dietary: 'none', spice: 'none', prep: '', isAvailable: true, isListed: true, isPopular: false, imageUrl: null, options: [], combo: [], badges: [] };
  }
  // A dish saved before options existed may not carry the fields at all; a combo's groups (those with a linked dish) are kept apart from the typed ones.
  const { typed, combo } = splitGroups(item.options ?? []);
  return {
    names: textsOf(item.name),
    descriptions: textsOf(item.description),
    price: item.price > 0 ? amountText(item.price) : '',
    categoryId: item.categoryId,
    dietary: item.dietary ?? 'none',
    spice: item.spiceLevel === null || item.spiceLevel === undefined ? 'none' : (String(item.spiceLevel) as SpiceChoice),
    prep: item.prepMinutes ? String(item.prepMinutes) : '',
    isAvailable: item.isAvailable,
    isListed: item.isListed !== false,
    isPopular: item.isPopular,
    imageUrl: item.imageUrl,
    options: draftFromGroups(typed, item.price),
    combo: comboFromGroups(combo),
    badges: [...(item.badges ?? [])],
  };
}

/** `sized`: the dish has a size group, so its price is the cheapest size and the price field is not checked. */
function problemsOf(draft: Draft, categories: MenuCategory[], auto: boolean, sized: boolean, optionProblems: number, comboProblemCount: number): Problems {
  const found: Problems = {};
  // With automatic translation any one language is enough (the others are made from it); without it English is the one that is required.
  if (auto ? !hasAnyText(draft.names) : !draft.names.en.trim()) found.name = auto ? 'adminCatalog.dish.nameRequiredAny' : 'adminCatalog.dish.nameRequired';
  if (!sized) {
    const price = parseAmount(draft.price);
    if (price === null || price <= 0) found.price = 'adminCatalog.dish.priceInvalid';
    else if (price > MAX_PRICE) found.price = 'adminCatalog.dish.priceTooHigh';
  }
  if (!categories.some((c) => c.id === draft.categoryId)) found.category = 'adminCatalog.dish.categoryRequired';
  if (draft.prep.trim() && parsePrepMinutes(draft.prep) === null) found.prep = 'adminCatalog.dish.prepInvalid';
  if (optionProblems > 0) found.options = true;
  if (comboProblemCount > 0) found.combo = true;
  return found;
}

/**
 * The dish form, in a modal dialog (a full-screen one on a phone), in four parts: the basics (names, price, category, markers),
 * "Sizes and extras" (see DishOptionsSection), "Tags" (the Popular switch and up to three chips) and the photo.
 *
 * The name and description are written per language in tabs:
 * English is required, Hindi and Gujarati fall back to it. Typed values stay when a save fails, and a failed check moves focus to
 * the first field that needs attention (switching to the first tab when that is where it is). A refusal from the service is
 * explained by its code ("that photo is too large"), and a generic line is the last resort.
 *
 * With `autoTranslate` on (the server translates the languages left empty) one language with a name is enough, the tabs show where
 * each language stands (machine translation, being made, failed), and a calm note replaces the "missing languages" warning.
 *
 * A dish with no `id` is a new one: empty from "Add dish", or prefilled as a copy (then `copyOf` names the original).
 *
 * The category field lists the restaurant's real categories and ends with "Add new category", which opens the category form on top of
 * this one (nothing typed here is lost), creates it through `onCreateCategory`, and picks it. With no categories at all the form
 * says so and offers the same step; a dish cannot be saved without one.
 */
export function DishEditorDialog({
  open,
  item,
  copyOf,
  categories,
  defaultCategoryId,
  onClose,
  onSave,
  onDelete,
  onCreateCategory,
  onCopyOptions,
  onCreateDish,
  autoTranslate = false,
}: {
  open: boolean;
  /** The dish being edited; null for a blank new one. With an empty `id` it is a copy, saved as a new dish. */
  item: MenuItem | null;
  /** The name of the dish this one was copied from, when it is a copy. */
  copyOf?: string;
  categories: MenuCategory[];
  defaultCategoryId: string;
  onClose: () => void;
  /** Saves the dish (an empty id creates it). Rejects when the service refuses, so the form can say so and keep what was typed. */
  onSave: (dish: MenuItem) => Promise<void>;
  onDelete: () => void;
  /** Creates a category and resolves with it once the list has been refreshed. Without it the form cannot add categories. */
  onCreateCategory?: (name: LocalizedText) => Promise<MenuCategory>;
  /** Copies these sizes and extras to the dishes with these ids and resolves once the list has been refreshed. Without it the form cannot copy. */
  onCopyOptions?: (options: ItemOptionGroup[], dishIds: string[]) => Promise<void>;
  /** Saves a new dish for the combo (it is made from inside the combo's dish picker) and resolves with it once the list has been refreshed. Without it the picker cannot create dishes. */
  onCreateDish?: (dish: MenuItem) => Promise<MenuItem>;
  /** Automatic translation is on for this restaurant: one language is enough, and the others are made from it. */
  autoTranslate?: boolean;
}) {
  const { t, locale, number } = useLocale();
  const [saved] = React.useState(() => draftOf(item, defaultCategoryId));
  const [draft, setDraft] = React.useState(saved);
  const [lang, setLang] = React.useState<Locale>('en');
  const [attempted, setAttempted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveFailed, setSaveFailed] = React.useState<MessageKey | null>(null);
  const [addingCategory, setAddingCategory] = React.useState(false);
  const [copying, setCopying] = React.useState(false);
  const [focus, setFocus] = React.useState<{ field: Field } | null>(null);
  const alertBox = React.useRef<HTMLDivElement>(null);

  const isNew = !item?.id;
  // The stored groups the sizes and extras boxes make, and the dish price the sizes imply (null without sizes).
  const built = React.useMemo(() => groupsFromDraft(draft.options), [draft.options]);
  const sized = draft.options.some((group) => group.mode === 'size');
  // The combo: its dishes are looked up by id in the menu as it is now, so the screen always shows (and saves) the dish's live name. The dish's groups are the combo's
  // and the typed ones together; the limits that count the whole dish, and the rules about links, are checked on that whole.
  const menuItems = React.useMemo(() => categories.flatMap((c) => c.items), [categories]);
  const dishById = React.useMemo(() => new Map(menuItems.map((dish) => [dish.id, dish] as const)), [menuItems]);
  const selfId = item?.id ?? '';
  const comboBuilt = React.useMemo(() => groupsFromCombo(draft.combo, (id) => dishById.get(id)), [draft.combo, dishById]);
  const allGroups = React.useMemo(() => [...comboBuilt.groups, ...built.groups], [comboBuilt, built]);
  const comboCodes = React.useMemo(() => comboProblems(comboBuilt, allGroups, { id: selfId }, menuItems), [comboBuilt, allGroups, selfId, menuItems]);
  const optionCodes = React.useMemo(() => [...new Set([...built.problems, ...wholeDishProblems(allGroups)])], [built, allGroups]);
  const usedBy = React.useMemo(() => (selfId ? combosUsing(menuItems, selfId) : []), [menuItems, selfId]);
  const typedIds = React.useMemo(() => takenIds(draft.options), [draft.options]);
  const problems = problemsOf(draft, categories, autoTranslate, sized, optionCodes.length, comboCodes.length);
  const shown: Problems = attempted ? problems : {};
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setText = (key: 'names' | 'descriptions', value: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [lang]: value } }));
  // Taking the last size group away hands the price field back, holding the cheapest size it had.
  const setOptions = (next: GroupDraft[]) =>
    setDraft((d) => {
      const had = d.options.some((group) => group.mode === 'size');
      const has = next.some((group) => group.mode === 'size');
      const price = had && !has ? groupsFromDraft(d.options).price : null;
      return { ...d, options: next, price: price === null ? d.price : amountText(price) };
    });

  // After a failed check the field to look at is focused once its tab has rendered. For the sizes and extras that is the first box that
  // is wrong, or the list of what is wrong when no one box is to blame.
  React.useEffect(() => {
    if (!focus) return;
    if (focus.field === 'options') {
      const bad = document.querySelector<HTMLElement>('#dish-options [aria-invalid="true"]');
      (bad ?? document.getElementById('dish-options-problems') ?? document.getElementById('dish-options'))?.focus();
      return;
    }
    if (focus.field === 'combo') {
      const bad = document.querySelector<HTMLElement>('#dish-combo [aria-invalid="true"]');
      (bad ?? document.getElementById('dish-combo-problems') ?? document.getElementById('dish-combo'))?.focus();
      return;
    }
    document.getElementById(FIELD_ID[focus.field])?.focus();
  }, [focus]);

  // The Save button sits in a fixed footer, so a refusal shown at the top of a long form is brought into view.
  React.useEffect(() => {
    if (saveFailed) alertBox.current?.scrollIntoView({ block: 'nearest' });
  }, [saveFailed]);

  const status = Object.fromEntries(
    LOCALES.map((l): [Locale, TabStatus] => {
      // Automatic translation: nothing is "missing" (the others are made), and a missing name is missing in every language.
      if (autoTranslate) return [l, shown.name ? 'error' : 'ok'];
      if (l === 'en') return [l, shown.name ? 'error' : 'ok'];
      const missing = !draft.names[l].trim() || (!!draft.descriptions.en.trim() && !draft.descriptions[l].trim());
      return [l, missing ? 'incomplete' : 'ok'];
    }),
  ) as Record<Locale, TabStatus>;
  // A copy is a new dish: the machine's work on the original says nothing about it.
  const states = autoTranslate && item?.id ? visibleStates(item.translationState, [draft.names, draft.descriptions], [saved.names, saved.descriptions]) : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setAttempted(true);
    setSaveFailed(null);
    const first = FIELD_ORDER.find((f) => problems[f]);
    if (first) {
      if (first === 'name') setLang('en');
      return setFocus({ field: first });
    }
    setSaving(true);
    try {
      await onSave({
        id: item?.id ?? '',
        categoryId: draft.categoryId,
        name: localizedOf(draft.names),
        description: localizedOf(draft.descriptions),
        // With sizes the dish price is the cheapest size, never what the (disabled) price field shows.
        price: sized ? built.price! : parseAmount(draft.price)!,
        // The combo's parts first (they are what the dish is), then the sizes and extras; every linked choice carries the dish's current names.
        options: allGroups,
        badges: draft.badges,
        imageUrl: draft.imageUrl,
        dietary: draft.dietary === 'none' ? null : draft.dietary,
        spiceLevel: draft.spice === 'none' ? null : (Number(draft.spice) as 0 | 1 | 2 | 3),
        prepMinutes: draft.prep.trim() ? parsePrepMinutes(draft.prep) : null,
        isAvailable: draft.isAvailable,
        isListed: draft.isListed,
        isPopular: draft.isPopular,
      });
    } catch (error) {
      setSaveFailed(saveErrorKey(error));
    } finally {
      setSaving(false);
    }
  };

  const fieldText = (key: MessageKey | undefined) => (key ? t(key, { max: number(MAX_PRICE + 0.01) }) : undefined);
  const hasProblems = attempted && Object.keys(problems).length > 0;

  // Copying uses what is on the screen (sizes, extras and the combo's dishes), so it waits until they are valid.
  const startCopy = () => {
    if (optionCodes.length > 0 || comboCodes.length > 0) {
      setAttempted(true);
      return setFocus({ field: optionCodes.length > 0 ? 'options' : 'combo' });
    }
    setCopying(true);
  };

  return (
    <>
      <CatalogDialog
        open={open}
        title={!item ? t('adminCatalog.dish.addTitle') : isNew ? t('adminCatalog.dish.duplicateTitle') : t('adminCatalog.dish.editTitle')}
        onClose={onClose}
        data-testid="dish-editor"
        actions={
          <>
            {!isNew ? (
              <EntButton variant="text" icon="delete" onClick={onDelete} sx={{ minHeight: px44, color: 'error.main', marginInlineEnd: 'auto' }} data-testid="dish-delete">
                {t('adminCatalog.shared.delete')}
              </EntButton>
            ) : null}
            <EntButton variant="text" onClick={onClose} sx={{ minHeight: px44 }} data-testid="dish-cancel">
              {t('adminCatalog.shared.cancel')}
            </EntButton>
            <EntButton type="submit" form="dish-form" loading={saving} sx={{ minHeight: px44 }} data-testid="dish-save">
              {t('adminCatalog.shared.save')}
            </EntButton>
          </>
        }
      >
        <form id="dish-form" noValidate onSubmit={submit} className="flex flex-col gap-6 pt-2 text-on-surface">
          {copyOf ? (
            <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="duplicate-hint">
              <EntIcon name="content_copy" size={20} className="mt-0.5" />
              <span>{t('adminCatalog.dish.duplicateHint', { name: copyOf })}</span>
            </p>
          ) : null}
          {hasProblems ? <FormAlert>{t('adminCatalog.shared.formError')}</FormAlert> : null}
          {saveFailed ? (
            <div ref={alertBox}>
              <FormAlert>{t(saveFailed)}</FormAlert>
            </div>
          ) : null}

          <div className="flex flex-col gap-4">
            <LanguageTabs value={lang} onChange={setLang} status={status} auto={autoTranslate} states={states} />
            <div key={lang} role="tabpanel" aria-label={LOCALE_META[lang].autonym} lang={lang} className="flex flex-col gap-4">
              <EntTextField
                id="dish-name"
                name={`name-${lang}`}
                label={t('adminCatalog.dish.name')}
                required={autoTranslate ? !hasAnyText(draft.names) : lang === 'en'}
                value={draft.names[lang]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText('names', e.target.value)}
                error={(autoTranslate || lang === 'en') && !!shown.name}
                errorText={autoTranslate || lang === 'en' ? fieldText(shown.name) : undefined}
                autoFocus={isNew && lang === 'en'}
                slotProps={{ htmlInput: { maxLength: 80, autoComplete: 'off' } }}
              />
              <EntTextField
                id="dish-description"
                name={`description-${lang}`}
                label={t('adminCatalog.dish.description')}
                supportingText={t('adminCatalog.dish.descriptionHint')}
                value={draft.descriptions[lang]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setText('descriptions', e.target.value)}
                multiline
                rows={3}
                counterMax={300}
                slotProps={{ htmlInput: { maxLength: 300 } }}
              />
            </div>
          </div>

          <div className="grid gap-4 m3-medium:grid-cols-2">
            <EntTextField
              id="dish-price"
              name="price"
              label={t('adminCatalog.dish.price')}
              supportingText={sized ? t('adminCatalog.options.priceFromSizes') : t('adminCatalog.dish.priceHint')}
              value={sized ? (built.price === null ? '' : amountText(built.price)) : draft.price}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('price', e.target.value)}
              disabled={sized}
              error={!!shown.price}
              errorText={fieldText(shown.price)}
              slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
            />
            {categories.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-m3-md border border-outline-variant bg-surface-container-low p-4" data-testid="dish-no-categories">
                <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface">
                  <EntIcon name="info" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
                  <span>{t('adminCatalog.dish.noCategories')}</span>
                </p>
                {onCreateCategory ? (
                  <EntButton id="dish-category" variant="tonal" icon="add" onClick={() => setAddingCategory(true)} sx={{ minHeight: px44 }} data-testid="dish-add-category">
                    {t('adminCatalog.category.add')}
                  </EntButton>
                ) : null}
              </div>
            ) : (
              <AppSelect
                id="dish-category"
                name="category"
                label={t('adminCatalog.dish.category')}
                placeholder={t('adminCatalog.dish.categoryPlaceholder')}
                value={draft.categoryId}
                onChange={(v) => set('categoryId', v)}
                options={categories.map((c) => ({ value: c.id, label: resolveLocalizedText(c.name, locale) }))}
                errorText={fieldText(shown.category)}
                footerAction={onCreateCategory ? { label: t('adminCatalog.category.addNew'), icon: 'add', onSelect: () => setAddingCategory(true) } : undefined}
                data-testid="dish-category"
              />
            )}
            <EntTextField
              id="dish-prep"
              name="prep"
              label={t('adminCatalog.dish.prep')}
              supportingText={t('adminCatalog.dish.prepHint')}
              value={draft.prep}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('prep', e.target.value)}
              error={!!shown.prep}
              errorText={fieldText(shown.prep)}
              slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <p className="m-0 text-m3-title-small">{t('adminCatalog.dish.dietary')}</p>
            <EntSegmentedButtons
              label={t('adminCatalog.dish.dietary')}
              value={draft.dietary}
              onChange={(v: DietChoice) => set('dietary', v)}
              segments={[
                { value: 'none', label: t('adminCatalog.dish.dietaryNone') },
                { value: 'veg', label: t('menu.vegShort') },
                { value: 'non_veg', label: t('menu.nonVegShort') },
                { value: 'egg', label: t('menu.eggShort') },
              ]}
              sx={SEGMENTS_SX}
            />
            <p className="m-0 flex items-center gap-2 text-m3-body-small text-on-surface-variant" data-testid="dietary-preview">
              {draft.dietary === 'none' ? null : (
                <>
                  <DietaryMarker type={draft.dietary} size={20} />
                  <span className="font-medium text-on-surface">{t(DIET_NAME[draft.dietary])}.</span>
                </>
              )}
              <span>{t('adminCatalog.dish.dietaryHint')}</span>
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="m-0 text-m3-title-small">{t('adminCatalog.dish.spice')}</p>
            <EntSegmentedButtons
              label={t('adminCatalog.dish.spice')}
              value={draft.spice}
              onChange={(v: SpiceChoice) => set('spice', v)}
              segments={[
                { value: 'none', label: t('adminCatalog.dish.spiceNone') },
                { value: '0', label: t('adminCatalog.dish.spiceMild') },
                { value: '1', label: t('adminCatalog.dish.spiceMedium') },
                { value: '2', label: t('adminCatalog.dish.spiceHot') },
                { value: '3', label: t('adminCatalog.dish.spiceExtra') },
              ]}
              sx={SEGMENTS_SX}
              data-testid="spice-level"
            />
            <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.dish.spiceHint')}</p>
          </div>

          <div className="flex flex-col divide-y divide-outline-variant rounded-m3-lg border border-outline-variant px-4 py-1">
            <EntSwitch
              label={t('adminCatalog.dish.available')}
              supportingText={t('adminCatalog.dish.availableHint')}
              checked={draft.isAvailable}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('isAvailable', e.target.checked)}
            />
            <EntSwitch
              label={t('adminCatalog.dish.listed')}
              supportingText={t('adminCatalog.dish.listedHint')}
              checked={draft.isListed}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('isListed', e.target.checked)}
              data-testid="dish-listed"
            />
          </div>

          <DishOptionsSection groups={draft.options} onChange={setOptions} price={draft.price} problems={optionCodes} showErrors={attempted} reserved={draft.combo.length} onCopy={onCopyOptions ? startCopy : undefined} />

          <DishComboSection
            groups={draft.combo}
            onChange={(combo) => set('combo', combo)}
            menu={categories}
            selfId={selfId}
            usedBy={usedBy}
            typedIds={typedIds}
            typedCount={draft.options.length}
            problems={comboCodes}
            showErrors={attempted}
            defaultCategoryId={draft.categoryId || defaultCategoryId}
            autoTranslate={autoTranslate}
            onCreateDish={onCreateDish}
            onCopy={onCopyOptions ? startCopy : undefined}
          />

          <DishTagsSection badges={draft.badges} onBadgesChange={(badges) => set('badges', badges)} isPopular={draft.isPopular} onPopularChange={(value) => set('isPopular', value)} />

          {/* The photo: a ready-made library picture (suggested from the name, or browsed) or the owner's own upload. An upload replaces a library choice; a library choice
              is shown by the picker (as a plate), so the upload box only ever holds an own photo. */}
          <div className="flex flex-col gap-3" data-testid="dish-photo-section">
            <p className="m-0 text-m3-title-small">{t('adminCatalog.dish.photo')}</p>
            <FoodLibraryPicker names={[draft.names.en, draft.names.hi, draft.names.gu]} imageUrl={draft.imageUrl} onChange={(url) => set('imageUrl', url)} />
            <FileUploadDropzone label={t('adminLibrary.ownPhoto')} value={isLibraryImage(draft.imageUrl) ? null : draft.imageUrl} onChange={(url) => set('imageUrl', url)} shape="photo" maxDimension={1200} />
          </div>
        </form>
      </CatalogDialog>
      {/* Also on top of this form: the dishes to copy the sizes and extras to. Copying changes those dishes at once; this dish is saved with Save. */}
      {copying && onCopyOptions ? (
        <CopyOptionsDialog
          open
          categories={categories}
          excludeId={item?.id ?? ''}
          hasSizes={sized}
          links={linkedItemIds(allGroups)}
          onClose={() => setCopying(false)}
          onCopy={async (ids) => {
            await onCopyOptions(allGroups, ids);
            setCopying(false);
          }}
        />
      ) : null}
      {/* On top of this form, which stays mounted underneath, so a half-typed dish survives adding the category it needs. */}
      {addingCategory && onCreateCategory ? (
        <CategoryEditorDialog
          open
          category={null}
          autoTranslate={autoTranslate}
          onClose={() => setAddingCategory(false)}
          onSave={async (names) => {
            const created = await onCreateCategory(names);
            set('categoryId', created.id);
            setAddingCategory(false);
          }}
        />
      ) : null}
    </>
  );
}
