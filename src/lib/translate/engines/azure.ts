// Azure AI Translator (Microsoft). Free tier F0: 2 million characters a month, any language to any language, text is not stored.
// It needs an Azure account (a card is asked for at sign-up) and a Translator resource; the key stays on the server.
//   AZURE_TRANSLATOR_KEY       the resource's key
//   AZURE_TRANSLATOR_REGION    the resource's region, e.g. "centralindia" (needed for a regional resource)
//   AZURE_TRANSLATOR_ENDPOINT  optional, default https://api.cognitive.microsofttranslator.com
import { azureCode } from '../languages.ts';
import { EngineError, type Engine, type FetchLike } from './types.ts';

export interface AzureOptions {
  key: string;
  region?: string;
  endpoint?: string;
  fetch?: FetchLike;
}

const BATCH = 100; // texts per request (Azure allows 1,000 and 50,000 characters)

export function createAzureEngine(options: AzureOptions): Engine {
  const endpoint = (options.endpoint || 'https://api.cognitive.microsofttranslator.com').replace(/\/$/, '');
  const doFetch = options.fetch ?? (fetch as unknown as FetchLike);

  async function call(texts: string[], source: string, target: string): Promise<string[]> {
    const url = `${endpoint}/translate?api-version=3.0&from=${encodeURIComponent(azureCode(source))}&to=${encodeURIComponent(azureCode(target))}&textType=plain`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Ocp-Apim-Subscription-Key': options.key };
    if (options.region) headers['Ocp-Apim-Subscription-Region'] = options.region;
    let response;
    try {
      response = await doFetch(url, { method: 'POST', headers, body: JSON.stringify(texts.map((Text) => ({ Text }))), signal: AbortSignal.timeout(20_000) });
    } catch (error) {
      throw new EngineError('transient', `azure: ${(error as Error).message}`);
    }
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: { code?: number; message?: string } } | null;
      const code = body?.error?.code;
      const message = `azure ${response.status}${code ? ` ${code}` : ''}: ${body?.error?.message ?? ''}`.slice(0, 200);
      // 400035/400036/400019: the language is not one it knows. 403001/403002/403000 and 429001/429002: out of quota.
      if (response.status === 400 && (code === 400035 || code === 400036 || code === 400019 || code === 400023)) throw new EngineError('unsupported', message);
      if ((response.status === 403 && String(code).startsWith('4030')) || (response.status === 429 && String(code).startsWith('4290'))) throw new EngineError('quota', message);
      if (response.status === 401 || response.status === 403) throw new EngineError('auth', message);
      throw new EngineError('transient', message);
    }
    const json = (await response.json().catch(() => null)) as { translations?: { text?: string }[] }[] | null;
    if (!Array.isArray(json) || json.length !== texts.length) throw new EngineError('transient', 'azure: unexpected answer');
    return json.map((entry) => entry.translations?.[0]?.text ?? '');
  }

  return {
    name: 'azure',
    // Azure translates between any two of its languages; an unknown code is refused by the service (400036) and handled above.
    supports: (source, target) => source !== target,
    async translate(texts, source, target) {
      const out: string[] = [];
      for (let i = 0; i < texts.length; i += BATCH) out.push(...(await call(texts.slice(i, i + BATCH), source, target)));
      return out;
    },
  };
}
