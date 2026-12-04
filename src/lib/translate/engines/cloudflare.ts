// Cloudflare Workers AI over its REST API. Free allowance: 10,000 "neurons" a day on the free plan (no payment card is needed to
// make an account; the page that states it did not say whether a card is asked for later). Two models are used:
//   @cf/ai4bharat/indictrans2-en-indic-1B  English to 22+ Indian languages. Best quality for Gujarati, Hindi, Marathi, Tamil, ... English source only.
//   @cf/meta/m2m100-1.2b                   about 100 languages in any direction. Used for everything IndicTrans2 cannot do.
//   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN   a token with "Workers AI - Read" and "Workers AI - Edit"
//
// Cloudflare's model pages do not say what the JSON answer looks like or whether several texts can be sent at once, so the answer is
// read defensively (several likely shapes) and every text is its own request. A shape nobody expected becomes a retry, never a wrong text.
import { INDICTRANS2, M2M100, baseCode } from '../languages.ts';
import { EngineError, type Engine, type FetchLike } from './types.ts';

export interface CloudflareOptions {
  accountId: string;
  token: string;
  fetch?: FetchLike;
  /** Requests in flight at once (the limit for translation is 720 a minute). */
  concurrency?: number;
}

const INDIC_MODEL = '@cf/ai4bharat/indictrans2-en-indic-1B';
const M2M_MODEL = '@cf/meta/m2m100-1.2b';

/** The translated text out of whatever shape the answer has, or null. */
export function readTranslation(json: unknown): string | null {
  const root = (json as { result?: unknown } | null)?.result ?? json;
  const candidates = [
    (root as Record<string, unknown> | null)?.translations,
    (root as Record<string, unknown> | null)?.translated_text,
    (root as Record<string, unknown> | null)?.translation,
    (root as Record<string, unknown> | null)?.text,
  ];
  for (const candidate of candidates) {
    const first = Array.isArray(candidate) ? candidate[0] : candidate;
    if (typeof first === 'string' && first.trim()) return first;
    if (first && typeof first === 'object') {
      const o = first as Record<string, unknown>;
      for (const key of ['text', 'translated_text', 'translation']) if (typeof o[key] === 'string' && (o[key] as string).trim()) return o[key] as string;
    }
  }
  return null;
}

export function createCloudflareEngine(options: CloudflareOptions): Engine {
  const doFetch = options.fetch ?? (fetch as unknown as FetchLike);
  const concurrency = Math.max(1, options.concurrency ?? 4);

  const modelFor = (source: string, target: string): { model: string; body: (text: string) => Record<string, string> } | null => {
    const s = baseCode(source);
    const t = baseCode(target);
    if (s === t) return null;
    if (s === 'en' && INDICTRANS2[t]) return { model: INDIC_MODEL, body: (text) => ({ text, target_language: INDICTRANS2[t]! }) };
    if (M2M100.has(s) && M2M100.has(t)) return { model: M2M_MODEL, body: (text) => ({ text, source_lang: s, target_lang: t }) };
    return null;
  };

  async function one(model: string, body: Record<string, string>): Promise<string> {
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(options.accountId)}/ai/run/${model}`;
    let response;
    try {
      response = await doFetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${options.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25_000),
      });
    } catch (error) {
      throw new EngineError('transient', `cloudflare: ${(error as Error).message}`);
    }
    const json = (await response.json().catch(() => null)) as { success?: boolean; errors?: { code?: number; message?: string }[] } | null;
    if (!response.ok || json?.success === false) {
      const detail = json?.errors?.[0];
      const message = `cloudflare ${response.status}${detail?.code ? ` ${detail.code}` : ''}: ${detail?.message ?? ''}`.slice(0, 200);
      // 4006: "you have used up your daily free allocation"; the allowance resets at 00:00 UTC. Other 429s are plain overload.
      if (detail?.code === 4006 || /free allocation|neurons/i.test(detail?.message ?? '')) throw new EngineError('quota', message);
      if (response.status === 401 || response.status === 403) throw new EngineError('auth', message);
      if (response.status === 400 || response.status === 422) throw new EngineError('unsupported', message);
      throw new EngineError('transient', message);
    }
    const text = readTranslation(json);
    if (text === null) throw new EngineError('transient', 'cloudflare: unexpected answer');
    return text;
  }

  return {
    name: 'cloudflare',
    supports: (source, target) => modelFor(source, target) !== null,
    async translate(texts, source, target) {
      const plan = modelFor(source, target);
      if (!plan) throw new EngineError('unsupported', `cloudflare: no model for ${source} to ${target}`);
      const out = new Array<string>(texts.length);
      let next = 0;
      let failure: unknown = null;
      const worker = async () => {
        while (failure === null) {
          const i = next++;
          if (i >= texts.length) return;
          try {
            out[i] = await one(plan.model, plan.body(texts[i]!));
          } catch (error) {
            failure = error;
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(concurrency, texts.length) }, worker));
      if (failure) throw failure;
      return out;
    },
  };
}
