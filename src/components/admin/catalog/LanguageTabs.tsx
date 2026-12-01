'use client';

import * as React from 'react';
import { EntIcon, EntTabs } from '@/design-system/ent';
import { LOCALES, LOCALE_META, useLocale, type Locale } from '@/i18n';
import { languagesNeedingText, type TabStatus } from './catalog-utils';

/**
 * One tab per language the content is written in. A tab carries a warning icon when its text is missing (guests reading that
 * language fall back to English) and an error icon when it blocks saving; a line under the tabs says which languages are
 * missing, so the state is never an icon alone.
 */
export function LanguageTabs({ value, onChange, status }: { value: Locale; onChange: (locale: Locale) => void; status: Record<Locale, TabStatus> }) {
  const { t } = useLocale();
  const missing = languagesNeedingText(status);

  return (
    <div className="flex flex-col gap-2">
      <EntTabs
        variant="secondary"
        aria-label={t('adminCatalog.shared.languages')}
        value={value}
        onChange={(v: string) => onChange(v as Locale)}
        tabs={LOCALES.map((l) => ({ value: l, label: LOCALE_META[l].autonym, icon: status[l] === 'error' ? 'error' : status[l] === 'incomplete' ? 'warning' : undefined }))}
        data-testid="language-tabs"
      />
      {missing.length > 0 ? (
        <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="languages-missing">
          <EntIcon name="warning" size={20} className="mt-0.5" />
          <span>{t('adminCatalog.shared.languagesMissing', { languages: missing.map((l) => LOCALE_META[l].autonym).join(', ') })}</span>
        </p>
      ) : null}
    </div>
  );
}
