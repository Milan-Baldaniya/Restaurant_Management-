// The browser's side of POST /api/leads (docs/website/design/cta-leads.md): ask for a form token, wait out the minimum age invisibly, send, and
// turn every way it can go wrong into one short code. Nothing here logs, and no field value goes anywhere but the request body.
import { LEAD_MIN_AGE_MS } from '@/lib/leads';

const ENDPOINT = '/api/leads';
/** A request that has not answered by then is a failed one: a person must never wait on a hung connection. */
const TOKEN_TIMEOUT_MS = 8000;
const SEND_TIMEOUT_MS = 15000;
/** The server counts the token's age on its own clock; a little extra keeps a fast network from arriving a hair early. */
const MIN_AGE_MARGIN_MS = 250;

/** A form token and when it arrived (the browser's own clock). */
export interface LeadToken {
  token: string;
  issuedAt: number;
}

export interface LeadInput {
  name: string;
  restaurant: string;
  city: string;
  /** The ten digits. */
  mobile: string;
  consent: boolean;
  /** The honeypot field: always empty for a person. */
  enquiry_ref: string;
}

export type SendResult = { ok: true } | { ok: false; code: string };

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await run(controller.signal);
  } finally {
    window.clearTimeout(timer);
  }
}

/** A string property of a parsed JSON body, or null. */
function textOf(body: unknown, key: string): string | null {
  if (typeof body !== 'object' || body === null) return null;
  const value = (body as Record<string, unknown>)[key];
  return typeof value === 'string' && value !== '' ? value : null;
}

/**
 * GET /api/leads. `null` on any failure: the form then asks again when someone sends. `issuedAt` is the moment the token ARRIVED, on this
 * phone's own clock. The time written inside the token is the server's clock, and a phone whose date is wrong (ahead or behind) would then
 * wait too long or not at all; measured from arrival, the wait is always right (the server's own count started a little earlier).
 */
export async function fetchLeadToken(): Promise<LeadToken | null> {
  try {
    return await withTimeout(TOKEN_TIMEOUT_MS, async (signal) => {
      const response = await fetch(ENDPOINT, { method: 'GET', cache: 'no-store', headers: { accept: 'application/json' }, signal });
      if (!response.ok) return null;
      const token = textOf(await response.json(), 'token');
      return token ? { token, issuedAt: Date.now() } : null;
    });
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * POST /api/leads. The server refuses a token younger than LEAD_MIN_AGE_MS, so a send that comes sooner than that (a fast autofill) waits for the
 * rest here, without a word to the visitor. The answer is `{ ok: true }`, or a code: the `error` of the response body (`too-many`, `invalid`,
 * ...), `unknown` when there is none, `network` when the request did not get through.
 */
export async function sendLead(input: LeadInput, token: string, issuedAt: number): Promise<SendResult> {
  const needed = LEAD_MIN_AGE_MS + MIN_AGE_MARGIN_MS;
  const wait = Math.min(Math.max(needed - (Date.now() - issuedAt), 0), needed);
  if (wait > 0) await sleep(wait);
  try {
    return await withTimeout(SEND_TIMEOUT_MS, async (signal): Promise<SendResult> => {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: input.name,
          restaurant: input.restaurant,
          city: input.city,
          mobile: input.mobile,
          consent: input.consent,
          token,
          enquiry_ref: input.enquiry_ref,
        }),
        signal,
      });
      if (response.ok) return { ok: true };
      let code: string | null = null;
      try {
        code = textOf(await response.json(), 'error');
      } catch {
        /* a body that is not JSON (a proxy's error page) has no code */
      }
      return { ok: false, code: code ?? 'unknown' };
    });
  } catch {
    return { ok: false, code: 'network' };
  }
}
