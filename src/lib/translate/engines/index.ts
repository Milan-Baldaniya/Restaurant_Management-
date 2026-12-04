// Which engines are switched on: those whose keys are set. The first one listed is tried first; a failing or unsupporting one hands
// over to the next. TRANSLATE_ENGINES (comma separated, e.g. "cloudflare,azure") sets the order; the default is azure first (any
// language to any language) and cloudflare second (no card needed). TRANSLATE_ENABLED=false switches everything off.
import { createAzureEngine } from './azure.ts';
import { createCloudflareEngine } from './cloudflare.ts';
import type { Engine, FetchLike } from './types.ts';

export type Env = Record<string, string | undefined>;

export function configuredEngines(env: Env = process.env, fetchImpl?: FetchLike): Engine[] {
  if ((env.TRANSLATE_ENABLED ?? '').trim().toLowerCase() === 'false') return [];
  const available: Record<string, Engine | null> = {
    azure: env.AZURE_TRANSLATOR_KEY
      ? createAzureEngine({ key: env.AZURE_TRANSLATOR_KEY, region: env.AZURE_TRANSLATOR_REGION, endpoint: env.AZURE_TRANSLATOR_ENDPOINT, fetch: fetchImpl })
      : null,
    cloudflare:
      env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN
        ? createCloudflareEngine({ accountId: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN, fetch: fetchImpl })
        : null,
  };
  const order = (env.TRANSLATE_ENGINES ?? 'azure,cloudflare').split(',').map((name) => name.trim().toLowerCase()).filter(Boolean);
  const engines: Engine[] = [];
  for (const name of order) {
    const engine = available[name];
    if (engine && !engines.includes(engine)) engines.push(engine);
  }
  return engines;
}
