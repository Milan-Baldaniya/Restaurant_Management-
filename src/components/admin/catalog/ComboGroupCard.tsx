'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntIcon, EntIconButton, EntTextField } from '@/design-system/ent';
import { LOCALE_META, resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { hasRequiredOptions, roomIn, setComboDefault, type ComboChoiceDraft, type ComboGroupDraft, type ComboMode } from '@/lib/menu/combo-draft';
import { LINK_QTY_MAX, OPTION_LIMITS } from '@/lib/menu/options';
import { parseMoney } from '@/lib/menu/size-variants';
import type { MenuItem } from '@/lib/services';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { WRAP_BUTTON, px44 } from './catalog-utils';

const KIND_LABEL: Record<ComboMode, MessageKey> = { included: 'adminCatalog.combo.kindIncluded', choose: 'adminCatalog.combo.kindChoose', optional: 'adminCatalog.combo.kindOptional' };
const KIND_ICON: Record<ComboMode, string> = { included: 'check_circle', choose: 'radio_button_checked', optional: 'add_circle' };
const KIND_HINT: Record<ComboMode, MessageKey> = { included: 'adminCatalog.combo.hintIncluded', choose: 'adminCatalog.combo.hintChoose', optional: 'adminCatalog.combo.hintOptional' };

const SIZE_44 = { width: px44, height: px44 };
const OTHER_LANGUAGES: ('hi' | 'gu')[] = ['hi', 'gu'];
const inLanguage = (locale: 'hi' | 'gu', value: string) => (locale === 'hi' ? { hi: value } : { gu: value });

/** Whether a count as typed is a whole number from 1 to 10 (what a part may be). */
const countOk = (text: string): boolean => /^\d{1,2}$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= LINK_QTY_MAX;
/** Whether an extra charge as typed is nothing, or an amount with up to 2 decimals within the limit. */
const chargeOk = (text: string): boolean => text.trim() === '' || (parseMoney(text) !== null && (parseMoney(text) as number) <= OPTION_LIMITS.maxDelta);

/**
 * One part of a combo: a dish that is always included (with how many), a group of dishes the guest chooses one of, or optional dishes the guest may add. A dish is shown by
 * its LIVE name, looked up by id in the menu the owner screen holds (never what was typed or cached), with a quiet note when it is sold out, kept off the menu, has options of
 * its own that a combo ignores, or is no longer on the menu at all (which stops the combo from being saved). Nothing here lets a name be typed: dishes are picked, then
 * counted, charged and pre-selected.
 */
export function ComboGroupCard({
  group,
  index,
  count,
  dishes,
  showErrors,
  onChange,
  onMove,
  onRemove,
  onAddDishes,
}: {
  group: ComboGroupDraft;
  index: number;
  count: number;
  /** Every dish on the menu by id, as loaded now. */
  dishes: ReadonlyMap<string, MenuItem>;
  showErrors: boolean;
  onChange: (group: ComboGroupDraft) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  /** Opens the picker to add dishes to this group (a group of one dish has none). */
  onAddDishes?: () => void;
}) {
  const { t, locale, number } = useLocale();
  const [languages, setLanguages] = React.useState(false);
  const n = index + 1;
  const mode = group.mode;
  const titled = mode !== 'included';
  const titleMissing = showErrors && titled && !group.en.trim();
  const languagesId = `combo-lang-${group.id}`;
  const full = roomIn(group) === 0;

  const patchChoice = (id: string, change: Partial<ComboChoiceDraft>) => onChange({ ...group, choices: group.choices.map((choice) => (choice.id === id ? { ...choice, ...change } : choice)) });

  return (
    <section
      role="group"
      aria-label={t('adminCatalog.combo.groupLabel', { n })}
      tabIndex={-1}
      data-testid={`combo-group-${index}`}
      data-mode={mode}
      className="flex flex-col gap-3 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-m3-sm bg-secondary-container px-3 py-1 text-m3-label-large text-on-secondary-container">
          <EntIcon name={KIND_ICON[mode]} size={18} />
          {t(KIND_LABEL[mode])}
        </span>
        <div className="flex">
          <EntIconButton icon="arrow_upward" label={t('adminCatalog.combo.moveUp', { n })} disabled={index === 0} onClick={() => onMove(-1)} sx={SIZE_44} data-testid={`combo-group-up-${index}`} />
          <EntIconButton icon="arrow_downward" label={t('adminCatalog.combo.moveDown', { n })} disabled={index === count - 1} onClick={() => onMove(1)} sx={SIZE_44} data-testid={`combo-group-down-${index}`} />
          <EntIconButton icon="delete" label={t('adminCatalog.combo.removeGroup', { n })} onClick={onRemove} sx={SIZE_44} data-testid={`combo-group-remove-${index}`} />
        </div>
      </div>

      <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(KIND_HINT[mode])}</p>

      {titled ? (
        <div className="flex flex-col gap-3">
          <EntTextField
            name={`combo-title-en-${group.id}`}
            label={t('adminCatalog.combo.groupTitle')}
            value={group.en}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...group, en: e.target.value })}
            error={titleMissing}
            errorText={titleMissing ? t('adminCatalog.combo.nameRequired') : undefined}
            placeholder={mode === 'choose' ? t('adminCatalog.combo.titleHintChoose') : t('adminCatalog.combo.titleHintOptional')}
            slotProps={{ htmlInput: { maxLength: OPTION_LIMITS.nameLength, autoComplete: 'off' } }}
          />
          <div>
            <EntButton
              variant="text"
              icon={languages ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
              aria-expanded={languages}
              aria-controls={languagesId}
              onClick={() => setLanguages((open) => !open)}
              sx={WRAP_BUTTON}
              data-testid={`combo-languages-${index}`}
            >
              {t('adminCatalog.options.otherLanguages')}
            </EntButton>
          </div>
          {languages ? (
            <div id={languagesId} className="flex flex-col gap-3" data-testid={`combo-languages-panel-${index}`}>
              <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.options.otherLanguagesHint')}</p>
              <div className="grid gap-3 m3-medium:grid-cols-2">
                {OTHER_LANGUAGES.map((l) => (
                  <div key={l} lang={l}>
                    <EntTextField
                      name={`combo-title-${l}-${group.id}`}
                      label={t('adminCatalog.options.titleIn', { language: LOCALE_META[l].autonym })}
                      value={group[l]}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...group, ...inLanguage(l, e.target.value) })}
                      slotProps={{ htmlInput: { maxLength: OPTION_LIMITS.nameLength, autoComplete: 'off' } }}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <ul className="m-0 flex list-none flex-col gap-4 p-0" data-testid={`combo-choices-${index}`}>
        {group.choices.map((choice, j) => {
          const linked = choice.itemId !== undefined;
          const dish = linked ? dishes.get(choice.itemId as string) : undefined;
          const gone = linked && !dish;
          const name = resolveLocalizedText(dish ? dish.name : choice.name, locale);
          const countBad = showErrors && linked && !countOk(choice.qty);
          const chargeBad = showErrors && !chargeOk(choice.amount);
          const notes: { key: MessageKey; test: string; tone?: 'error' }[] = [];
          if (gone) notes.push({ key: 'adminCatalog.combo.removedFromMenu', test: 'gone', tone: 'error' });
          if (dish && !dish.isAvailable) notes.push({ key: 'adminCatalog.combo.soldOut', test: 'soldout' });
          if (dish && dish.isListed === false) notes.push({ key: 'adminCatalog.combo.notListed', test: 'unlisted' });
          if (dish && hasRequiredOptions(dish)) notes.push({ key: 'adminCatalog.combo.optionsIgnored', test: 'ignored' });
          return (
            <li key={choice.id} data-testid={`combo-choice-${index}-${j}`} data-gone={gone || undefined} className="flex flex-col gap-3 border-t border-outline-variant pt-4 first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {dish && dish.dietary ? <DietaryMarker type={dish.dietary} size={18} /> : null}
                    <span className="min-w-0 break-words text-m3-title-small" data-testid={`combo-name-${index}-${j}`}>
                      {name}
                    </span>
                  </span>
                  {notes.map((note) => (
                    <span key={note.test} className={`flex items-start gap-1 text-m3-body-small ${note.tone === 'error' ? 'text-error' : 'text-on-surface-variant'}`} data-testid={`combo-note-${note.test}-${index}-${j}`}>
                      {note.tone === 'error' ? <EntIcon name="error" size={16} className="mt-0.5 shrink-0" /> : null}
                      <span>{t(note.key)}</span>
                    </span>
                  ))}
                  {gone && showErrors ? <span className="text-m3-body-small text-error">{t('adminCatalog.combo.removedHint')}</span> : null}
                </div>
                {mode !== 'included' ? (
                  <EntIconButton
                    icon="close"
                    label={t('adminCatalog.combo.removeDish', { name })}
                    onClick={() => onChange({ ...group, choices: group.choices.filter((other) => other.id !== choice.id) })}
                    sx={SIZE_44}
                    data-testid={`combo-choice-remove-${index}-${j}`}
                  />
                ) : null}
              </div>

              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                {mode === 'included' && linked ? (
                  <div className="w-40 max-w-full">
                    <EntTextField
                      name={`combo-qty-${choice.id}`}
                      label={t('adminCatalog.combo.count')}
                      value={choice.qty}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, { qty: e.target.value })}
                      error={countBad}
                      errorText={countBad ? t('adminCatalog.combo.countInvalid', { max: number(LINK_QTY_MAX) }) : undefined}
                      slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off', maxLength: 2 } }}
                    />
                  </div>
                ) : null}
                {mode !== 'included' ? (
                  <div className="w-48 max-w-full">
                    <EntTextField
                      name={`combo-charge-${choice.id}`}
                      label={t('adminCatalog.combo.extraCharge')}
                      value={choice.amount}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, { amount: e.target.value })}
                      error={chargeBad}
                      errorText={chargeBad ? t('adminCatalog.combo.extraChargeInvalid', { max: number(OPTION_LIMITS.maxDelta) }) : undefined}
                      slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
                    />
                  </div>
                ) : null}
                {mode === 'choose' ? (
                  <EntCheckbox label={t('adminCatalog.combo.preselected')} checked={choice.isDefault} onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(setComboDefault(group, choice.id, e.target.checked))} />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {onAddDishes ? (
        <div>
          <EntButton variant="tonal" icon="add" disabled={full} onClick={onAddDishes} sx={WRAP_BUTTON} data-testid={`combo-add-dishes-${index}`}>
            {t('adminCatalog.combo.addDishes')}
          </EntButton>
        </div>
      ) : null}
    </section>
  );
}
