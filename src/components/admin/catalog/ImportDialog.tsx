'use client';

import * as React from 'react';
import { EntButton, EntIcon } from '@/design-system/ent';
import { useLocale, type MessageKey } from '@/i18n';
import type { MenuImportResult } from '@/lib/services';
import { CatalogDialog } from './CatalogDialog';
import { FormAlert } from './FormAlert';
import { IMPORT_CHUNK, MAX_IMPORT_ROWS, downloadCsv, readImport, templateCsv, type ImportDraft } from './csv';
import { px44 } from './catalog-utils';

const REASON: Record<string, MessageKey> = {
  'category-invalid': 'adminCatalog.import.reasonCategory',
  'name-invalid': 'adminCatalog.import.reasonName',
  'price-invalid': 'adminCatalog.import.reasonPrice',
  'row-invalid': 'adminCatalog.import.reasonRow',
};

const PREVIEW_ROWS = 5;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

type Stage = 'choose' | 'preview' | 'importing' | 'result';

/** A file as text. UTF-8 first (what a modern export writes, BOM or not); a file saved by an older Excel is read as Windows-1252. */
async function textOf(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const text = new TextDecoder('utf-8').decode(buffer);
  return text.includes('�') ? new TextDecoder('windows-1252').decode(buffer) : text;
}

interface Summary {
  categoriesCreated: number;
  created: number;
  updated: number;
  /** Spreadsheet row (the header is row 1) and the service's reason. */
  errors: { row: number; reason: string }[];
}

/**
 * Bring many dishes in from a spreadsheet saved as CSV: pick the file, see what was read and what looks wrong, import, and read what
 * happened. The file is parsed here in the browser; the service takes up to 500 rows a call, so a larger file goes in several calls
 * and their answers are added up. A row the service refuses is skipped and listed by its row in the spreadsheet; it never blocks the
 * good ones, and a file imported twice updates the same dishes rather than duplicating them.
 */
export function ImportDialog({
  open,
  onClose,
  importRows,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  /** One call of at most 500 rows to the service. */
  importRows: (rows: ImportDraft['rows']) => Promise<MenuImportResult>;
  /** Something was imported (even if the file stopped part-way): the page reloads the menu. */
  onImported: (summary: Summary) => void;
}) {
  const { t, number } = useLocale();
  const [stage, setStage] = React.useState<Stage>('choose');
  const [fileName, setFileName] = React.useState('');
  const [draft, setDraft] = React.useState<ImportDraft | null>(null);
  const [problem, setProblem] = React.useState<{ key: MessageKey; vars?: Record<string, string | number> } | null>(null);
  const [progress, setProgress] = React.useState({ done: 0, total: 0 });
  const [summary, setSummary] = React.useState<Summary | null>(null);
  const [stopped, setStopped] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);

  const importing = stage === 'importing';

  const take = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    setDraft(null);
    setStage('choose');
    setFileName(file.name);
    if (!/\.(csv|txt)$/i.test(file.name) && !/csv|text\/plain/.test(file.type)) return setProblem({ key: 'adminCatalog.import.notCsv' });
    if (file.size > MAX_FILE_BYTES) return setProblem({ key: 'adminCatalog.import.tooMany', vars: { count: '5,000+', max: number(MAX_IMPORT_ROWS) } });
    try {
      const read = readImport(await textOf(file));
      if (read.missingColumns.length > 0) return setProblem({ key: 'adminCatalog.import.missingColumns', vars: { columns: read.missingColumns.join(', ') } });
      if (read.rows.length === 0) return setProblem({ key: 'adminCatalog.import.empty' });
      if (read.rows.length > MAX_IMPORT_ROWS) return setProblem({ key: 'adminCatalog.import.tooMany', vars: { count: number(read.rows.length), max: number(MAX_IMPORT_ROWS) } });
      if (read.unclosedQuote) return setProblem({ key: 'adminCatalog.import.unclosedQuote' });
      setDraft(read);
      setStage('preview');
    } catch {
      setProblem({ key: 'adminCatalog.import.notCsv' });
    }
  };

  const start = async () => {
    if (!draft || importing) return;
    setStage('importing');
    setStopped(false);
    const total = draft.rows.length;
    const sum: Summary = { categoriesCreated: 0, created: 0, updated: 0, errors: [] };
    setProgress({ done: 0, total });
    let done = 0;
    try {
      for (let at = 0; at < total; at += IMPORT_CHUNK) {
        const part = draft.rows.slice(at, at + IMPORT_CHUNK);
        const answer = await importRows(part);
        sum.categoriesCreated += answer.categoriesCreated;
        sum.created += answer.created;
        sum.updated += answer.updated;
        // The service numbers rows within the call; the owner thinks in the spreadsheet's rows.
        for (const e of answer.errors) sum.errors.push({ row: draft.sheetRows[at + e.row - 1] ?? at + e.row + 1, reason: e.reason });
        done += part.length;
        setProgress({ done, total });
      }
    } catch {
      setStopped(true);
    }
    sum.errors.sort((a, b) => a.row - b.row);
    setSummary(sum);
    setStage('result');
    if (done > 0 || sum.created + sum.updated > 0) onImported(sum);
  };

  const reset = () => {
    setStage('choose');
    setDraft(null);
    setSummary(null);
    setProblem(null);
    setFileName('');
    setStopped(false);
  };

  const preview = draft?.rows.slice(0, PREVIEW_ROWS) ?? [];
  const cellClass = 'px-2 py-2 text-start align-top';

  return (
    <CatalogDialog
      open={open}
      title={t('adminCatalog.import.title')}
      onClose={() => {
        if (!importing) onClose();
      }}
      data-testid="import-dialog"
      actions={
        <>
          {stage === 'result' ? (
            <>
              <EntButton variant="text" onClick={reset} sx={{ minHeight: px44, marginInlineEnd: 'auto' }} data-testid="import-another">
                {t('adminCatalog.import.another')}
              </EntButton>
              <EntButton onClick={onClose} sx={{ minHeight: px44 }} data-testid="import-close">
                {t('adminCatalog.shared.done')}
              </EntButton>
            </>
          ) : (
            <>
              <EntButton variant="text" onClick={onClose} disabled={importing} sx={{ minHeight: px44 }} data-testid="import-cancel">
                {t('adminCatalog.shared.cancel')}
              </EntButton>
              <EntButton onClick={() => void start()} disabled={stage !== 'preview'} loading={importing} sx={{ minHeight: px44 }} data-testid="import-start">
                {draft ? t('adminCatalog.import.start', { count: number(draft.rows.length) }) : t('adminCatalog.menu.importCsv')}
              </EntButton>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4 pt-2 text-on-surface">
        {stage === 'result' && summary ? (
          <div className="flex flex-col gap-4" data-testid="import-result" role="status">
            <h3 className="m-0 text-m3-title-medium">{t('adminCatalog.import.resultTitle')}</h3>
            {stopped ? <FormAlert>{t('adminCatalog.import.failed')}</FormAlert> : null}
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 rounded-m3-lg bg-surface-container p-4 text-m3-body-large">
              {(
                [
                  ['resultAdded', summary.created, 'import-added'],
                  ['resultUpdated', summary.updated, 'import-updated'],
                  ['resultCategories', summary.categoriesCreated, 'import-categories'],
                  ['resultSkipped', summary.errors.length, 'import-skipped'],
                ] as const
              ).map(([key, value, testId]) => (
                <React.Fragment key={key}>
                  <dt>{t(`adminCatalog.import.${key}`)}</dt>
                  <dd className="m-0 text-end font-medium tabular-nums" data-testid={testId}>
                    {number(value)}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
            {summary.errors.length === 0 && !stopped ? (
              <p className="m-0 flex items-center gap-2 text-m3-body-medium">
                <EntIcon name="check_circle" size={20} />
                {t('adminCatalog.import.allGood')}
              </p>
            ) : null}
            {summary.errors.length > 0 ? (
              <section className="flex flex-col gap-2" aria-labelledby="import-errors-title">
                <h3 id="import-errors-title" className="m-0 text-m3-title-small">
                  {t('adminCatalog.import.errorsTitle')}
                </h3>
                <ul tabIndex={0} aria-labelledby="import-errors-title" className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-y-auto p-0" data-testid="import-errors">
                  {summary.errors.map((e, i) => (
                    <li key={`${e.row}-${i}`} className="flex items-start gap-2 text-m3-body-medium" data-testid="import-error-row" data-row={e.row}>
                      <EntIcon name="error" size={20} className="mt-0.5 text-error" />
                      <span>{t('adminCatalog.import.problemRow', { row: number(e.row), reason: t(REASON[e.reason] ?? 'adminCatalog.import.reasonRow') })}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : (
          <>
            <p className="m-0 text-m3-body-medium text-on-surface-variant">{t('adminCatalog.import.intro')}</p>
            <div>
              <EntButton variant="text" icon="download" onClick={() => downloadCsv('menu-template.csv', templateCsv())} sx={{ minHeight: px44 }} data-testid="import-template">
                {t('adminCatalog.import.template')}
              </EntButton>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void take(e.dataTransfer.files[0]);
              }}
              className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-m3-lg border-2 border-dashed px-4 py-4 text-center focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-secondary ${
                dragging ? 'border-primary bg-primary-container text-on-primary-container' : 'border-outline bg-surface-container-low text-on-surface'
              }`}
            >
              <EntIcon name="upload_file" size={24} />
              <span className="text-m3-label-large font-medium">{draft && fileName ? fileName : t('adminCatalog.import.chooseFile')}</span>
              <span className="text-m3-body-small text-on-surface-variant">{draft ? t('adminCatalog.import.changeFile') : t('adminCatalog.import.chooseHint')}</span>
              <input
                ref={input}
                type="file"
                accept=".csv,text/csv,text/plain"
                className="sr-only"
                aria-label={t('adminCatalog.import.fileLabel')}
                data-testid="import-file"
                disabled={importing}
                onChange={(e) => {
                  void take(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>

            {problem ? <FormAlert>{t(problem.key, problem.vars)}</FormAlert> : null}

            {draft && stage !== 'result' ? (
              <section className="flex flex-col gap-3" aria-labelledby="import-preview-title" data-testid="import-preview">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 id="import-preview-title" className="m-0 text-m3-title-small">
                    {t('adminCatalog.import.previewTitle')}
                  </h3>
                  <p className="m-0 text-m3-body-medium" data-testid="import-rowcount">
                    {t('adminCatalog.import.rowsFound', { count: number(draft.rows.length) })}
                  </p>
                </div>
                {/* A scrolling area is reachable from the keyboard, and named, so a narrow window can still read every column. */}
                <div tabIndex={0} role="region" aria-labelledby="import-preview-title" className="overflow-x-auto rounded-m3-lg border border-outline-variant">
                  <table className="w-full min-w-[34rem] border-collapse text-m3-body-small" data-testid="import-preview-table">
                    <thead>
                      <tr className="bg-surface-container text-on-surface-variant">
                        {(['colRow', 'colCategory', 'colName', 'colPrice', 'colDiet', 'colAvailable', 'colPopular'] as const).map((key) => (
                          <th key={key} scope="col" className={`${cellClass} font-medium`}>
                            {t(`adminCatalog.import.${key}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, i) => (
                        <tr key={i} className="border-t border-outline-variant">
                          <td className={`${cellClass} tabular-nums`}>{number(draft.sheetRows[i])}</td>
                          <td className={cellClass}>{row.category}</td>
                          <td className={cellClass}>{row.name}</td>
                          <td className={`${cellClass} tabular-nums`}>{String(row.price)}</td>
                          <td className={cellClass}>{row.dietary ?? ''}</td>
                          <td className={cellClass}>{row.available === undefined ? '' : String(row.available)}</td>
                          <td className={cellClass}>{row.popular === undefined ? '' : String(row.popular)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {draft.rows.length > PREVIEW_ROWS ? (
                  <p className="m-0 text-m3-body-small text-on-surface-variant">{t('adminCatalog.import.previewNote', { shown: PREVIEW_ROWS, total: number(draft.rows.length) })}</p>
                ) : null}

                {draft.problems.length > 0 ? (
                  <div className="flex flex-col gap-2 rounded-m3-lg bg-error-container p-4 text-on-error-container" data-testid="import-problems">
                    <p className="m-0 flex items-center gap-2 text-m3-title-small">
                      <EntIcon name="warning" size={20} />
                      {t('adminCatalog.import.problemsTitle', { count: number(draft.problems.length) })}
                    </p>
                    <ul className="m-0 flex list-none flex-col gap-1 p-0 text-m3-body-medium">
                      {draft.problems.slice(0, 8).map((p) => (
                        <li key={p.row}>{t('adminCatalog.import.problemRow', { row: number(p.row), reason: t(REASON[p.reason]) })}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            {importing ? (
              <p className="m-0 text-m3-body-medium" role="status" data-testid="import-progress">
                {t('adminCatalog.import.importing', { done: number(progress.done), total: number(progress.total) })}
              </p>
            ) : null}
          </>
        )}
      </div>
    </CatalogDialog>
  );
}
