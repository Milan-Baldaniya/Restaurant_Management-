'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { LEAD_STATUSES, type LeadRow, type LeadStatus } from '@/lib/platform/types';
import { AppSelect } from '@/components/ui/AppSelect';
import { BTN, ErrorNote, LinkButton, useRelativeDate } from '../ui';
import { callHref, chatHref, formatPhone } from './leadText';

// Whole class names so Tailwind can see them. Colour only reinforces the icon and the word.
const TONE: Record<LeadStatus, string> = {
  new: 'bg-tertiary-container text-on-tertiary-container',
  contacted: 'bg-secondary-container text-on-secondary-container',
  converted: 'bg-primary-container text-on-primary-container',
  spam: 'bg-error-container text-on-error-container',
  archived: 'bg-surface-container-highest text-on-surface',
};
const ICON: Record<LeadStatus, string> = {
  new: 'notifications_active',
  contacted: 'call',
  converted: 'check_circle',
  spam: 'block',
  archived: 'drive_file_move',
};

/** A small label with an icon and a word: colour only reinforces them. */
function Badge({ tone, icon, children, ...rest }: { tone: string; icon: string; children: React.ReactNode; 'data-testid'?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-m3-sm px-2 py-1 text-m3-label-medium ${tone}`} {...rest}>
      <EntIcon name={icon} size={18} />
      {children}
    </span>
  );
}

export interface LeadCardProps {
  lead: LeadRow;
  /** This lead's change is being saved. */
  busy: boolean;
  /** Some lead's change is being saved: every control waits, so a second change is never silently dropped. */
  locked: boolean;
  /** Why the last change to this lead failed, in words. */
  error: string | null;
  onStatus: (lead: LeadRow, status: LeadStatus) => void;
  onEditNotes: (lead: LeadRow) => void;
}

/**
 * One call-back request: who asked, how to reach them, what has been said so far, and the two things staff do with it. They call or message
 * the person, and they move the lead along: its status control saves at once.
 */
export function LeadCard({ lead, busy, locked, error, onStatus, onEditNotes }: LeadCardProps) {
  const { t, number, date, time } = useLocale();
  const relative = useRelativeDate();
  const nameId = `lead-name-${lead.id}`;
  const where = [lead.restaurant, lead.city].filter(Boolean).join(', ');

  return (
    <li
      data-testid="lead-card"
      data-id={lead.id}
      data-status={lead.status}
      aria-busy={busy}
      className="flex flex-col gap-4 rounded-m3-lg border border-outline-variant bg-surface-container-low p-4 m3-medium:p-5 m3-expanded:flex-row m3-expanded:items-start m3-expanded:justify-between m3-expanded:gap-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={nameId} className="m-0 break-words text-m3-title-medium text-on-surface" data-testid="lead-name">
              {lead.name}
            </h2>
            {where ? (
              <p className="m-0 flex items-start gap-2 text-m3-body-large text-on-surface-variant">
                <EntIcon name="storefront" size={20} className="mt-0.5 shrink-0" />
                <span className="min-w-0 break-words">{where}</span>
              </p>
            ) : null}
          </div>
          <Badge tone={TONE[lead.status]} icon={ICON[lead.status]} data-testid="lead-status-badge">
            {t(`platform.leads.status.${lead.status}`)}
          </Badge>
        </div>

        <p className="m-0 flex items-center gap-2 text-m3-title-medium tabular-nums text-on-surface">
          <EntIcon name="call" size={20} className="shrink-0 text-on-surface-variant" />
          <span className="sr-only">{t('platform.leads.phone')}</span>
          <span data-testid="lead-phone">{formatPhone(lead.phone)}</span>
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {/* "3 days ago" is the portal's usual way to say it; the exact day and time are in the tooltip. */}
          <time
            dateTime={lead.createdAt}
            title={`${date(lead.createdAt)}, ${time(lead.createdAt)}`}
            className="inline-flex items-center gap-1 text-m3-body-small text-on-surface-variant"
            data-testid="lead-time"
          >
            <EntIcon name="schedule" size={18} />
            {t('platform.leads.received', { when: relative(lead.createdAt) })}
          </time>
          {lead.repeatCount > 1 ? (
            <Badge tone="bg-surface-container-highest text-on-surface" icon="repeat" data-testid="lead-repeat">
              {t('platform.leads.repeat', { count: number(lead.repeatCount) })}
            </Badge>
          ) : null}
        </div>

        {lead.notes ? (
          <div className="flex items-start gap-2 rounded-m3-md bg-surface-container-highest p-3" data-testid="lead-notes">
            <EntIcon name="sticky_note_2" size={20} className="mt-0.5 shrink-0 text-on-surface-variant" />
            <p className="m-0 min-w-0 whitespace-pre-wrap break-words text-m3-body-medium text-on-surface">
              <span className="sr-only">{t('platform.leads.notes')}: </span>
              {lead.notes}
            </p>
          </div>
        ) : null}

        {error ? <ErrorNote data-testid="lead-error">{error}</ErrorNote> : null}
      </div>

      <div className="flex w-full flex-col gap-3 m3-medium:max-w-sm m3-expanded:w-72 m3-expanded:max-w-none m3-expanded:shrink-0">
        <div className="grid grid-cols-2 gap-2">
          <LinkButton href={callHref(lead.phone)} variant="tonal" icon="call" fullWidth sx={BTN} aria-label={t('platform.leads.callFor', { name: lead.name })} data-testid="lead-call">
            {t('platform.leads.call')}
          </LinkButton>
          <LinkButton
            href={chatHref(lead)}
            target="_blank"
            rel="noopener noreferrer"
            variant="tonal"
            icon="sms"
            fullWidth
            sx={BTN}
            aria-label={t('platform.leads.whatsappFor', { name: lead.name })}
            data-testid="lead-whatsapp"
          >
            {t('platform.leads.whatsapp')}
          </LinkButton>
        </div>
        <AppSelect
          id={`lead-status-${lead.id}`}
          label={t('platform.leads.statusLabel')}
          value={lead.status}
          onChange={(value) => onStatus(lead, value as LeadStatus)}
          options={LEAD_STATUSES.map((status) => ({ value: status, label: t(`platform.leads.status.${status}`), icon: ICON[status] }))}
          disabled={locked}
          helperText={busy ? t('platform.leads.saving') : undefined}
          aria-describedby={nameId}
          data-testid="lead-status"
        />
        <EntButton
          variant="text"
          icon="edit"
          onClick={() => onEditNotes(lead)}
          disabled={locked}
          aria-label={t('platform.leads.editNotesFor', { name: lead.name })}
          sx={{ ...BTN, alignSelf: 'flex-start' }}
          data-testid="lead-notes-edit"
        >
          {t('platform.leads.editNotes')}
        </EntButton>
      </div>
    </li>
  );
}
