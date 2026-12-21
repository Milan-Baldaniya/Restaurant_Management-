'use client';

import * as React from 'react';
import { EntSegmentedButtons, EntTextField, useWindowSizeClass } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { AppSelect } from '@/components/ui/AppSelect';
import { PRESETS, presetRange, todayIst, type DayRange, type RangePreset } from '@/lib/platform/qr-scans';

export interface RestaurantOption {
  id: string;
  name: string;
}

const PRESET_KEYS = {
  today: 'platform.qrScans.range.today',
  '7d': 'platform.qrScans.range.d7',
  '30d': 'platform.qrScans.range.d30',
  month: 'platform.qrScans.range.month',
  custom: 'platform.qrScans.range.custom',
} as const satisfies Record<RangePreset, string>;

/**
 * The period and the restaurant. The period is five choices (today, 7 days, 30 days, this month, your own dates): a segmented bar from 600px, a select on a phone where five
 * segments would not fit. Your own dates are two native date inputs (the phone's own picker), which cannot go past today. Both choices live in the address, so a view can be shared.
 */
export function RangeBar({
  range,
  restaurantId,
  restaurants,
  onRange,
  onRestaurant,
}: {
  range: DayRange;
  restaurantId: string | null;
  restaurants: readonly RestaurantOption[];
  onRange: (next: { preset: RangePreset; from?: string; to?: string }) => void;
  onRestaurant: (id: string | null) => void;
}) {
  const { t } = useLocale();
  const size = useWindowSizeClass();
  const options = PRESETS.map((p) => ({ value: p, label: t(PRESET_KEYS[p]) }));
  const today = todayIst();

  const choose = (preset: RangePreset) => {
    if (preset === 'custom') onRange({ preset, from: range.from, to: range.to });
    else onRange({ preset, ...presetRange(preset) });
  };

  return (
    <div className="flex flex-col gap-3 m3-medium:flex-row m3-medium:flex-wrap m3-medium:items-end" data-testid="qr-range">
      <div className="min-w-0 m3-medium:min-w-0">
        {size === 'compact' ? (
          <AppSelect label={t('platform.qrScans.range.label')} value={range.preset} onChange={(v) => choose(v as RangePreset)} options={options} data-testid="qr-range-select" />
        ) : (
          <EntSegmentedButtons
            label={t('platform.qrScans.range.label')}
            value={range.preset}
            onChange={(v: RangePreset) => choose(v)}
            segments={options}
            sx={{ height: (theme: any) => theme.spacing(11), '& .MuiToggleButton-root.MuiToggleButton-root': { height: (theme: any) => theme.spacing(11) } }}
            data-testid="qr-range-presets"
          />
        )}
      </div>

      {range.preset === 'custom' ? (
        <div className="grid grid-cols-2 gap-3 m3-medium:flex" data-testid="qr-range-custom">
          <EntTextField
            type="date"
            label={t('platform.qrScans.range.from')}
            value={range.from}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.value && onRange({ preset: 'custom', from: e.target.value, to: range.to })}
            slotProps={{ htmlInput: { max: today, 'data-testid': 'qr-from' }, inputLabel: { shrink: true } }}
          />
          <EntTextField
            type="date"
            label={t('platform.qrScans.range.to')}
            value={range.to}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.value && onRange({ preset: 'custom', from: range.from, to: e.target.value })}
            slotProps={{ htmlInput: { max: today, 'data-testid': 'qr-to' }, inputLabel: { shrink: true } }}
          />
        </div>
      ) : null}

      <div className="min-w-0 m3-medium:w-64 m3-medium:max-w-full">
        <AppSelect
          label={t('platform.qrScans.range.restaurant')}
          value={restaurantId ?? ''}
          onChange={(v) => onRestaurant(v || null)}
          options={[{ value: '', label: t('platform.qrScans.range.all') }, ...restaurants.map((r) => ({ value: r.id, label: r.name }))]}
          data-testid="qr-restaurant"
        />
      </div>
    </div>
  );
}
