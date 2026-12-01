'use client';

import { EntButton, EntIcon, EntProgress } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { ExportState } from './useOrdersExport';

const px44 = (theme: any) => theme.spacing(11);

/**
 * What the export is doing: a progress bar and a cancel button while it runs, and one plain sentence when it ends (done, cancelled,
 * nothing to export, or failed). It is a live region, so the result is read out as well as shown.
 */
export function OrdersExportPanel({ state, onCancel, onRetry, onDismiss }: { state: ExportState; onCancel: () => void; onRetry: () => void; onDismiss: () => void }) {
  const { t, number } = useLocale();
  if (state.phase === 'idle') return null;

  const running = state.phase === 'running';
  const percent = running && state.total ? Math.min(100, Math.round((state.loaded / state.total) * 100)) : undefined;
  const failed = state.phase === 'failed';

  let message: string;
  let icon = 'download_done';
  switch (state.phase) {
    case 'running':
      message = state.total === null ? t('adminOrders.orders.export.starting') : t('adminOrders.orders.export.progress', { loaded: number(state.loaded), total: number(state.total) });
      icon = 'download';
      break;
    case 'done':
      message =
        state.total > state.count
          ? t('adminOrders.orders.export.doneCapped', { count: number(state.count), total: number(state.total) })
          : t('adminOrders.orders.export.done', { count: number(state.count) });
      break;
    case 'cancelled':
      message = t('adminOrders.orders.export.cancelled');
      icon = 'cancel';
      break;
    case 'empty':
      message = t('adminOrders.orders.export.nothing');
      icon = 'info';
      break;
    case 'failed':
      message = t('adminOrders.orders.export.failed');
      icon = 'error';
      break;
  }

  return (
    <section
      aria-label={t('adminOrders.orders.export.region')}
      data-testid="export-panel"
      data-phase={state.phase}
      className={`flex flex-col gap-3 rounded-m3-lg p-4 ${failed ? 'bg-error-container text-on-error-container' : 'border border-outline-variant bg-surface-container-low text-on-surface'}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <EntIcon name={icon} size={24} />
        <p role="status" className="m-0 min-w-0 flex-1 text-m3-body-large" data-testid="export-message">
          {message}
        </p>
        {running ? (
          <EntButton variant="outlined" icon="close" onClick={onCancel} sx={{ minHeight: px44 }} data-testid="export-cancel">
            {t('adminOrders.orders.export.cancel')}
          </EntButton>
        ) : (
          <div className="flex flex-wrap gap-2">
            {failed ? (
              <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }} data-testid="export-retry">
                {t('adminOrders.orders.export.retry')}
              </EntButton>
            ) : null}
            <EntButton variant="text" onClick={onDismiss} sx={{ minHeight: px44 }} data-testid="export-dismiss">
              {t('adminOrders.orders.export.dismiss')}
            </EntButton>
          </div>
        )}
      </div>
      {running ? (
        <div data-testid="export-progress" data-loaded={state.loaded}>
          <EntProgress variant="linear" value={percent} label={t('adminOrders.orders.export.region')} />
        </div>
      ) : null}
    </section>
  );
}
