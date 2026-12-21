'use client';

import * as React from 'react';
import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platform } from '@/lib/platform/service';
import { Panel } from '../ui';
import { BarChart, type Bar } from './BarChart';
import { useLiveData } from './useLiveData';

const LIVE_EVERY_MS = 10_000;
// Western digits in every language, and India's clock: the one the database counts days in.
const INTL = { en: 'en-IN-u-nu-latn', hi: 'hi-IN-u-nu-latn', gu: 'gu-IN-u-nu-latn' } as const;

/**
 * What is happening now: the scans of today as a tally, the last half hour minute by minute, and the latest scans as they come in. It asks again every ten seconds while the
 * tab is visible (and at once when you come back to it). Nothing moves on its own: the figures change when the answer arrives.
 */
export function LivePanel() {
  const { t, number, locale } = useLocale();
  const { data, error, loading, updatedAt } = useLiveData(() => platform.qrScansLive(), 'live', LIVE_EVERY_MS);
  const clock = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' }), [locale]);
  const minute = React.useMemo(() => new Intl.DateTimeFormat(INTL[locale], { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }), [locale]);

  const bars: Bar[] = (data?.perMinute ?? []).map((m) => ({ key: m.minute, label: minute.format(new Date(m.minute)), short: '', value: m.scans }));

  return (
    <Panel title={t('platform.qrScans.live.title')} note={t('platform.qrScans.live.note')} data-testid="qr-live">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col">
            <span className="text-m3-label-large text-on-surface-variant">{t('platform.qrScans.live.today')}</span>
            <span className="text-m3-display-small tabular-nums" data-testid="qr-live-today">
              {data ? number(data.today) : '–'}
            </span>
            <span className="text-m3-body-medium text-on-surface-variant" data-testid="qr-live-hour">
              {data ? t('platform.qrScans.live.lastHour', { count: number(data.lastHour) }) : ''}
            </span>
          </div>
          <p className="m-0 flex items-center gap-2 text-m3-label-large text-on-surface-variant" data-testid="qr-live-updated">
            <EntIcon name={error && !loading ? 'sync_problem' : 'sensors'} size={18} />
            {updatedAt ? t('platform.qrScans.live.updated', { time: clock.format(new Date(updatedAt)) }) : ''}
          </p>
        </div>

        {error ? (
          <p role="status" className="m-0 text-m3-body-small text-error" data-testid="qr-live-failed">
            {t('platform.qrScans.live.failed')}
          </p>
        ) : null}

        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-m3-title-small">{t('platform.qrScans.live.pulse')}</h3>
          <BarChart bars={bars} title={t('platform.qrScans.live.pulse')} unit={t('platform.qrScans.charts.unit')} unitOne={t('platform.qrScans.charts.unitOne')} height={96} compact testId="qr-pulse" emptyText={t('platform.qrScans.live.pulseEmpty')} />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="m-0 text-m3-title-small">{t('platform.qrScans.live.recent')}</h3>
          {data && data.recent.length === 0 ? (
            <p className="m-0 text-m3-body-medium text-on-surface-variant" data-testid="qr-live-empty">
              {t('platform.qrScans.live.empty')}
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0" data-testid="qr-recent">
              {(data?.recent ?? []).map((scan, i) => (
                <li key={`${scan.at}-${i}`} className="flex items-baseline justify-between gap-3 border-b border-outline-variant py-2 last:border-b-0">
                  <span className="min-w-0 break-words text-m3-body-medium text-on-surface">
                    {scan.restaurant}
                    <span className="text-on-surface-variant"> · {scan.table === 0 ? t('platform.qrScans.live.parcel') : t('platform.qrScans.live.table', { number: number(scan.table) })}</span>
                  </span>
                  <time dateTime={scan.at} className="shrink-0 text-m3-body-small tabular-nums text-on-surface-variant">
                    {clock.format(new Date(scan.at))}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}
