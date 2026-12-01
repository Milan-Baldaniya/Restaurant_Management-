'use client';

import * as React from 'react';
import { EntIcon, EntTextField } from '@/design-system/ent';
import { generateTheme, type GeneratedScheme, type GeneratedTheme } from '@/design-system/theme/hct';
import { DEFAULT_SEED, SEED_PRESETS, isSeedHex } from '@/design-system/theme/seed-presets';
import { useLocale, type MessageKey } from '@/i18n';
import { contrastRatio } from '@/lib/contrast';
import { DietaryMarker } from '@/components/restaurant/DietaryMarker';
import { BrandPreviewHeader } from './BrandPreviewHeader';
import { SettingsCard } from './SettingsCard';

/** The colour pairs that carry text (and the colour a button is read by), with the role of each. The same set scripts/check-presets.mjs checks. */
const PAIRS = [
  { key: 'onPrimary', text: 'on-primary', ground: 'primary' },
  { key: 'onPrimaryContainer', text: 'on-primary-container', ground: 'primary-container' },
  { key: 'primaryOnSurface', text: 'primary', ground: 'surface' },
  { key: 'textOnSurface', text: 'on-surface', ground: 'surface' },
  { key: 'onSurfaceVariant', text: 'on-surface-variant', ground: 'surface' },
  { key: 'onSecondaryContainer', text: 'on-secondary-container', ground: 'secondary-container' },
  { key: 'onError', text: 'on-error', ground: 'error' },
] as const;

const AA = 4.5;

// A scheme is a pure function of the seed, and the tiles ask for the same few fifteen again on every keystroke in the hex field.
const themes = new Map<string, GeneratedTheme>();
export function themeFor(seed: string): GeneratedTheme {
  const key = seed.toUpperCase();
  let theme = themes.get(key);
  if (!theme) {
    theme = generateTheme({ brandPrimaryHex: key });
    themes.set(key, theme);
  }
  return theme;
}

/** Every colour role of a generated scheme as the CSS custom properties the token classes read, scoped to one element. */
function schemeVars(scheme: GeneratedScheme): React.CSSProperties {
  const vars: Record<string, string> = {};
  for (const [role, hex] of Object.entries(scheme.hex)) {
    vars[`--md-sys-color-${role}`] = hex;
    if (scheme.rgb[role]) vars[`--md-sys-color-${role}-rgb`] = scheme.rgb[role];
  }
  return vars as React.CSSProperties;
}

/** What a tile shows of a colour: the page, a button and a soft container, in light and in dark, side by side. Drawn from the generated scheme, not the seed. */
export function MiniPreview({ theme }: { theme: GeneratedTheme }) {
  const half = (scheme: GeneratedScheme) => (
    <span className="flex flex-col justify-center gap-1 px-3 py-3" style={{ backgroundColor: scheme.hex.surface }}>
      <span className="h-3 w-2/3 rounded-m3-full" style={{ backgroundColor: scheme.hex.primary }} />
      <span className="h-3 w-full rounded-m3-full" style={{ backgroundColor: scheme.hex['primary-container'] }} />
      <span className="h-1 w-1/2 rounded-m3-full" style={{ backgroundColor: scheme.hex['on-surface-variant'] }} />
    </span>
  );
  return (
    <span aria-hidden="true" className="grid h-20 grid-cols-2">
      {half(theme.light)}
      {half(theme.dark)}
    </span>
  );
}

export const TILE =
  'relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-m3-lg border-2 bg-surface text-start focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary';

function PreviewPane({ mode, scheme, name, logoUrl }: { mode: 'light' | 'dark'; scheme: GeneratedScheme; name: string; logoUrl: string | null }) {
  const { t, currency } = useLocale();
  const label = t(mode === 'light' ? 'adminVenue.settings.light' : 'adminVenue.settings.dark');
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 text-m3-label-large text-on-surface-variant">{label}</p>
      <div
        role="group"
        aria-label={t('adminVenue.settings.previewMode', { mode: label })}
        data-testid={`preview-${mode}`}
        style={schemeVars(scheme)}
        className="overflow-hidden rounded-m3-lg border border-outline-variant bg-surface text-on-surface"
      >
        <div aria-hidden="true">
          <BrandPreviewHeader name={name} logoUrl={logoUrl} tableLabel={t('ticket.table', { n: 5 })} />
          <div className="flex flex-col gap-4 p-4">
            <div className="flex flex-col gap-2 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4">
              <div className="flex items-center gap-2">
                <DietaryMarker type="veg" size={20} />
                <span className="text-m3-label-medium text-on-surface-variant">{t('menu.vegShort')}</span>
              </div>
              <p className="m-0 text-m3-title-medium">{t('adminVenue.settings.previewDish')}</p>
              <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminVenue.settings.previewDishBody')}</p>
              <p className="m-0 font-mono text-m3-title-medium tabular-nums">{currency(260)}</p>
            </div>
            <div className="flex min-h-11 items-center justify-center rounded-m3-full bg-primary px-6 text-m3-label-large text-on-primary">{t('adminVenue.settings.previewButton')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Choose the restaurant's brand colour and see what it does before saving: fifteen ready-made colours as tiles (each showing the page, a
 * button and a soft container in light and dark, as the generator will really draw them), a custom colour (picker and hex field), a
 * live preview of the guest menu in both modes, and a contrast check of the pairs that carry text. `value` is the text in the hex field;
 * the previews follow the last valid colour. Nothing here changes the app until the page saves.
 */
export function BrandThemeCustomizer({ value, onChange, name, logoUrl }: { value: string; onChange: (hex: string) => void; name: string; logoUrl: string | null }) {
  const { t } = useLocale();
  const valid = isSeedHex(value);
  const lastValid = React.useRef(DEFAULT_SEED);
  if (isSeedHex(value)) lastValid.current = value;
  const seed = lastValid.current;

  const theme = themeFor(seed);
  const adjusted = theme.light.hex.primary.toLowerCase() !== seed.toLowerCase();
  const presetsId = React.useId();
  const hexRef = React.useRef<HTMLInputElement>(null);
  const tiles = React.useRef<(HTMLButtonElement | null)[]>([]);

  const set = (hex: string) => onChange(hex.toUpperCase());
  const typed = (raw: string) => {
    const text = raw.trim();
    set(text && !text.startsWith('#') ? `#${text}` : text);
  };

  const presetIndex = valid ? SEED_PRESETS.findIndex((p) => p.hex.toLowerCase() === value.toLowerCase()) : -1;
  // Not one of the ready-made colours: the custom tile stands for it (and for a half-typed code, which is not a colour yet).
  const customSelected = presetIndex < 0;
  const customIndex = SEED_PRESETS.length;
  const focusEditor = () => {
    hexRef.current?.focus();
    hexRef.current?.scrollIntoView({ block: 'nearest' });
  };

  // One tab stop for the whole group: the chosen tile, or the first when none is. Arrow keys walk the tiles and choose the colours they land on.
  const stop = customSelected ? (valid ? customIndex : 0) : presetIndex;
  const onTileKey = (event: React.KeyboardEvent, index: number) => {
    const last = SEED_PRESETS.length;
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next < 0) return;
    event.preventDefault();
    tiles.current[next]?.focus();
    if (next < SEED_PRESETS.length) set(SEED_PRESETS[next].hex);
  };

  const ratioText = (n: number) => `${(Math.floor(n * 10) / 10).toFixed(1)}:1`;
  let failing = 0;
  const cell = (scheme: GeneratedScheme, pair: (typeof PAIRS)[number], mode: 'light' | 'dark') => {
    const ratio = contrastRatio(scheme.hex[pair.text], scheme.hex[pair.ground]);
    const pass = ratio >= AA;
    if (!pass) failing += 1;
    return (
      <td key={mode} data-testid={`ratio-${pair.key}-${mode}`} data-pass={pass} className="px-3 py-2 align-top">
        <span className="block tabular-nums">{ratioText(ratio)}</span>
        <span className={`inline-flex items-center gap-1 font-medium ${pass ? 'text-on-surface' : 'text-error'}`}>
          <EntIcon name={pass ? 'check_circle' : 'error'} size={18} />
          {t(pass ? 'adminVenue.settings.pass' : 'adminVenue.settings.fail')}
        </span>
      </td>
    );
  };
  const rows = PAIRS.map((pair) => (
    <tr key={pair.key} className="border-b border-outline-variant last:border-b-0">
      <th scope="row" className="px-3 py-2 text-start align-top font-normal">
        {t(`adminVenue.settings.pairs.${pair.key}`)}
      </th>
      {cell(theme.light, pair, 'light')}
      {cell(theme.dark, pair, 'dark')}
    </tr>
  ));

  return (
    <>
      <SettingsCard id="settings-brand" title={t('adminVenue.settings.brandTitle')} body={t('adminVenue.settings.brandBody')}>
        <div className="flex flex-col gap-3" data-testid="brand-customizer">
          <div className="flex flex-col gap-1">
            <p id={presetsId} className="m-0 text-m3-title-small">
              {t('adminVenue.settings.presetsLabel')}
            </p>
            <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminVenue.settings.presetsBody')}</p>
          </div>
          <ul role="radiogroup" aria-labelledby={presetsId} className="m-0 grid list-none grid-cols-2 gap-3 p-0 m3-medium:grid-cols-3 m3-large:grid-cols-4">
            {SEED_PRESETS.map((preset, index) => {
              const selected = index === presetIndex;
              const scheme = themeFor(preset.hex);
              const isDefault = preset.hex.toUpperCase() === DEFAULT_SEED.toUpperCase();
              return (
                <li key={preset.id} role="none" className="flex">
                  <button
                    ref={(node) => {
                      tiles.current[index] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={index === stop ? 0 : -1}
                    onClick={() => set(preset.hex)}
                    onKeyDown={(event) => onTileKey(event, index)}
                    data-testid={`preset-${preset.id}`}
                    className={`${TILE} w-full ${selected ? 'border-primary' : 'border-outline-variant hover:border-outline'}`}
                  >
                    <MiniPreview theme={scheme} />
                    <span className="flex min-h-12 items-center gap-2 px-3 py-2 text-m3-label-large text-on-surface">
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="break-words">{t(`adminVenue.settings.presets.${preset.id}` as MessageKey)}</span>
                        {isDefault ? <span className="text-m3-label-small text-on-surface-variant">{t('adminVenue.settings.defaultTag')}</span> : null}
                      </span>
                      {selected ? <EntIcon name="check_circle" size={24} fill={1} className="shrink-0 text-primary" /> : null}
                    </span>
                  </button>
                </li>
              );
            })}
            <li role="none" className="flex">
              <button
                ref={(node) => {
                  tiles.current[customIndex] = node;
                }}
                type="button"
                role="radio"
                aria-checked={customSelected && valid}
                tabIndex={customIndex === stop ? 0 : -1}
                onClick={focusEditor}
                onKeyDown={(event) => onTileKey(event, customIndex)}
                data-testid="preset-custom"
                className={`${TILE} w-full ${customSelected && valid ? 'border-primary' : 'border-outline-variant hover:border-outline'}`}
              >
                {customSelected && valid ? (
                  <MiniPreview theme={theme} />
                ) : (
                  <span aria-hidden="true" className="flex h-20 items-center justify-center bg-surface-container-highest text-on-surface-variant">
                    <EntIcon name="colorize" size={32} />
                  </span>
                )}
                <span className="flex min-h-12 items-center gap-2 px-3 py-2 text-m3-label-large text-on-surface">
                  <span className="min-w-0 flex-1 break-words">{t('adminVenue.settings.customTile')}</span>
                  {customSelected && valid ? <EntIcon name="check_circle" size={24} fill={1} className="shrink-0 text-primary" /> : null}
                </span>
              </button>
            </li>
          </ul>
        </div>
      </SettingsCard>

      <SettingsCard id="settings-custom" title={t('adminVenue.settings.customTitle')} body={t('adminVenue.settings.customBody')}>
        <div className="flex flex-wrap items-start gap-3">
          <input
            type="color"
            value={seed.toLowerCase()}
            onChange={(e) => set(e.target.value)}
            aria-label={t('adminVenue.settings.pickColour')}
            data-testid="colour-input"
            className="h-14 w-14 shrink-0 cursor-pointer rounded-m3-sm border border-outline bg-surface p-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-secondary"
          />
          <div className="w-full max-w-60">
            <EntTextField
              label={t('adminVenue.settings.hexLabel')}
              value={value}
              onChange={(e) => typed(e.target.value)}
              error={!valid}
              errorText={t('adminVenue.settings.hexInvalid')}
              supportingText={t('adminVenue.settings.hexHint')}
              slotProps={{ htmlInput: { ref: hexRef, maxLength: 7, spellCheck: false, autoComplete: 'off', 'data-testid': 'hex-input' } }}
            />
          </div>
        </div>
      </SettingsCard>

      <SettingsCard id="settings-preview" title={t('adminVenue.settings.previewTitle')} body={t('adminVenue.settings.previewBody')}>
        <div className="grid grid-cols-1 gap-4 m3-large:grid-cols-2">
          <PreviewPane mode="light" scheme={theme.light} name={name} logoUrl={logoUrl} />
          <PreviewPane mode="dark" scheme={theme.dark} name={name} logoUrl={logoUrl} />
        </div>
        {adjusted ? (
          <p data-testid="adjusted-notice" className="m-0 flex items-start gap-2 text-m3-body-small text-on-surface-variant">
            <EntIcon name="info" size={18} className="mt-0.5 shrink-0" />
            <span>
              <span className="font-medium text-on-surface">{t('adminVenue.settings.adjusted')}.</span>{' '}
              {t('adminVenue.settings.adjustedBody', { light: theme.light.hex.primary.toUpperCase(), dark: theme.dark.hex.primary.toUpperCase() })}
            </span>
          </p>
        ) : null}
      </SettingsCard>

      <SettingsCard id="settings-contrast" title={t('adminVenue.settings.contrastTitle')} body={t('adminVenue.settings.contrastBody')}>
        <div className="flex flex-col gap-3" data-testid="contrast-panel">
          <div className="overflow-x-auto rounded-m3-md border border-outline-variant">
            <table className="w-full border-collapse text-start text-m3-body-medium">
              <caption className="sr-only">{t('adminVenue.settings.contrastTitle')}</caption>
              <thead>
                <tr className="border-b border-outline-variant text-m3-label-large text-on-surface-variant">
                  <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminVenue.settings.pair')}</th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminVenue.settings.light')}</th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">{t('adminVenue.settings.dark')}</th>
                </tr>
              </thead>
              <tbody>{rows}</tbody>
            </table>
          </div>
          <p role="status" className="m-0 flex items-center gap-2 text-m3-body-medium" data-testid="contrast-summary">
            <EntIcon name={failing === 0 ? 'check_circle' : 'error'} size={20} className={failing === 0 ? '' : 'text-error'} />
            {failing === 0 ? t('adminVenue.settings.contrastAllPass', { n: PAIRS.length * 2 }) : t('adminVenue.settings.contrastSomeFail', { n: failing })}
          </p>
        </div>
      </SettingsCard>
    </>
  );
}
