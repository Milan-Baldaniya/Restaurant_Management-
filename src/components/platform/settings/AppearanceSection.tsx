'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { useAppTheme, type Appearance } from '@/providers/AppThemeProvider';
import { SettingsCard } from '@/components/admin/venue/SettingsCard';
import { LanguageSwitcher } from '@/components/restaurant/LanguageSwitcher';
import { ColourSection } from './ColourSection';

const OPTIONS = [
  { value: 'light', icon: 'light_mode', title: 'account.appearance.light', body: 'account.appearance.lightBody' },
  { value: 'dark', icon: 'dark_mode', title: 'account.appearance.dark', body: 'account.appearance.darkBody' },
  { value: 'system', icon: 'contrast', title: 'account.appearance.system', body: 'account.appearance.systemBody' },
] as const satisfies readonly { value: Appearance; icon: string; title: string; body: string }[];

/**
 * How the portal looks on this device and which language it speaks. The theme is three large cards you choose from, one of them
 * always selected, shown by a check and the word "Selected" as well as by colour. The choice applies at once and is remembered on this
 * device by the app's own theme provider.
 */
export function AppearanceSection() {
  const { t } = useLocale();
  const { prefs, setAppearance } = useAppTheme();
  const refs = React.useRef<Partial<Record<Appearance, HTMLButtonElement | null>>>({});

  const go = (index: number) => {
    const next = OPTIONS[(index + OPTIONS.length) % OPTIONS.length];
    setAppearance(next.value);
    refs.current[next.value]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        return go(index + 1);
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        return go(index - 1);
      case 'Home':
        event.preventDefault();
        return go(0);
      case 'End':
        event.preventDefault();
        return go(OPTIONS.length - 1);
    }
  };

  return (
    <>
      <SettingsCard id="settings-theme" icon="palette" title={t('account.appearance.themeTitle')}>
        <div role="radiogroup" aria-label={t('account.appearance.themeLabel')} data-testid="theme-options" className="grid grid-cols-1 gap-3 m3-medium:grid-cols-3">
          {OPTIONS.map((option, index) => {
            const selected = prefs.appearance === option.value;
            return (
              <button
                key={option.value}
                ref={(node) => {
                  refs.current[option.value] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setAppearance(option.value)}
                onKeyDown={(event) => onKeyDown(event, index)}
                data-testid={`theme-${option.value}`}
                className={`md-state-layer relative flex min-h-11 cursor-pointer flex-col items-start gap-2 rounded-m3-lg border-2 p-4 text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                  selected ? 'border-primary bg-secondary-container text-on-secondary-container' : 'border-outline-variant bg-surface text-on-surface'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <EntIcon name={option.icon} size={32} fill={selected ? 1 : 0} />
                  {selected ? (
                    <span className="inline-flex items-center gap-1 text-m3-label-medium">
                      <EntIcon name="check_circle" size={20} fill={1} />
                      {t('account.appearance.selected')}
                    </span>
                  ) : null}
                </span>
                <span className="text-m3-title-medium">{t(option.title)}</span>
                <span className={`text-m3-body-medium ${selected ? 'text-on-secondary-container' : 'text-on-surface-variant'}`}>{t(option.body)}</span>
              </button>
            );
          })}
        </div>
      </SettingsCard>

      <ColourSection />

      <SettingsCard id="settings-language" icon="translate" title={t('account.appearance.languageTitle')} body={t('account.appearance.languageBody')}>
        <div className="max-w-md">
          <LanguageSwitcher fullWidth />
        </div>
      </SettingsCard>
    </>
  );
}
