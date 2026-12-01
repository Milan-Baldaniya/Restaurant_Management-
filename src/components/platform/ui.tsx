'use client';

import * as React from 'react';
import { EntButton, EntIcon, type EntButtonProps } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import type { CustomerStatus, Plan } from '@/lib/platform/types';
import { guestPath } from '@/lib/platform/theme';

export const px44 = (theme: any) => theme.spacing(11);
/** Buttons keep a 44px target and let a longer translation wrap instead of clipping. */
export const BTN = { minHeight: px44, height: 'auto', whiteSpace: 'normal' } as const;

/** A button that is a real link (it opens in a new tab, shows its address), drawn as a system button. */
export const LinkButton = EntButton as unknown as React.ComponentType<EntButtonProps & { href: string; component?: React.ElementType; target?: string; rel?: string }>;

// Whole class names so Tailwind can see them. Colour only reinforces the icon and the word.
const PLAN_TONE: Record<Plan, string> = {
  free: 'bg-surface-container-highest text-on-surface',
  pro: 'bg-primary-container text-on-primary-container',
};
const PLAN_ICON: Record<Plan, string> = { free: 'qr_code_2', pro: 'workspace_premium' };

/** The package a customer is on, as an icon and a word. */
export function PlanChip({ plan }: { plan: Plan }) {
  const { t } = useLocale();
  return (
    <span data-testid="plan-chip" data-plan={plan} className={`inline-flex shrink-0 items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${PLAN_TONE[plan]}`}>
      <EntIcon name={PLAN_ICON[plan]} size={18} />
      {t(`platform.plan.${plan}`)}
    </span>
  );
}

const STATUS_TONE: Record<CustomerStatus, string> = {
  lead: 'bg-surface-container-highest text-on-surface',
  trial: 'bg-tertiary-container text-on-tertiary-container',
  active: 'bg-secondary-container text-on-secondary-container',
  suspended: 'bg-error-container text-on-error-container',
  churned: 'bg-surface-container-highest text-on-surface',
};
export const STATUS_ICON: Record<CustomerStatus, string> = {
  lead: 'person_search',
  trial: 'hourglass_top',
  active: 'check_circle',
  suspended: 'pause_circle',
  churned: 'cancel',
};

/** Where a customer stands with the company, as an icon and a word. */
export function StatusChip({ status }: { status: CustomerStatus }) {
  const { t } = useLocale();
  return (
    <span data-testid="status-chip" data-status={status} className={`inline-flex shrink-0 items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${STATUS_TONE[status]}`}>
      <EntIcon name={STATUS_ICON[status]} size={18} />
      {t(`platform.status.${status}`)}
    </span>
  );
}

/**
 * The portal's signature: a customer is known by the address its guests scan, set in the mono face wherever it appears. It is text,
 * never a decoration, so it can be selected and read aloud.
 */
export function SlugPath({ slug, className = '' }: { slug: string; className?: string }) {
  return <span className={`break-all font-mono text-m3-body-small text-on-surface-variant ${className}`}>{guestPath(slug)}</span>;
}

/** A titled block of the page: a hairline surface step with its own heading, and room for a note or an action beside the title. */
export function Panel({
  title,
  note,
  actions,
  children,
  id,
  className = '',
  'data-testid': testId,
}: {
  title: string;
  note?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
  className?: string;
  'data-testid'?: string;
}) {
  const headingId = React.useId();
  return (
    <section id={id} aria-labelledby={headingId} data-testid={testId} className={`flex min-w-0 flex-col rounded-m3-lg border border-outline-variant bg-surface-container-low ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pb-1 pt-4 m3-medium:px-5 m3-medium:pt-5">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={headingId} className="m-0 text-m3-title-medium">
            {title}
          </h2>
          {note ? <p className="m-0 text-m3-body-medium text-on-surface-variant">{note}</p> : null}
        </div>
        {actions}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4 m3-medium:p-5">{children}</div>
    </section>
  );
}

/** What a list says when there is nothing in it: what that means, and the one thing to do about it. */
export function EmptyState({ icon, title, body, action, 'data-testid': testId }: { icon: string; title: string; body: string; action?: React.ReactNode; 'data-testid'?: string }) {
  return (
    <div data-testid={testId} className="flex flex-col items-start gap-3 rounded-m3-lg border border-dashed border-outline-variant bg-surface-container-low p-6 m3-medium:p-8">
      <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-m3-md bg-surface-container-highest text-on-surface-variant">
        <EntIcon name={icon} size={24} />
      </span>
      <h2 className="m-0 text-m3-title-large">{title}</h2>
      <p className="m-0 max-w-prose text-m3-body-large text-on-surface-variant">{body}</p>
      {action}
    </div>
  );
}

/** A failure that stays in the page until it is dealt with. */
export function ErrorNote({ children, 'data-testid': testId = 'platform-error' }: { children: React.ReactNode; 'data-testid'?: string }) {
  return (
    <div role="alert" data-testid={testId} className="flex items-start gap-3 rounded-m3-lg bg-error-container p-4 text-on-error-container">
      <EntIcon name="error" size={20} className="mt-0.5 shrink-0" />
      <p className="m-0 text-m3-body-medium">{children}</p>
    </div>
  );
}

/** "Today", "3 days ago", or the date once it is more than a month back. Digits stay Western, like every figure in the app. */
export function useRelativeDate() {
  const { locale, date } = useLocale();
  return React.useCallback(
    (value: string | null | undefined) => {
      if (!value) return '';
      const then = new Date(value);
      const days = Math.round((Date.now() - then.getTime()) / 86_400_000);
      if (days > 30 || days < 0) return date(then);
      return new Intl.RelativeTimeFormat(`${locale}-IN-u-nu-latn`, { numeric: 'auto' }).format(-days, 'day');
    },
    [locale, date],
  );
}

/** Copies text, with the browser's older copy command as the fallback, and says what happened. */
export function useCopy(inputRef?: React.RefObject<HTMLInputElement>) {
  const [status, setStatus] = React.useState<'copied' | 'manual' | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const copy = React.useCallback(
    async (text: string) => {
      clearTimeout(timer.current);
      let done = false;
      try {
        await navigator.clipboard.writeText(text);
        done = true;
      } catch {
        /* no clipboard permission (an insecure address, an embedded view): try the older command on the field */
      }
      if (!done && inputRef?.current) {
        inputRef.current.focus();
        inputRef.current.select();
        try {
          done = document.execCommand('copy');
        } catch {
          /* the text stays selected, so it can still be copied by hand */
        }
      }
      setStatus(done ? 'copied' : 'manual');
      timer.current = setTimeout(() => setStatus(null), 4000);
    },
    [inputRef],
  );
  return { copy, status };
}

/** The address guests will open, shown as it will really be: the configured site, else the one this page is on. Empty until the page is in the browser. */
export function useSiteOrigin() {
  const [origin, setOrigin] = React.useState('');
  React.useEffect(() => setOrigin((process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin).replace(/\/$/, '')), []);
  return origin;
}
