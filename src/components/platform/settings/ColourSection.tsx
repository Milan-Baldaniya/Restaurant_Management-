'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import { saveColour } from '@/lib/platform/colour';
import { PLATFORM_COLOURS, PLATFORM_SEED } from '@/lib/platform/theme';
import { useAppTheme } from '@/providers/AppThemeProvider';
import { MiniPreview, TILE, themeFor } from '@/components/admin/venue/BrandThemeCustomizer';
import { SettingsCard } from '@/components/admin/venue/SettingsCard';
import { usePlatform } from '../PlatformProvider';

/** How long the choice has to stay put before it is written to the account, so walking along the tiles with the arrow keys saves once. */
const SAVE_AFTER_MS = 600;

/**
 * The portal's colour theme: black and white, the app's purple and the other ready-made colours, as tiles that each show the page, a button
 * and a soft container in light and dark. The choice applies the moment it is made and is saved on the person's account, so it follows them
 * to any device. One tab stop for the group; the arrow keys walk the tiles and choose the colour they land on.
 */
export function ColourSection() {
  const { t } = useLocale();
  const { prefs, setSeed } = useAppTheme();
  const { notify } = usePlatform();
  const tiles = React.useRef<(HTMLButtonElement | null)[]>([]);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const waiting = React.useRef<{ hex: string; name: string } | null>(null);
  const labelId = React.useId();

  const nameOf = React.useCallback(
    (id: string) => (id === 'mono' ? t('account.colour.mono') : t(`adminVenue.settings.presets.${id}` as MessageKey)),
    [t],
  );

  const write = React.useCallback(
    async (announce: boolean) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const choice = waiting.current;
      waiting.current = null;
      if (!choice) return;
      const saved = await saveColour(choice.hex);
      if (announce) notify(saved ? t('account.colour.saved', { name: choice.name }) : t('account.colour.deviceOnly'));
    },
    [notify, t],
  );

  // Leaving the page within the wait must not lose the choice.
  const writeRef = React.useRef(write);
  writeRef.current = write;
  React.useEffect(() => () => void writeRef.current(false), []);

  const choose = (index: number) => {
    const colour = PLATFORM_COLOURS[index];
    setSeed(colour.hex);
    waiting.current = { hex: colour.hex, name: nameOf(colour.id) };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void writeRef.current(true), SAVE_AFTER_MS);
  };

  const current = PLATFORM_COLOURS.findIndex((c) => c.hex.toUpperCase() === prefs.seed.toUpperCase());
  const stop = current < 0 ? 0 : current;

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = PLATFORM_COLOURS.length - 1;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next < 0) return;
    event.preventDefault();
    tiles.current[next]?.focus();
    choose(next);
  };

  return (
    <SettingsCard id="settings-colour" icon="format_paint" title={t('account.colour.title')} body={t('account.colour.body')}>
      <span id={labelId} className="sr-only">
        {t('account.colour.label')}
      </span>
      <ul role="radiogroup" aria-labelledby={labelId} data-testid="colour-options" className="m-0 grid list-none grid-cols-2 gap-3 p-0 m3-medium:grid-cols-3 m3-large:grid-cols-4">
        {PLATFORM_COLOURS.map((colour, index) => {
          const selected = index === current;
          const isDefault = colour.hex.toUpperCase() === PLATFORM_SEED.toUpperCase();
          return (
            <li key={colour.id} role="none" className="flex">
              <button
                ref={(node) => {
                  tiles.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={index === stop ? 0 : -1}
                onClick={() => choose(index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                data-testid={`colour-${colour.id}`}
                className={`${TILE} w-full ${selected ? 'border-primary' : 'border-outline-variant hover:border-outline'}`}
              >
                <MiniPreview theme={themeFor(colour.hex)} />
                <span className="flex min-h-12 items-center gap-2 px-3 py-2 text-m3-label-large text-on-surface">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words">{nameOf(colour.id)}</span>
                    {isDefault ? <span className="text-m3-label-small text-on-surface-variant">{t('account.colour.defaultTag')}</span> : null}
                  </span>
                  {selected ? <EntIcon name="check_circle" size={24} fill={1} className="shrink-0 text-primary" /> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </SettingsCard>
  );
}
