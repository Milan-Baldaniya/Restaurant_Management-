'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { addDishes, includedIds, linkedIdsOf, newComboGroups, roomIn, takenComboIds, type ComboGroupDraft, type ComboMode } from '@/lib/menu/combo-draft';
import { LINK_QTY_MAX, OPTION_LIMITS } from '@/lib/menu/options';
import { moved } from '@/lib/menu/option-draft';
import type { MenuCategory, MenuItem } from '@/lib/services';
import { ComboGroupCard } from './ComboGroupCard';
import { DishPickerDialog } from './DishPickerDialog';
import { WRAP_BUTTON, joinNames } from './catalog-utils';

/** The words for each thing that can be wrong with a combo, with the number the sentence names. A code nobody planned for gets the last, general line. */
const PROBLEM_TEXT: Record<string, { key: MessageKey; max?: number }> = {
  'combo-missing': { key: 'adminCatalog.combo.problemMissing' },
  'link-missing': { key: 'adminCatalog.combo.problemMissing' },
  'combo-count': { key: 'adminCatalog.combo.problemCount', max: LINK_QTY_MAX },
  'link-qty': { key: 'adminCatalog.combo.problemCount', max: LINK_QTY_MAX },
  'combo-few': { key: 'adminCatalog.combo.problemFew' },
  'combo-empty': { key: 'adminCatalog.combo.problemEmpty' },
  'link-self': { key: 'adminCatalog.combo.problemSelf' },
  'link-nested': { key: 'adminCatalog.combo.problemNested' },
  'link-used': { key: 'adminCatalog.combo.problemUsed' },
  'too-many-groups': { key: 'adminCatalog.options.problemTooManyGroups', max: OPTION_LIMITS.groups },
  'too-big': { key: 'adminCatalog.options.problemTooBig' },
  'group-name': { key: 'adminCatalog.options.problemGroupName', max: OPTION_LIMITS.nameLength },
  'choices-count': { key: 'adminCatalog.options.problemChoicesCount', max: OPTION_LIMITS.choicesPerGroup },
  'choice-name': { key: 'adminCatalog.options.problemChoiceName', max: OPTION_LIMITS.nameLength },
  delta: { key: 'adminCatalog.options.problemDelta', max: OPTION_LIMITS.maxDelta },
};
const OTHER = { key: 'adminCatalog.combo.problemOther' as MessageKey, max: undefined };

/** What `problems` (codes) say, each as one sentence, once. */
export function comboSentences(problems: readonly string[]): { key: MessageKey; max?: number }[] {
  const seen = new Map<MessageKey, { key: MessageKey; max?: number }>();
  for (const code of problems) {
    const sentence = PROBLEM_TEXT[code] ?? OTHER;
    seen.set(sentence.key, sentence);
  }
  return [...seen.values()];
}

interface PickerState {
  mode: ComboMode;
  /** The group the dishes are added to; null starts a new group. */
  groupId: string | null;
}

/**
 * The "Combo items" part of the dish form. A combo is built from dishes that are already on the menu: three ways to start (included dishes, a "choose one of" group, optional
 * dishes), each opening a searchable list of the menu's own dishes, then a card per part that shows each dish's LIVE name with its count, extra charge and pre-selection.
 * Nothing is typed as a dish name, so there is no "burger" and "barger". A dish that is not on the menu yet is created from inside the list. A dish that other combos use
 * cannot become a combo, and the section says which combos use it. Once the owner has tried to save, a plain sentence says everything that is wrong.
 */
export function DishComboSection({
  groups,
  onChange,
  menu,
  selfId,
  usedBy,
  typedIds,
  typedCount,
  problems,
  showErrors,
  defaultCategoryId,
  autoTranslate,
  onCreateDish,
  onCopy,
}: {
  groups: ComboGroupDraft[];
  onChange: (groups: ComboGroupDraft[]) => void;
  /** The whole menu as the owner screen holds it now (live names, availability, options). */
  menu: MenuCategory[];
  /** The dish being edited ('' for a new one). */
  selfId: string;
  /** The other dishes whose combos use this dish: while there are any, this dish cannot be a combo. */
  usedBy: MenuItem[];
  /** The ids already used by the sizes and extras of this dish (group and choice ids share one namespace). */
  typedIds: ReadonlySet<string>;
  /** How many groups the sizes and extras hold: they share the dish's limit of groups. */
  typedCount: number;
  /** Codes of what is wrong with the combo part. */
  problems: readonly string[];
  /** Shown only after the owner has tried to save. */
  showErrors: boolean;
  defaultCategoryId: string;
  autoTranslate: boolean;
  /** Saves a new dish and resolves with it. Without it the picker cannot create dishes. */
  onCreateDish?: (dish: MenuItem) => Promise<MenuItem>;
  /** Opens the "copy to other dishes" picker. Absent when copying is not available. */
  onCopy?: () => void;
}) {
  const { t, locale, number } = useLocale();
  const section = React.useRef<HTMLElement>(null);
  const [picker, setPicker] = React.useState<PickerState | null>(null);
  const [focusAt, setFocusAt] = React.useState<{ index: number } | null>(null);

  const dishes = React.useMemo(() => new Map(menu.flatMap((c) => c.items).map((dish) => [dish.id, dish] as const)), [menu]);
  const taken = React.useMemo(() => new Set([...typedIds, ...takenComboIds(groups)]), [typedIds, groups]);
  const room = OPTION_LIMITS.groups - typedCount - groups.length;
  const blocked = usedBy.length > 0;

  // A part that was just added gets the keyboard, on its first field.
  React.useEffect(() => {
    if (!focusAt) return;
    section.current?.querySelector<HTMLInputElement>(`[data-testid="combo-group-${focusAt.index}"] input`)?.focus();
  }, [focusAt]);

  const target = picker?.groupId ? groups.find((group) => group.id === picker.groupId) : undefined;
  const pickerMax = picker ? (target ? roomIn(target) : picker.mode === 'included' ? Math.max(room, 0) : OPTION_LIMITS.choicesPerGroup) : 0;
  const pickerDisabled = React.useMemo(() => (picker ? (target ? new Set(linkedIdsOf(target)) : picker.mode === 'included' ? includedIds(groups) : new Set<string>()) : new Set<string>()), [picker, target, groups]);

  const confirm = (picked: MenuItem[]) => {
    if (!picker) return;
    if (target) {
      onChange(groups.map((group) => (group.id === target.id ? addDishes(group, picked, taken) : group)));
    } else {
      const made = newComboGroups(picker.mode, picked, taken);
      onChange([...groups, ...made]);
      setFocusAt({ index: groups.length });
    }
    setPicker(null);
  };

  const remove = (index: number) => {
    onChange(groups.filter((_, i) => i !== index));
    section.current?.focus();
  };

  const sentences = showErrors ? comboSentences(problems) : [];
  const names = joinNames(usedBy.map((combo) => resolveLocalizedText(combo.name, locale)), locale);
  const add = (mode: ComboMode) => setPicker({ mode, groupId: null });
  const cannotAdd = blocked || room < 1;

  return (
    <section ref={section} id="dish-combo" tabIndex={-1} aria-labelledby="dish-combo-title" data-testid="dish-combo" className="flex flex-col gap-4 outline-none">
      <div className="flex flex-col gap-1">
        <h3 id="dish-combo-title" className="m-0 text-m3-title-medium">
          {t('adminCatalog.combo.title')}
        </h3>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.combo.intro')}</p>
      </div>

      {blocked ? (
        <p className="m-0 flex items-start gap-2 rounded-m3-md border border-outline-variant bg-surface-container-low p-3 text-m3-body-medium" data-testid="combo-used-by">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
          <span>{t('adminCatalog.combo.usedBy', { combos: names })}</span>
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <EntButton variant="tonal" icon="add" disabled={cannotAdd} onClick={() => add('included')} sx={WRAP_BUTTON} data-testid="combo-add-included">
            {t('adminCatalog.combo.addIncluded')}
          </EntButton>
          <EntButton variant="tonal" icon="add" disabled={cannotAdd} onClick={() => add('choose')} sx={WRAP_BUTTON} data-testid="combo-add-choose">
            {t('adminCatalog.combo.addChoose')}
          </EntButton>
          <EntButton variant="tonal" icon="add" disabled={cannotAdd} onClick={() => add('optional')} sx={WRAP_BUTTON} data-testid="combo-add-optional">
            {t('adminCatalog.combo.addOptional')}
          </EntButton>
        </div>
      )}
      {!blocked && room < 1 ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="combo-limit-note">
          <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
          <span>{t('adminCatalog.options.groupLimit', { max: number(OPTION_LIMITS.groups) })}</span>
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className="m-0 rounded-m3-md border border-dashed border-outline-variant p-4 text-m3-body-medium text-on-surface-variant" data-testid="combo-empty">
          {t('adminCatalog.combo.empty')}
        </p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-4 p-0" data-testid="combo-groups">
          {groups.map((group, index) => (
            <li key={group.id}>
              <ComboGroupCard
                group={group}
                index={index}
                count={groups.length}
                dishes={dishes}
                showErrors={showErrors}
                onChange={(next) => onChange(groups.map((existing, i) => (i === index ? next : existing)))}
                onMove={(delta) => onChange(moved(groups, index, delta))}
                onRemove={() => remove(index)}
                onAddDishes={group.mode === 'included' ? undefined : () => setPicker({ mode: group.mode, groupId: group.id })}
              />
            </li>
          ))}
        </ol>
      )}

      {sentences.length > 0 ? (
        <div id="dish-combo-problems" tabIndex={-1} className="flex flex-col gap-2 rounded-m3-md bg-error-container p-4 text-on-error-container outline-none" data-testid="combo-problems">
          <p className="m-0 flex items-start gap-2 text-m3-title-small">
            <EntIcon name="error" size={20} className="mt-0.5 shrink-0" />
            <span>{t('adminCatalog.combo.problemsTitle')}</span>
          </p>
          <ul className="m-0 flex flex-col gap-1 ps-8 text-m3-body-medium">
            {sentences.map(({ key, max }) => (
              <li key={key}>{t(key, { max: number(max ?? 0) })}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {groups.length > 0 && onCopy ? (
        <div>
          <EntButton variant="text" icon="content_copy" onClick={onCopy} sx={WRAP_BUTTON} data-testid="combo-copy">
            {t('adminCatalog.options.copy')}
          </EntButton>
        </div>
      ) : null}

      {picker ? (
        <DishPickerDialog
          open
          mode={picker.mode}
          menu={menu}
          selfId={selfId}
          disabledIds={pickerDisabled}
          min={!target && picker.mode === 'choose' ? 2 : 1}
          max={pickerMax}
          defaultCategoryId={defaultCategoryId}
          autoTranslate={autoTranslate}
          onClose={() => setPicker(null)}
          onConfirm={confirm}
          onCreateDish={onCreateDish}
        />
      ) : null}
    </section>
  );
}
