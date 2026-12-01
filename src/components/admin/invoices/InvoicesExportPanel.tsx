'use client';

import { EntButton, EntIcon, EntProgress } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { ExportState } from './useInvoicesExport';

const px44 = (theme: any) => theme.spacing(11);

/**
 * What the export is doing: a progress bar and a cancel button while it runs, and one plain sentence when it ends (done, cancelled,
 * nothing to export, or failed). It is a live region, so the result is read out as well as shown.
 */
export function InvoicesExportPanel({ state, onCancel, onRetry, onDismiss }: { state: ExportState; onCancel: () => void; onRetry: () => void; onDismiss: () => void }) {
  const { t, number } = useLocale();
  if (state.phase === 'idle') return null;

  const running = state.phase === 'running';
  const percent = running && state.total ? Math.min(100, Math.round((state.loaded / state.total) * 100)) : undefined;
  const failed = state.phase === 'failed';

  let message: string;
  let icon = 'download_done';
  switch (state.phase) {
    case 'running':
      message =
        state.total === null
          ? state.loaded === 0
            ? t('adminInvoices.export.starting')
            : t('adminInvoices.export.progressOpen', { loaded: number(state.loaded) })
          : t('adminInvoices.export.progress', { loaded: number(state.loaded), total: number(state.total) });
      icon = 'download';
      break;
    case 'done':
      message = state.capped
        ? t('adminInvoices.export.doneCapped', { count: number(state.count) })
        : state.count === 1
          ? t('adminInvoices.export.doneOne')
          : t('adminInvoices.export.done', { count: number(state.count) });
      break;
    case 'cancelled':
      message = t('adminInvoices.export.cancelled');
      icon = 'cancel';
      break;
    case 'empty':
      message = t('adminInvoices.export.nothing');
      icon = 'info';
      break;
    case 'failed':
      message = t('adminInvoices.export.failed');
      icon = 'error';
      break;
  }

  return (
    <section
      aria-label={t('adminInvoices.export.region')}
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
            {t('adminInvoices.export.cancel')}
          </EntButton>
        ) : (
          <div className="flex flex-wrap gap-2">
            {failed ? (
              <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }} data-testid="export-retry">
                {t('adminInvoices.export.retry')}
              </EntButton>
            ) : null}
            <EntButton variant="text" onClick={onDismiss} sx={{ minHeight: px44 }} data-testid="export-dismiss">
              {t('adminInvoices.export.dismiss')}
            </EntButton>
          </div>
        )}
      </div>
      {running ? (
        <div data-testid="export-progress" data-loaded={state.loaded}>
          <EntProgress variant="linear" value={percent} label={t('adminInvoices.export.region')} />
        </div>
      ) : null}
    </section>
  );
}
