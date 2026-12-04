/**
 * The secret in a table's QR link (`?t=571bcc797f3e4460`) is hexadecimal. A link that went through a chat app, a printer or someone's
 * keyboard can pick up stray punctuation around it (a trailing "/" or "."), which would make a good code look like a rotated one, so
 * anything that is not a letter or a digit is trimmed off both ends. An empty result means "no secret in this link".
 */
export function cleanQrToken(raw: string | null | undefined): string | null {
  const cleaned = (raw ?? '').trim().replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
  return cleaned === '' ? null : cleaned;
}
