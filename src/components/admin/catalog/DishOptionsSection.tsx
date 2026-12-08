'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import { OPTION_LIMITS } from '@/lib/menu/options';
import { moved, newGroup, takenIds, thaliGroups, type GroupDraft, type GroupMode } from '@/lib/menu/option-draft';
import { parseMoney } from '@/lib/menu/size-variants';
import { OptionGroupCard } from './OptionGroupCard';
import { WRAP_BUTTON } from './catalog-utils';

/** The words for each thing `validateOptions` (and the draft) can find wrong, with the number the sentence names. A code nobody planned for gets the last, general line. */
const PROBLEM_TEXT: Record<string, { key: MessageKey; max?: number }> = {
  'too-many-groups': { key: 'adminCatalog.options.problemTooManyGroups', max: OPTION_LIMITS.groups },
  'too-big': { key: 'adminCatalog.options.problemTooBig' },
  'group-name': { key: 'adminCatalog.options.problemGroupName', max: OPTION_LIMITS.nameLength },
  'choices-count': { key: 'adminCatalog.options.problemChoicesCount', max: OPTION_LIMITS.choicesPerGroup },
  'choice-name': { key: 'adminCatalog.options.problemChoiceName', max: OPTION_LIMITS.nameLength },
  delta: { key: 'adminCatalog.options.problemDelta', max: OPTION_LIMITS.maxDelta },
  'size-price': { key: 'adminCatalog.options.problemSizePrice' },
  limit: { key: 'adminCatalog.options.problemLimit' },
  'min-max': { key: 'adminCatalog.options.problemMinMax' },
};
const OTHER = { key: 'adminCatalog.options.problemOther' as MessageKey, max: undefined };

/** What `problems` (codes) say, each as one sentence, once. */
export function problemSentences(problems: readonly string[]): { key: MessageKey; max?: number }[] {
  const seen = new Map<MessageKey, { key: MessageKey; max?: number }>();
  for (const code of problems) {
    const sentence = PROBLEM_TEXT[code] ?? OTHER;
    seen.set(sentence.key, sentence);
  }
  return [...seen.values()];
}

/**
 * The "Sizes and extras" part of the dish form: three ways to start (sizes, extras, a "choose one" group), the thali template, a card
 * per group, and, once the owner has tried to save, a plain sentence for everything that is wrong. The section holds drafts (text the
 * owner is typing); `DishEditorDialog` turns them into the stored groups on save.
 */
export function DishOptionsSection({
  groups,
  onChange,
  price,
  problems,
  showErrors,
  reserved = 0,
  onCopy,
}: {
  groups: GroupDraft[];
  onChange: (groups: GroupDraft[]) => void;
  /** The price typed in the dish form, so a new size group can start from it. */
  price: string;
  /** Codes from `groupsFromDraft`. */
  problems: readonly string[];
  /** Shown only after the owner has tried to save. */
  showErrors: boolean;
  /** How many of the dish's groups the combo already holds: they share the limit of groups with these. */
  reserved?: number;
  /** Opens the "copy to other dishes" picker. Absent when copying is not available. */
  onCopy?: () => void;
}) {
  const { t, number } = useLocale();
  const section = React.useRef<HTMLElement>(null);
  const [focusAt, setFocusAt] = React.useState<{ index: number } | null>(null);
  const taken = React.useMemo(() => takenIds(groups), [groups]);
  const hasSizes = groups.some((group) => group.mode === 'size');
  const full = groups.length + reserved >= OPTION_LIMITS.groups;

  // A card that was just added gets the keyboard, on its title.
  React.useEffect(() => {
    if (!focusAt) return;
    section.current?.querySelector<HTMLInputElement>(`[data-testid="opt-group-${focusAt.index}"] input`)?.focus();
  }, [focusAt]);

  const add = (mode: GroupMode) => {
    const first = parseMoney(price);
    onChange([...groups, newGroup(mode, taken, { firstAmount: mode === 'size' && first !== null && first > 0 ? price.trim() : undefined })]);
    setFocusAt({ index: groups.length });
  };
  const addThali = () => {
    onChange([...groups, ...thaliGroups(taken)]);
    setFocusAt({ index: groups.length });
  };
  const replace = (index: number, group: GroupDraft) => onChange(groups.map((existing, i) => (i === index ? group : existing)));
  const remove = (index: number) => {
    onChange(groups.filter((_, i) => i !== index));
    section.current?.focus();
  };

  const sentences = showErrors ? problemSentences(problems) : [];

  return (
    <section ref={section} id="dish-options" tabIndex={-1} aria-labelledby="dish-options-title" data-testid="dish-options" className="flex flex-col gap-4 outline-none">
      <div className="flex flex-col gap-1">
        <h3 id="dish-options-title" className="m-0 text-m3-title-medium">
          {t('adminCatalog.options.title')}
        </h3>
        <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.options.intro')}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <EntButton variant="tonal" icon="add" disabled={hasSizes || full} onClick={() => add('size')} sx={WRAP_BUTTON} data-testid="opt-add-sizes">
          {t('adminCatalog.options.addSizes')}
        </EntButton>
        <EntButton variant="tonal" icon="add" disabled={full} onClick={() => add('extra')} sx={WRAP_BUTTON} data-testid="opt-add-extras">
          {t('adminCatalog.options.addExtras')}
        </EntButton>
        <EntButton variant="tonal" icon="add" disabled={full} onClick={() => add('choose')} sx={WRAP_BUTTON} data-testid="opt-add-choose">
          {t('adminCatalog.options.addChooseOne')}
        </EntButton>
        <EntButton variant="outlined" icon="restaurant" disabled={groups.length + reserved + 2 > OPTION_LIMITS.groups} onClick={addThali} sx={WRAP_BUTTON} data-testid="opt-thali">
          {t('adminCatalog.options.thali')}
        </EntButton>
      </div>
      <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.options.thaliHint')}</p>
      {full ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid="opt-limit-note">
          <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
          <span>{t('adminCatalog.options.groupLimit', { max: number(OPTION_LIMITS.groups) })}</span>
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className="m-0 rounded-m3-md border border-dashed border-outline-variant p-4 text-m3-body-medium text-on-surface-variant" data-testid="opt-empty">
          {t('adminCatalog.options.empty')}
        </p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-4 p-0" data-testid="opt-groups">
          {groups.map((group, index) => (
            <li key={group.id}>
              <OptionGroupCard
                group={group}
                index={index}
                count={groups.length}
                taken={taken}
                showErrors={showErrors}
                onChange={(next) => replace(index, next)}
                onMove={(delta) => onChange(moved(groups, index, delta))}
                onRemove={() => remove(index)}
              />
            </li>
          ))}
        </ol>
      )}

      {sentences.length > 0 ? (
        <div id="dish-options-problems" tabIndex={-1} className="flex flex-col gap-2 rounded-m3-md bg-error-container p-4 text-on-error-container outline-none" data-testid="opt-problems">
          <p className="m-0 flex items-start gap-2 text-m3-title-small">
            <EntIcon name="error" size={20} className="mt-0.5 shrink-0" />
            <span>{t('adminCatalog.options.problemsTitle')}</span>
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
          <EntButton variant="text" icon="content_copy" onClick={onCopy} sx={WRAP_BUTTON} data-testid="opt-copy">
            {t('adminCatalog.options.copy')}
          </EntButton>
        </div>
      ) : null}
    </section>
  );
}
