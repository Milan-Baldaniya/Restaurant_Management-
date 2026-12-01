'use client';

import * as React from 'react';
import { EntButton, EntDialog, EntIcon } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { platformErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import { STATUSES, SWITCHES_OFF, type CustomerDetail, type CustomerPatch, type CustomerStatus } from '@/lib/platform/types';
import { AppSelect } from '@/components/ui/AppSelect';
import { Field, SourceSelect } from '../fields';
import { usePlatform } from '../PlatformProvider';
import { BTN, ErrorNote, Panel, StatusChip, px44 } from '../ui';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Form {
  name: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  source: string;
  notes: string;
  trialEndsAt: string;
}

/** The trial's last day as a plain date. It is stored at midday UTC, so every time zone shows the same day. */
const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');
const fromDateInput = (value: string) => (value ? `${value}T12:00:00Z` : null);

function formOf(customer: CustomerDetail): Form {
  const a = customer.account;
  return {
    name: customer.name,
    contactName: a.contactName ?? '',
    contactEmail: a.contactEmail ?? '',
    contactPhone: a.contactPhone ?? '',
    city: a.city ?? '',
    source: a.source ?? '',
    notes: a.notes ?? '',
    trialEndsAt: toDateInput(a.trialEndsAt),
  };
}

/** The status of the customer, with a confirmation before the two that switch their restaurant off. */
function StatusPanel({ customer, onChange }: { customer: CustomerDetail; onChange: (next: CustomerDetail) => void }) {
  const { t } = useLocale();
  const { notify } = usePlatform();
  const [pending, setPending] = React.useState<CustomerStatus | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  // The status being confirmed outlives the dialog's close fade, so the words do not blank before it is gone.
  const kept = React.useRef<CustomerStatus>('suspended');
  if (pending) kept.current = pending;

  const apply = async (status: CustomerStatus) => {
    setBusy(true);
    setProblem(null);
    try {
      onChange(await platform.setStatus(customer.id, status));
      notify(t('platform.crm.statusToast', { name: customer.name, status: t(`platform.status.${status}`) }));
      setPending(null);
    } catch (error) {
      setProblem(platformErrorText(t, error));
      setPending(null);
    } finally {
      setBusy(false);
    }
  };

  const choose = (value: string) => {
    const status = value as CustomerStatus;
    if (status === customer.account.status) return;
    if (SWITCHES_OFF.includes(status)) setPending(status);
    else void apply(status);
  };

  const off = SWITCHES_OFF.includes(customer.account.status);
  return (
    <Panel title={t('platform.crm.statusTitle')} note={t('platform.crm.statusNote')} data-testid="status-panel">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-4">
          <div className="w-full max-w-xs">
            <AppSelect
              label={t('platform.crm.status')}
              value={customer.account.status}
              onChange={choose}
              disabled={busy}
              options={STATUSES.map((s) => ({ value: s, label: t(`platform.status.${s}`) }))}
              data-testid="crm-status"
            />
          </div>
          <div className="flex min-h-14 items-center">
            <StatusChip status={customer.account.status} />
          </div>
        </div>
        {off ? (
          <p className="m-0 flex items-start gap-2 text-m3-body-medium text-on-surface-variant" data-testid="status-off-note">
            <EntIcon name="pause_circle" size={20} className="mt-0.5 shrink-0" />
            {t('platform.crm.offNote')}
          </p>
        ) : null}
        {problem ? <ErrorNote>{problem}</ErrorNote> : null}
      </div>

      <EntDialog
        open={pending !== null}
        destructive
        title={t(`platform.crm.confirm.${kept.current === 'churned' ? 'churned' : 'suspended'}Title`, { name: customer.name })}
        onClose={() => setPending(null)}
        actions={
          <>
            <EntButton variant="text" onClick={() => setPending(null)} sx={{ minHeight: px44 }} data-testid="status-cancel">
              {t('platform.common.cancel')}
            </EntButton>
            <EntButton onClick={() => void apply(kept.current)} loading={busy} sx={{ minHeight: px44 }} data-testid="status-confirm">
              {t(`platform.crm.confirm.${kept.current === 'churned' ? 'churned' : 'suspended'}Action`)}
            </EntButton>
          </>
        }
        data-testid="status-dialog"
      >
        <div className="flex flex-col gap-3">
          <p className="m-0">{t('platform.crm.confirm.body', { name: customer.name })}</p>
          <p className="m-0">{t('platform.crm.confirm.undo')}</p>
        </div>
      </EntDialog>
    </Panel>
  );
}

/**
 * The company's private record of a customer: who to talk to, where they are, where they came from, notes and the end of their trial.
 * Nothing here is visible to the restaurant. A save sends only what changed.
 */
export function CrmSection({ customer, onChange }: { customer: CustomerDetail; onChange: (next: CustomerDetail) => void }) {
  const { t } = useLocale();
  const { notify } = usePlatform();
  const saved = React.useMemo(() => formOf(customer), [customer]);
  const [form, setForm] = React.useState<Form>(saved);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const [attempted, setAttempted] = React.useState(false);

  // A saved record (or one reloaded from the server) replaces what is in the boxes.
  React.useEffect(() => setForm(saved), [saved]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setProblem(null);
  };

  const dirty = (Object.keys(form) as (keyof Form)[]).some((key) => (key === 'notes' ? form.notes !== saved.notes : form[key].trim() !== saved[key].trim()));

  const errors = {
    name: form.name.trim() ? undefined : t('platform.new.nameRequired'),
    contactEmail: form.contactEmail.trim() && !EMAIL_PATTERN.test(form.contactEmail.trim()) ? t('signIn.emailInvalid') : undefined,
  };
  const invalid = Boolean(errors.name || errors.contactEmail);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !dirty) return;
    setAttempted(true);
    if (invalid) return;
    const patch: CustomerPatch = {};
    if (form.name.trim() !== saved.name.trim()) patch.name = form.name.trim();
    if (form.contactName.trim() !== saved.contactName.trim()) patch.contactName = form.contactName.trim() || null;
    if (form.contactEmail.trim() !== saved.contactEmail.trim()) patch.contactEmail = form.contactEmail.trim() || null;
    if (form.contactPhone.trim() !== saved.contactPhone.trim()) patch.contactPhone = form.contactPhone.trim() || null;
    if (form.city.trim() !== saved.city.trim()) patch.city = form.city.trim() || null;
    if (form.source !== saved.source) patch.source = form.source || null;
    if (form.notes !== saved.notes) patch.notes = form.notes;
    if (form.trialEndsAt !== saved.trialEndsAt) patch.trialEndsAt = fromDateInput(form.trialEndsAt);
    setBusy(true);
    setProblem(null);
    try {
      onChange(await platform.updateCustomer(customer.id, patch));
      setAttempted(false);
      notify(t('platform.crm.savedToast', { name: form.name.trim() || customer.name }));
    } catch (error) {
      setProblem(platformErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  const revert = () => {
    setForm(saved);
    setAttempted(false);
    setProblem(null);
  };

  return (
    <>
      <StatusPanel customer={customer} onChange={onChange} />

      <Panel title={t('platform.crm.title')} note={t('platform.crm.note')} data-testid="crm-panel">
        <form noValidate onSubmit={save} aria-label={t('platform.crm.title')} className="flex flex-col gap-5" data-testid="crm-form">
          <Field id="crm-name" label={t('platform.crm.businessName')} value={form.name} onChange={(v) => set('name', v)} error={attempted ? errors.name : undefined} max={80} required />
          <div className="grid gap-5 m3-medium:grid-cols-2">
            <Field id="crm-contact-name" label={t('platform.crm.contactName')} value={form.contactName} onChange={(v) => set('contactName', v)} max={120} icon="badge" autoComplete="off" />
            <Field id="crm-contact-email" label={t('platform.crm.contactEmail')} value={form.contactEmail} onChange={(v) => set('contactEmail', v)} error={attempted || form.contactEmail ? errors.contactEmail : undefined} type="email" max={200} icon="mail" autoComplete="off" />
            <Field id="crm-contact-phone" label={t('platform.crm.contactPhone')} value={form.contactPhone} onChange={(v) => set('contactPhone', v)} type="tel" inputMode="tel" max={40} icon="call" autoComplete="off" />
            <Field id="crm-city" label={t('platform.crm.city')} value={form.city} onChange={(v) => set('city', v)} max={60} icon="location_on" autoComplete="off" />
            <SourceSelect value={form.source} onChange={(v) => set('source', v)} />
            <Field id="crm-trial" label={t('platform.crm.trialEnds')} value={form.trialEndsAt} onChange={(v) => set('trialEndsAt', v)} type="date" shrink hint={t('platform.crm.trialHint')} />
          </div>
          <Field id="crm-notes" label={t('platform.crm.notes')} value={form.notes} onChange={(v) => set('notes', v)} multiline rows={5} max={5000} counter={5000} hint={t('platform.crm.notesHint')} />

          {problem ? <ErrorNote data-testid="crm-error">{problem}</ErrorNote> : null}

          <div className="flex flex-wrap items-center gap-2">
            <EntButton type="submit" icon="save" loading={busy} disabled={!dirty} sx={BTN} data-testid="crm-save">
              {t('platform.common.save')}
            </EntButton>
            {dirty ? (
              <EntButton variant="text" onClick={revert} disabled={busy} sx={BTN} data-testid="crm-revert">
                {t('platform.crm.revert')}
              </EntButton>
            ) : (
              <span className="text-m3-body-medium text-on-surface-variant" role="status">
                {t('platform.crm.upToDate')}
              </span>
            )}
          </div>
        </form>
      </Panel>
    </>
  );
}
