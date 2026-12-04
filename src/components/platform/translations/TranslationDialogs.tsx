'use client';

import * as React from 'react';
import { EntButton, EntDialog } from '@/design-system/ent';
import { useLocale } from '@/i18n';
import { translationErrorText } from '@/lib/platform/errors';
import { platform } from '@/lib/platform/service';
import { TRANSLATION_MAX, type TranslationEntry } from '@/lib/platform/types';
import { AppSelect } from '@/components/ui/AppSelect';
import { Field } from '../fields';
import { ErrorNote, px44 } from '../ui';
import { ENGINE_LANGUAGES, useLanguageNames } from './useLanguageNames';

/** The value while a dialog fades out, so the words in it do not blank before it is gone. */
function useLast<T>(value: T | null): T | null {
  const last = React.useRef<T | null>(null);
  if (value) last.current = value;
  return last.current;
}

/** The one-line confirmation after a save: what was done, then how many automatic translations in menus were brought up to date. */
export function useSavedMessage() {
  const { t, number } = useLocale();
  return (lead: 'saved' | 'added', refreshed: number) => {
    const rest =
      refreshed <= 0 ? t('platform.translations.refreshedNone') : refreshed === 1 ? t('platform.translations.refreshedOne') : t('platform.translations.refreshedMany', { count: number(refreshed) });
    return `${t(`platform.translations.${lead}`)} ${rest}`;
  };
}

/** The original wording, shown so the person correcting a translation can see what it has to say. */
function OriginalText({ language, locale, text }: { language: string; locale: string; text: string }) {
  const { t } = useLocale();
  return (
    <div className="flex flex-col gap-1 rounded-m3-md bg-surface-container-highest p-3">
      <p className="m-0 text-m3-label-medium text-on-surface-variant">{t('platform.translations.originalIn', { language })}</p>
      <p lang={locale} className="m-0 break-words text-m3-body-large text-on-surface" data-testid="tm-edit-source">
        {text}
      </p>
    </div>
  );
}

/** Corrects the wording of one entry. Saving confirms it too: a person who has just written it has checked it. */
export function EditTranslationDialog({ entry, onClose, onSaved }: { entry: TranslationEntry | null; onClose: () => void; onSaved: (refreshed: number) => void }) {
  const { t } = useLocale();
  const languages = useLanguageNames();
  const shown = useLast(entry);
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!entry) return;
    setText(entry.text);
    setProblem(null);
    setBusy(false);
  }, [entry]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || busy) return;
    if (!text.trim()) return setProblem(t('platform.translations.textRequired'));
    setBusy(true);
    setProblem(null);
    try {
      const result = await platform.saveTranslation({ sourceLocale: shown.sourceLocale, targetLocale: shown.targetLocale, sourceText: shown.sourceText, text, verified: true });
      onSaved(result.refreshed);
    } catch (error) {
      setProblem(translationErrorText(t, error, languages.name(shown.targetLocale)));
    } finally {
      setBusy(false);
    }
  };

  const target = shown ? languages.name(shown.targetLocale) : '';
  return (
    <EntDialog
      open={entry !== null}
      title={t('platform.translations.editTitle')}
      onClose={busy ? undefined : onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="tm-edit-cancel">
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton type="submit" form="tm-edit-form" loading={busy} sx={{ minHeight: px44, height: 'auto', whiteSpace: 'normal' }} data-testid="tm-edit-submit">
            {t('platform.translations.saveChecked')}
          </EntButton>
        </>
      }
      data-testid="tm-edit-dialog"
    >
      <form id="tm-edit-form" noValidate onSubmit={save} className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('platform.translations.editLead')}</p>
        {shown ? <OriginalText language={languages.name(shown.sourceLocale)} locale={shown.sourceLocale} text={shown.sourceText} /> : null}
        <Field
          id="tm-edit-text"
          label={t('platform.translations.translationIn', { language: target })}
          value={text}
          onChange={setText}
          hint={t('platform.translations.translationHint')}
          invalid={problem !== null}
          max={TRANSLATION_MAX.text}
          counter={TRANSLATION_MAX.text}
          multiline
          rows={3}
          required
          autoComplete="off"
        />
        {problem ? <ErrorNote data-testid="tm-edit-error">{problem}</ErrorNote> : null}
      </form>
    </EntDialog>
  );
}

/** A new entry written by hand: both languages, the original text and its translation. An entry that already exists is replaced. */
export function AddTranslationDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (refreshed: number) => void }) {
  const { t } = useLocale();
  const languages = useLanguageNames();
  const [sourceLocale, setSourceLocale] = React.useState('en');
  const [targetLocale, setTargetLocale] = React.useState('hi');
  const [sourceText, setSourceText] = React.useState('');
  const [text, setText] = React.useState('');
  const [attempted, setAttempted] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<{ message: string; field: 'source' | 'text' | null } | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setSourceLocale('en');
    setTargetLocale('hi');
    setSourceText('');
    setText('');
    setAttempted(false);
    setBusy(false);
    setProblem(null);
  }, [open]);

  const sourceOptions = React.useMemo(() => languages.options(ENGINE_LANGUAGES, { first: ['en', 'hi', 'gu', 'mr'] }), [languages]);
  const targetOptions = React.useMemo(() => languages.options(ENGINE_LANGUAGES, { exclude: sourceLocale }), [languages, sourceLocale]);

  const chooseSource = (value: string) => {
    setSourceLocale(value);
    // The two languages must differ: when the new original language is the one chosen to translate into, move that one on.
    if (value === targetLocale) setTargetLocale(value === 'hi' ? 'en' : 'hi');
  };

  const sourceProblem = sourceText.trim() ? undefined : t('platform.translations.sourceRequired');
  const textProblem = text.trim() ? undefined : t('platform.translations.textRequired');

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (sourceProblem || textProblem) return;
    setBusy(true);
    setProblem(null);
    try {
      const result = await platform.saveTranslation({ sourceLocale, targetLocale, sourceText, text, verified: true });
      onSaved(result.refreshed);
    } catch (error) {
      setProblem({ message: translationErrorText(t, error, languages.name(targetLocale)), field: 'text' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={open}
      title={t('platform.translations.addTitle')}
      onClose={busy ? undefined : onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="tm-add-cancel">
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton type="submit" form="tm-add-form" loading={busy} sx={{ minHeight: px44, height: 'auto', whiteSpace: 'normal' }} data-testid="tm-add-submit">
            {t('platform.translations.addSubmit')}
          </EntButton>
        </>
      }
      data-testid="tm-add-dialog"
    >
      <form id="tm-add-form" noValidate onSubmit={create} className="flex flex-col gap-4 pt-2">
        <p className="m-0">{t('platform.translations.addLead')}</p>
        <div className="grid grid-cols-1 gap-4 m3-medium:grid-cols-2">
          <AppSelect label={t('platform.translations.sourceLanguage')} value={sourceLocale} onChange={chooseSource} options={sourceOptions} data-testid="tm-add-source-locale" />
          <AppSelect label={t('platform.translations.targetLanguage')} value={targetLocale} onChange={setTargetLocale} options={targetOptions} data-testid="tm-add-target-locale" />
        </div>
        <Field
          id="tm-add-source"
          label={t('platform.translations.sourceText')}
          value={sourceText}
          onChange={setSourceText}
          hint={t('platform.translations.sourceTextHint')}
          error={attempted ? sourceProblem : undefined}
          max={TRANSLATION_MAX.source}
          counter={TRANSLATION_MAX.source}
          required
          autoComplete="off"
        />
        <Field
          id="tm-add-text"
          label={t('platform.translations.translationIn', { language: languages.name(targetLocale) })}
          value={text}
          onChange={setText}
          hint={t('platform.translations.translationHint')}
          error={attempted ? textProblem : undefined}
          invalid={problem?.field === 'text'}
          max={TRANSLATION_MAX.text}
          counter={TRANSLATION_MAX.text}
          multiline
          rows={3}
          required
          autoComplete="off"
        />
        {problem ? <ErrorNote data-testid="tm-add-error">{problem.message}</ErrorNote> : null}
      </form>
    </EntDialog>
  );
}

/** Asks before an entry is forgotten, and says what that does not touch: menus keep the text they already have. */
export function DeleteTranslationDialog({ entry, onClose, onDeleted }: { entry: TranslationEntry | null; onClose: () => void; onDeleted: () => void }) {
  const { t } = useLocale();
  const languages = useLanguageNames();
  const shown = useLast(entry);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!entry) return;
    setBusy(false);
    setProblem(null);
  }, [entry]);

  const remove = async () => {
    if (!shown || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await platform.deleteTranslation(shown);
      onDeleted();
    } catch (error) {
      setProblem(translationErrorText(t, error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <EntDialog
      open={entry !== null}
      destructive
      title={t('platform.translations.deleteTitle')}
      onClose={busy ? undefined : onClose}
      actions={
        <>
          <EntButton variant="text" onClick={onClose} disabled={busy} sx={{ minHeight: px44 }} data-testid="tm-delete-cancel">
            {t('platform.common.cancel')}
          </EntButton>
          <EntButton variant="text" loading={busy} onClick={() => void remove()} sx={{ minHeight: px44 }} data-testid="tm-delete-confirm">
            {t('platform.translations.deleteConfirm')}
          </EntButton>
        </>
      }
      data-testid="tm-delete-dialog"
    >
      <div className="flex flex-col gap-3">
        <p className="m-0">{shown ? t('platform.translations.deleteBody', { source: shown.sourceText, language: languages.name(shown.targetLocale) }) : ''}</p>
        {problem ? <ErrorNote data-testid="tm-delete-error">{problem}</ErrorNote> : null}
      </div>
    </EntDialog>
  );
}
