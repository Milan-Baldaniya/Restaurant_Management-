'use client';

import Link from 'next/link';
import { useLocale } from '@/i18n';
import { SettingsCard } from '@/components/admin/venue/SettingsCard';
import { BTN, LinkButton } from '../ui';

/** A short card that points at the Team page, where the company's people are listed. */
export function TeamSection() {
  const { t } = useLocale();
  return (
    <SettingsCard id="settings-team" icon="groups" title={t('account.team.title')} body={t('account.team.body')}>
      <div>
        <LinkButton component={Link} href="/platform/team" variant="tonal" icon="arrow_forward" sx={BTN} data-testid="settings-open-team">
          {t('account.team.open')}
        </LinkButton>
      </div>
    </SettingsCard>
  );
}
