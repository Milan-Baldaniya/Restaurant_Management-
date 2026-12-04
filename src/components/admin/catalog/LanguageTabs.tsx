'use client';

import * as React from 'react';
import { EntIcon, EntTabs } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale, type MessageKey } from '@/i18n';
import type { TranslationState, TranslationStates } from '@/lib/services';
import { languagesNeedingText, type TabStatus } from './catalog-utils';

/** The states worth a word: a language that is simply written by hand (or has nothing queued) says nothing. */
type NotedState = Exclude<TranslationState, 'manual'>;

const STATE_ICON: Record<NotedState, string> = { auto: 'translate', pending: 'autorenew', failed: 'error', skipped: 'info' };
const STATE_TEXT: Record<NotedState, MessageKey> = {
  auto: 'adminCatalog.translation.stateAuto',
  pending: 'adminCatalog.translation.statePending',
  failed: 'adminCatalog.translation.stateFailed',
  skipped: 'adminCatalog.translation.stateSkipped',
};

/** The state of one language in words, with an icon beside them: the machine's work is never told by an icon alone. */
export function TranslationHint({ state, testId }: { state: TranslationState | undefined; testId: string }) {
  const { t } = useLocale();
  if (!state || state === 'manual') return null;
  return (
    <p className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant" data-testid={testId} data-state={state}>
      {/* EntIcon takes its colour from its parent, so the red of a failure is set on a wrapper. */}
      <span className={`mt-0.5 flex ${state === 'failed' ? 'text-error' : ''}`}>
        <EntIcon name={STATE_ICON[state]} size={16} />
      </span>
      <span>{t(STATE_TEXT[state])}</span>
    </p>
  );
}

/**
 * One tab per language the content is written in. A tab carries a warning icon when its text is missing (guests reading that
 * language fall back to English) and an error icon when it blocks saving; a line under the tabs says which languages are
 * missing, so the state is never an icon alone.
 *
 * With `auto` on (the server translates what is left empty) nothing is "missing": a calm note says to write in any one language, a
 * tab carries a small icon for a machine translation, one being made, one that failed or one that cannot be made, and the open
 * tab says the same in words. `states` is where each language stands.
 */
export function LanguageTabs({
  value,
  onChange,
  status,
  auto = false,
  states,
}: {
  value: Locale;
  onChange: (locale: Locale) => void;
  status: Record<Locale, TabStatus>;
  auto?: boolean;
  states?: TranslationStates;
}) {
  const { t } = useLocale();
  const missing = auto ? [] : languagesNeedingText(status);

  const tabIcon = (l: Locale) => {
    if (status[l] === 'error') return 'error';
    if (auto) {
      const state = states?.[l];
      return state && state !== 'manual' ? STATE_ICON[state] : undefined;
    }
    return status[l] === 'incomplete' ? 'warning' : undefined;
  };

  // The tab's name carries the same words as the open tab's note, for a screen reader that moves between tabs.
  const tabLabel = (l: Locale) => {
    const state = auto && status[l] !== 'error' ? states?.[l] : undefined;
    const name = LOCALE_META[l].autonym;
    // EntTabs types the label as a string but renders whatever it is given.
    return (state && state !== 'manual' ? (
      <>
        {name}
        <span className="sr-only">, {t(STATE_TEXT[state])}</span>
      </>
    ) : (
      name
    )) as unknown as string;
  };

  return (
    <div className="flex flex-col gap-2">
      <EntTabs
        variant="secondary"
        aria-label={t('adminCatalog.shared.languages')}
        value={value}
        onChange={(v: string) => onChange(v as Locale)}
        tabs={LOCALES.map((l) => ({ value: l, label: tabLabel(l), icon: tabIcon(l) }))}
        data-testid="language-tabs"
      />
      {auto ? (
        <>
          <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="languages-auto-note">
            <EntIcon name="info" size={20} className="mt-0.5" />
            <span>{t('adminCatalog.translation.note')}</span>
          </p>
          <TranslationHint state={states?.[value]} testId={`translation-state-${value}`} />
        </>
      ) : null}
      {missing.length > 0 ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="languages-missing">
          <EntIcon name="warning" size={20} className="mt-0.5" />
          <span>{t('adminCatalog.shared.languagesMissing', { languages: missing.map((l) => LOCALE_META[l].autonym).join(', ') })}</span>
        </p>
      ) : null}
    </div>
  );
}
