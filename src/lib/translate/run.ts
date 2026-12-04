// The translation worker: takes what is waiting in the database, asks an engine, checks the answer, stores it.
// It holds no state of its own, so it can run from a button press, a schedule, or both at once (the database hands each waiting
// translation to one worker only, and refuses a result whose source text changed in the meantime).
import { baseCode } from './languages.ts';
import { checkTranslation } from './validate.ts';
import { EngineError, type Engine, type EngineErrorKind } from './engines/types.ts';

/** The one thing the worker needs from Supabase (a service-role client satisfies it). */
export interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

interface Job {
  entity: string;
  id: string;
  field: string;
  locale: string;
  sourceLocale: string;
  text: string;
  hash: string;
  restaurantId: string;
  maxLength: number;
}

export interface RunSummary {
  /** False when no engine is switched on: nothing was claimed. */
  enabled: boolean;
  engines: string[];
  claimed: number;
  applied: number;
  /** The source changed while translating (or the owner wrote that language): the result was thrown away. */
  stale: number;
  /** Stopped for good (a bad result, or too many tries) and shown to the owner as failed. */
  failed: number;
  /** Put back for a later try. */
  retried: number;
  /** No switched-on engine handles that language. */
  skipped: number;
}

export interface RunOptions {
  engines: Engine[];
  restaurantId?: string | null;
  /** Translations taken from the queue at a time. */
  batch?: number;
  /** Stop starting new work after this many milliseconds (a serverless function has a time limit). */
  budgetMs?: number;
  now?: () => number;
}

type Outcome = 'retry' | 'failed' | 'skipped' | 'later';

const group = (jobs: Job[]) => {
  const groups = new Map<string, Job[]>();
  for (const job of jobs) {
    const key = `${baseCode(job.sourceLocale)}>${baseCode(job.locale)}`;
    groups.set(key, [...(groups.get(key) ?? []), job]);
  }
  return groups;
};

/** What to do with a group that no engine could translate, from the kinds of errors they gave. */
function outcomeOf(kinds: EngineErrorKind[]): Outcome {
  if (kinds.length === 0 || kinds.every((k) => k === 'unsupported')) return 'skipped';
  if (kinds.includes('quota') && kinds.every((k) => k === 'quota' || k === 'unsupported')) return 'later';
  return 'retry';
}

/**
 * Translates the texts from the source language to the target language with the first engine that can, falling through to the next on any error.
 * When no engine handles the pair directly and neither side is English, it goes through English (two steps).
 * Returns the results, or the kinds of errors every engine gave.
 */
async function translateTexts(
  engines: Engine[], texts: string[], source: string, target: string, errors: { kind: EngineErrorKind; message: string }[],
): Promise<string[] | null> {
  const direct = async (from: string, to: string, input: string[]): Promise<string[] | null> => {
    for (const engine of engines) {
      if (!engine.supports(from, to)) continue;
      try {
        return await engine.translate(input, from, to);
      } catch (error) {
        const kind = error instanceof EngineError ? error.kind : 'transient';
        errors.push({ kind, message: error instanceof Error ? error.message : String(error) });
      }
    }
    return null;
  };

  const first = await direct(source, target, texts);
  if (first) return first;
  if (source === 'en' || target === 'en') return null;
  // Any engine that handles source to English and English to target can carry it through English.
  const toEnglish = await direct(source, 'en', texts);
  if (!toEnglish) return null;
  return direct('en', target, toEnglish);
}

export async function runTranslationBatch(client: RpcClient, options: RunOptions): Promise<RunSummary> {
  const now = options.now ?? Date.now;
  const deadline = now() + (options.budgetMs ?? 45_000);
  const batch = Math.max(1, Math.min(options.batch ?? 40, 100));
  const summary: RunSummary = { enabled: options.engines.length > 0, engines: options.engines.map((e) => e.name), claimed: 0, applied: 0, stale: 0, failed: 0, retried: 0, skipped: 0 };
  if (!summary.enabled) return summary;

  const report = async (job: Job, error: string, outcome: Outcome) => {
    await client.rpc('operator_translation_fail', { p_entity: job.entity, p_id: job.id, p_field: job.field, p_locale: job.locale, p_error: error, p_outcome: outcome });
    if (outcome === 'failed') summary.failed++;
    else if (outcome === 'skipped') summary.skipped++;
    else summary.retried++;
  };

  while (now() < deadline) {
    const claimed = await client.rpc('operator_translation_claim', { p_limit: batch, p_restaurant: options.restaurantId ?? null });
    if (claimed.error) throw new Error(`claim: ${claimed.error.message}`);
    const jobs = (claimed.data ?? []) as Job[];
    if (jobs.length === 0) break;
    summary.claimed += jobs.length;

    for (const [key, members] of group(jobs)) {
      if (now() >= deadline) {
        for (const job of members) await report(job, 'time-budget', 'later');
        continue;
      }
      const [source, target] = key.split('>') as [string, string];
      // The same text twice (a "Veg" on every dish) is translated once.
      const unique = [...new Set(members.map((j) => j.text))];
      const errors: { kind: EngineErrorKind; message: string }[] = [];
      const results = await translateTexts(options.engines, unique, source, target, errors);

      if (!results || results.length !== unique.length) {
        const outcome = outcomeOf(errors.map((e) => e.kind));
        const message = errors.map((e) => e.message).join(' | ').slice(0, 280) || 'no engine handles this language';
        for (const job of members) await report(job, message, outcome);
        continue;
      }
      const byText = new Map(unique.map((text, i) => [text, results[i]]));
      for (const job of members) {
        const verdict = checkTranslation({ source: job.text, output: byText.get(job.text), target, maxLength: job.maxLength });
        if (!verdict.ok) {
          await report(job, verdict.reason, 'failed');
          continue;
        }
        const applied = await client.rpc('operator_translation_apply', {
          p_entity: job.entity, p_id: job.id, p_field: job.field, p_locale: job.locale, p_hash: job.hash, p_text: verdict.text,
        });
        if (applied.error) await report(job, applied.error.message, 'retry');
        else if (applied.data === 'applied') summary.applied++;
        else summary.stale++;
      }
    }
    if (jobs.length < batch) break;
  }
  return summary;
}
