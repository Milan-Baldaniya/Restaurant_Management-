'use client';

import { EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';

export interface CheckItem {
  testId: string;
  met: boolean;
  text: string;
}

/** The rules a new password must meet, live: each one is an icon, words, and "Done" or "Still needed" for screen readers, never colour alone. */
export function PasswordChecklist({ label, items, testId = 'password-checks' }: { label: string; items: CheckItem[]; testId?: string }) {
  const { t } = useLocale();
  return (
    <ul aria-label={label} data-testid={testId} className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li key={item.testId} data-testid={item.testId} data-met={item.met} className="flex items-start gap-2 text-m3-body-medium">
          <EntIcon name={item.met ? 'check_circle' : 'radio_button_unchecked'} size={20} className={`mt-0.5 shrink-0 ${item.met ? 'text-primary' : 'text-on-surface-variant'}`} />
          <span>
            <span className="sr-only">{item.met ? t('account.checks.met') : t('account.checks.todo')}: </span>
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
