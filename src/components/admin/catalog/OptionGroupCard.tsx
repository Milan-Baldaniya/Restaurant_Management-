'use client';

import * as React from 'react';
import { EntButton, EntCheckbox, EntChip, EntIcon, EntIconButton, EntSwitch, EntTextField } from '@/design-system/ent';
import { LOCALE_META, resolveLocalizedText, useLocale, type MessageKey } from '@/i18n';
import { OPTION_LIMITS } from '@/lib/menu/options';
import {
  amountProblem, applyPreset, hasPreset, isBlankChoice, limitsOf, moved, newChoice, ruleOf, setDefault, type GroupDraft, type GroupMode, type Rule,
} from '@/lib/menu/option-draft';
import { CHOOSE_ONE_SETS, presetsIn, type PresetGroup } from '@/lib/menu/presets';
import { WRAP_BUTTON, px44 } from './catalog-utils';

const KIND_LABEL: Record<GroupMode, MessageKey> = { size: 'adminCatalog.options.kindSizes', extra: 'adminCatalog.options.kindExtras', choose: 'adminCatalog.options.kindChoose' };
const KIND_ICON: Record<GroupMode, string> = { size: 'sell', extra: 'add_circle', choose: 'radio_button_checked' };
const KIND_HINT: Record<GroupMode, MessageKey> = { size: 'adminCatalog.options.hintSizes', extra: 'adminCatalog.options.hintExtras', choose: 'adminCatalog.options.hintChoose' };
const SET_LABEL: Record<PresetGroup, MessageKey> = {
  size: 'adminCatalog.options.kindSizes',
  extra: 'adminCatalog.options.kindExtras',
  preference: 'adminCatalog.options.setPreference',
  drink: 'adminCatalog.options.setDrink',
  'bread-rice': 'adminCatalog.options.setBreadRice',
};
const RULE_KEY: Record<Rule['kind'], MessageKey> = {
  one: 'adminCatalog.options.ruleOne',
  optionalOne: 'adminCatalog.options.ruleOptionalOne',
  any: 'adminCatalog.options.ruleAny',
  upTo: 'adminCatalog.options.ruleUpTo',
  atLeast: 'adminCatalog.options.ruleAtLeast',
  exactly: 'adminCatalog.options.ruleExactly',
  between: 'adminCatalog.options.ruleBetween',
};

const SIZE_44 = { width: px44, height: px44 };
const CHIP = { minHeight: px44, height: px44 };
const OTHER_LANGUAGES: ('hi' | 'gu')[] = ['hi', 'gu'];
const inLanguage = (locale: 'hi' | 'gu', value: string) => (locale === 'hi' ? { hi: value } : { gu: value });

/**
 * One group of sizes, extras or "choose one" choices. The English title and name are the ones that are required; Hindi and Gujarati
 * sit behind "Other languages". The card is a named group, so every field inside keeps a short visible label ("Name", "Amount") and a
 * screen reader says which group and choice it is in. Sizes take absolute prices (the dish page works out what each adds); extras and
 * "choose one" choices take what they add. Quick picks fill a row with a name in all three languages.
 */
export function OptionGroupCard({
  group,
  index,
  count,
  taken,
  showErrors,
  onChange,
  onMove,
  onRemove,
}: {
  group: GroupDraft;
  index: number;
  count: number;
  /** Every id in the dish's options, so a new row's id cannot clash. */
  taken: ReadonlySet<string>;
  showErrors: boolean;
  onChange: (group: GroupDraft) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { t, locale, number } = useLocale();
  const [languages, setLanguages] = React.useState(false);
  const [set, setSet] = React.useState<PresetGroup | null>(null);
  const card = React.useRef<HTMLElement>(null);
  const n = index + 1;
  const mode = group.mode;
  const real = group.choices.filter((choice) => !isBlankChoice(choice)).length;
  const limits = limitsOf(group, 1);
  const rule = ruleOf(limits, Math.max(real, 1));
  const ruleText = t(RULE_KEY[rule.kind], { min: number('min' in rule ? rule.min : 0), max: number('max' in rule ? rule.max : 0) });
  const full = group.choices.length >= OPTION_LIMITS.choicesPerGroup;
  const languagesId = `opt-lang-${group.id}`;
  const titleMissing = showErrors && !group.en.trim();

  const patch = (change: Partial<GroupDraft>) => onChange({ ...group, ...change });
  const patchChoice = (id: string, change: Partial<GroupDraft['choices'][number]>) => onChange({ ...group, choices: group.choices.map((choice) => (choice.id === id ? { ...choice, ...change } : choice)) });

  const presets = presetsIn(mode === 'size' ? 'size' : mode === 'extra' ? 'extra' : (set ?? 'bread-rice'));
  const showPresets = mode !== 'choose' || set !== null;

  return (
    <section
      ref={card}
      role="group"
      aria-label={t('adminCatalog.options.groupLabel', { n })}
      tabIndex={-1}
      data-testid={`opt-group-${index}`}
      data-mode={mode}
      className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 outline-none"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-m3-sm bg-secondary-container px-3 py-1 text-m3-label-large text-on-secondary-container">
          <EntIcon name={KIND_ICON[mode]} size={18} />
          {t(KIND_LABEL[mode])}
        </span>
        <div className="flex">
          <EntIconButton icon="arrow_upward" label={t('adminCatalog.options.moveGroupUp', { n })} disabled={index === 0} onClick={() => onMove(-1)} sx={SIZE_44} data-testid={`opt-group-up-${index}`} />
          <EntIconButton icon="arrow_downward" label={t('adminCatalog.options.moveGroupDown', { n })} disabled={index === count - 1} onClick={() => onMove(1)} sx={SIZE_44} data-testid={`opt-group-down-${index}`} />
          <EntIconButton icon="delete" label={t('adminCatalog.options.removeGroup', { n })} onClick={onRemove} sx={SIZE_44} data-testid={`opt-group-remove-${index}`} />
        </div>
      </div>

      <p className="m-0 text-m3-body-medium text-on-surface-variant">{t(KIND_HINT[mode])}</p>

      <div className="flex flex-col gap-3">
        <EntTextField
          name={`opt-title-en-${group.id}`}
          label={t('adminCatalog.options.groupTitle')}
          value={group.en}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => patch({ en: e.target.value })}
          error={titleMissing}
          errorText={titleMissing ? t('adminCatalog.options.nameRequired') : undefined}
          placeholder={mode === 'choose' ? t('adminCatalog.options.titleHintChoose') : undefined}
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
            data-testid={`opt-languages-${index}`}
          >
            {t('adminCatalog.options.otherLanguages')}
          </EntButton>
        </div>
        {languages ? (
          <div id={languagesId} className="flex flex-col gap-3" data-testid={`opt-languages-panel-${index}`}>
            <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.options.otherLanguagesHint')}</p>
            <div className="grid gap-3 m3-medium:grid-cols-2">
              {OTHER_LANGUAGES.map((l) => (
                <div key={l} lang={l}>
                  <EntTextField
                    name={`opt-title-${l}-${group.id}`}
                    label={t('adminCatalog.options.titleIn', { language: LOCALE_META[l].autonym })}
                    value={group[l]}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => patch(inLanguage(l, e.target.value))}
                    slotProps={{ htmlInput: { maxLength: OPTION_LIMITS.nameLength, autoComplete: 'off' } }}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {mode === 'size' ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface">
          <EntIcon name="info" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
          <span>{t('adminCatalog.options.sizesRequired')}</span>
        </p>
      ) : (
        <div className="rounded-m3-md border border-outline-variant px-4 py-1">
          <EntSwitch
            label={t('adminCatalog.options.required')}
            supportingText={ruleText}
            checked={limits.min >= 1}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => patch({ min: e.target.checked ? 1 : 0 })}
          />
        </div>
      )}

      {mode === 'extra' ? (
        <EntTextField
          name={`opt-limit-${group.id}`}
          label={t('adminCatalog.options.limit')}
          supportingText={t('adminCatalog.options.limitHint')}
          value={group.limit}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => patch({ limit: e.target.value })}
          error={showErrors && limits.limitInvalid}
          errorText={showErrors && limits.limitInvalid ? t('adminCatalog.options.limitInvalid', { max: number(Math.max(real, 1)) }) : undefined}
          slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'off', maxLength: 3 } }}
        />
      ) : null}

      <ul className="m-0 flex list-none flex-col gap-4 p-0" data-testid={`opt-choices-${index}`}>
        {group.choices.map((choice, j) => {
          const blank = isBlankChoice(choice);
          const nameMissing = showErrors && !blank && !choice.en.trim();
          const amountBad = showErrors && !blank && amountProblem(mode, choice.amount) !== null;
          const choiceN = j + 1;
          return (
            <li key={choice.id} data-testid={`opt-choice-${index}-${j}`} className="flex flex-col gap-3 border-t border-outline-variant pt-4 first:border-t-0 first:pt-0">
              <div role="group" aria-label={t('adminCatalog.options.choiceLabel', { n: choiceN })} className="flex flex-col gap-3">
                <div className="grid gap-3 m3-medium:grid-cols-3">
                  <div className="m3-medium:col-span-2">
                    <EntTextField
                      name={`opt-name-en-${choice.id}`}
                      label={t('adminCatalog.options.choiceName')}
                      value={choice.en}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, { en: e.target.value })}
                      error={nameMissing}
                      errorText={nameMissing ? t('adminCatalog.options.nameRequired') : undefined}
                      placeholder={mode === 'extra' ? t('adminCatalog.options.nameHintExtra') : mode === 'size' ? t('adminCatalog.options.nameHintSize') : undefined}
                      slotProps={{ htmlInput: { maxLength: OPTION_LIMITS.nameLength, autoComplete: 'off' } }}
                    />
                  </div>
                  <EntTextField
                    name={`opt-amount-${choice.id}`}
                    label={t(mode === 'size' ? 'adminCatalog.options.amountSize' : 'adminCatalog.options.amountExtra')}
                    value={choice.amount}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, { amount: e.target.value })}
                    error={amountBad}
                    errorText={amountBad ? t(mode === 'size' ? 'adminCatalog.options.amountSizeInvalid' : 'adminCatalog.options.amountExtraInvalid', { max: number(OPTION_LIMITS.maxDelta) }) : undefined}
                    slotProps={{ htmlInput: { inputMode: 'decimal', autoComplete: 'off' } }}
                  />
                </div>
                {languages ? (
                  <div className="grid gap-3 m3-medium:grid-cols-2">
                    {OTHER_LANGUAGES.map((l) => (
                      <div key={l} lang={l}>
                        <EntTextField
                          name={`opt-name-${l}-${choice.id}`}
                          label={t('adminCatalog.options.nameIn', { language: LOCALE_META[l].autonym })}
                          value={choice[l]}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, inLanguage(l, e.target.value))}
                          slotProps={{ htmlInput: { maxLength: OPTION_LIMITS.nameLength, autoComplete: 'off' } }}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <div className="min-w-0 flex-1 basis-56">
                    <EntSwitch
                      label={t('adminCatalog.options.available')}
                      supportingText={choice.available ? undefined : t('adminCatalog.options.soldOutNote')}
                      checked={choice.available}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => patchChoice(choice.id, { available: e.target.checked })}
                    />
                  </div>
                  <EntCheckbox
                    label={t('adminCatalog.options.preselected')}
                    checked={choice.isDefault}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(setDefault(group, choice.id, e.target.checked))}
                  />
                  <div className="ms-auto flex">
                    <EntIconButton
                      icon="arrow_upward"
                      label={t('adminCatalog.options.moveChoiceUp', { n: choiceN, g: n })}
                      disabled={j === 0}
                      onClick={() => patch({ choices: moved(group.choices, j, -1) })}
                      sx={SIZE_44}
                      data-testid={`opt-choice-up-${index}-${j}`}
                    />
                    <EntIconButton
                      icon="arrow_downward"
                      label={t('adminCatalog.options.moveChoiceDown', { n: choiceN, g: n })}
                      disabled={j === group.choices.length - 1}
                      onClick={() => patch({ choices: moved(group.choices, j, 1) })}
                      sx={SIZE_44}
                      data-testid={`opt-choice-down-${index}-${j}`}
                    />
                    <EntIconButton
                      icon="delete"
                      label={t('adminCatalog.options.removeChoice', { n: choiceN, g: n })}
                      onClick={() => {
                        patch({ choices: group.choices.filter((other) => other.id !== choice.id) });
                        card.current?.focus();
                      }}
                      sx={SIZE_44}
                      data-testid={`opt-choice-remove-${index}-${j}`}
                    />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div>
        <EntButton variant="tonal" icon="add" disabled={full} onClick={() => patch({ choices: [...group.choices, newChoice(taken)] })} sx={WRAP_BUTTON} data-testid={`opt-add-choice-${index}`}>
          {t('adminCatalog.options.addChoice')}
        </EntButton>
      </div>

      <div role="group" aria-label={t('adminCatalog.options.quickPicksFor', { n })} className="flex flex-col gap-2">
        <p className="m-0 text-m3-label-large text-on-surface-variant">{t('adminCatalog.options.quickPicks')}</p>
        {mode === 'choose' ? (
          <div className="flex flex-wrap gap-2">
            {CHOOSE_ONE_SETS.map((id) => (
              <EntChip key={id} type="filter" label={t(SET_LABEL[id])} selected={set === id} onClick={() => setSet(set === id ? null : id)} sx={CHIP} data-testid={`opt-set-${index}-${id}`} />
            ))}
          </div>
        ) : null}
        {showPresets ? (
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => {
              const added = hasPreset(group, preset);
              return (
                <EntChip
                  key={preset.key}
                  type="suggestion"
                  label={resolveLocalizedText(preset.name, locale)}
                  selected={added}
                  disabled={added || (full && !group.choices.some((choice) => isBlankChoice(choice)))}
                  onClick={() => onChange(applyPreset(group, preset, taken))}
                  sx={CHIP}
                  data-testid={`opt-preset-${index}-${preset.key}`}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
