'use client';

import * as React from 'react';
import { useLocale } from '@/i18n';
import { ChangePasswordCard } from '@/components/auth/ChangePasswordCard';
import { SettingsCard } from './SettingsCard';

/**
 * Who is signed in (name when known, email, role) and the way to change their password. It is used by the restaurant's settings and
 * by the company portal's, so both say the same things in the same order. It has no Save bar: the password card has its own button.
 */
export function AccountSection({ name, email, roleLabel, isDemo }: { name?: string; email: string; roleLabel: string; isDemo: boolean }) {
  const { t } = useLocale();
  const rows: { label: string; value: string; testId: string }[] = [
    ...(name ? [{ label: t('account.profile.name'), value: name, testId: 'account-name' }] : []),
    { label: t('account.profile.email'), value: email, testId: 'account-email' },
    { label: t('account.profile.role'), value: roleLabel, testId: 'account-role' },
  ];
  return (
    <>
      <SettingsCard id="settings-account" icon="account_circle" title={t('account.profile.title')}>
        <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-3 m3-medium:grid-cols-[max-content_minmax(0,1fr)]">
          {rows.map((row) => (
            <div key={row.testId} className="flex flex-col gap-0.5 m3-medium:contents">
              <dt className="text-m3-label-large text-on-surface-variant">{row.label}</dt>
              <dd data-testid={row.testId} className="m-0 break-all text-m3-body-large">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </SettingsCard>
      <ChangePasswordCard email={email} isDemo={isDemo} />
    </>
  );
}
