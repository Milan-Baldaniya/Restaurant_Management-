'use client';

import * as React from 'react';
import { EntButton, EntDialog } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { LEAD_LIMITS } from '@/lib/leads';
import { platform } from '@/lib/platform/service';
import type { LeadRow } from '@/lib/platform/types';
import { Field } from '../fields';
import { ErrorNote, px44 } from '../ui';
import { leadErrorText } from './leadText';

/** The value while a dialog fades out, so the words in it do not blank before it is gone. */
function useLast<T>(value: T | null): T | null {
  const last = React.useRef<T | null>(null);
  if (value) last.current = value;
  return last.current;
}

/** The company's own notes on one lead (what was said, when to call again). Saving keeps the lead's status as it was. */
export function LeadNotesDialog({ lead, onClose, onSaved }: { lead: LeadRow | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useLocale();
  const shown = useLast(lead);
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!lead) return;
    setText(lead.notes);
    setProblem(null);
    setBusy(false);
  }, [lead]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || busy) return;
    const notes = text.trim();
    // Nothing was changed: there is nothing to save.
    if (notes === shown.notes) return onClose();
    setBusy(true);
    setProblem(null);
    try {
      // No status: the state stays whatever it is now, even if someone else moved the lead while this dialog was open.
      await platform.setLeadStatus(shown.id, null, notes);
      onSaved();
    } catch (error) {
      setProblem(leadErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={lead !== null}
      title={t('platform.leads.notesTitle', { name: shown?.name ?? '' })}
      onClose={busy ? undefined : onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="lead-notes-cancel">
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton type="submit" form="lead-notes-form" loading={busy} sx={{ minHeight: px44, height: 'auto', whiteSpace: 'normal' }} data-testid="lead-notes-save">
            {t('platform.common.save')}
          </EntButton>
        </>
      }
      data-testid="lead-notes-dialog"
    >
      <form id="lead-notes-form" noValidate onSubmit={save} className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('platform.leads.notesLead')}</p>
        <Field
          id="lead-notes-text"
          label={t('platform.leads.notes')}
          value={text}
          onChange={setText}
          hint={t('platform.leads.notesHint')}
          invalid={problem !== null}
          max={LEAD_LIMITS.notes}
          counter={LEAD_LIMITS.notes}
          multiline
          rows={5}
          autoComplete="off"
        />
        {problem ? <ErrorNote data-testid="lead-notes-error">{problem}</ErrorNote> : null}
      </form>
    </EntDialog>
  );
}
