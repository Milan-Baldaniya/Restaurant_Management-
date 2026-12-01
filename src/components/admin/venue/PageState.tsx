'use client';

import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { FoodLoader } from '@/components/ui/FoodLoader';

const px44 = (theme: any) => theme.spacing(11);

/** What a screen shows until its data arrives, or when it could not be loaded. */
export function PageState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const { t } = useLocale();
  if (!failed) return <FoodLoader fullScreen={false} text={t('common.loading')} />;
  return (
    <div role="alert" data-testid="load-failed" className="flex flex-col items-start gap-3 rounded-m3-lg bg-error-container p-6 text-on-error-container">
      <div className="flex items-center gap-3">
        <EntIcon name="error" size={24} />
        <h2 className="m-0 text-m3-title-medium">{t('adminVenue.shared.loadFailed')}</h2>
      </div>
      <p className="m-0 text-m3-body-medium">{t('adminVenue.shared.loadFailedBody')}</p>
      <EntButton variant="tonal" icon="refresh" onClick={onRetry} sx={{ minHeight: px44 }}>
        {t('common.retry')}
      </EntButton>
    </div>
  );
}
