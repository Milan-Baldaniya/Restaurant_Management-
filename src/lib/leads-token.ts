// The call-back form's short-lived token and the keyed hash of a visitor's address. Node only (crypto): the browser never imports this file,
// and the route /api/leads is its one caller. There is no `server-only` marker so the unit tests can load it.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { LEAD_MAX_AGE_MS, LEAD_MIN_AGE_MS } from './leads.ts';

/**
 * The secret that signs tokens and keys the address hash: `LEADS_SECRET` when set, else one derived from the service key (always present
 * on the server that talks to the database), so the form works without another setting. Null when neither exists.
 */
export function leadsSecret(env: Record<string, string | undefined> = process.env): string | null {
  const own = env.LEADS_SECRET?.trim();
  if (own) return own;
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return service ? createHmac('sha256', 'restonu-leads').update(service).digest('hex') : null;
}

const mac = (secret: string, text: string) => createHmac('sha256', secret).update(text).digest('hex');

/** `<issuedAtMs>.<signature>`: nothing secret in it, only proof that this server issued it at that time. */
export function signLeadToken(secret: string, now: number = Date.now()): string {
  const issued = String(now);
  return `${issued}.${mac(secret, `lead-form:${issued}`)}`;
}

export type LeadTokenCheck = 'ok' | 'too-fast' | 'expired' | 'invalid';

/** A token is good from LEAD_MIN_AGE_MS to LEAD_MAX_AGE_MS after it was issued: a script that posts at once is "too-fast". */
export function checkLeadToken(secret: string, token: unknown, now: number = Date.now()): LeadTokenCheck {
  if (typeof token !== 'string' || token.length > 100) return 'invalid';
  const parts = token.split('.');
  if (parts.length !== 2) return 'invalid';
  const [issued, signature] = parts;
  if (!/^\d{10,16}$/.test(issued) || !/^[0-9a-f]{64}$/.test(signature)) return 'invalid';
  const want = Buffer.from(mac(secret, `lead-form:${issued}`));
  const got = Buffer.from(signature);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return 'invalid';
  const age = now - Number(issued);
  if (age < LEAD_MIN_AGE_MS) return 'too-fast';
  if (age > LEAD_MAX_AGE_MS) return 'expired';
  return 'ok';
}

/** A keyed hash of the visitor's address: enough to count requests per address, useless for finding the address. */
export function hashAddress(secret: string, address: string): string {
  return mac(secret, `lead-ip:${address}`);
}
