// Turns a library picture into the restaurant's own copy when a dish is saved (decision M-12, docs/12-food-image-library.md): the file is read from the app
// (`/food-library/KEY.webp`), put in the restaurant's own folder of the `media` bucket at `<restaurantId>/library/KEY.webp` and its public https address is
// what the dish stores (the database wants https). PURE: the three things that touch the outside world (reading the app's file, uploading, the public address) are
// handed in, so tests/unit/library-host.test.mjs proves the rules without a network; src/lib/services/supabase/admin.ts wires them to fetch and Supabase.
import { hostedLibraryPath, libraryAppPath } from './library-image.ts';

/** What an upload to storage reports when it fails. The storage client's error carries these fields (`statusCode` is a string there, `status` a number). */
export type UploadError = { message?: string; status?: number; statusCode?: string | number; code?: string; error?: string } | null;

export type HostDeps = {
  /** Reads a file from the app itself (the same origin), as `fetch` does. */
  fetchFile: (path: string) => Promise<{ ok: boolean; status: number; blob: () => Promise<Blob> }>;
  /** Puts the file in the `media` bucket at `path`. */
  upload: (path: string, file: Blob, options: { contentType: string; cacheControl: string; upsert: boolean }) => Promise<{ error: UploadError }>;
  /** The public https address of a stored path. */
  publicUrl: (path: string) => string;
};

/**
 * True when storage says the file is already there. The storage service answers a second upload to a path with HTTP 400 and `statusCode: "409"` (error name
 * "Duplicate", message "The resource already exists"); newer clients also set `code: "ResourceAlreadyExists"`. All of those count, whatever field carries it.
 */
export function isAlreadyStored(error: UploadError): boolean {
  if (!error) return false;
  if (String(error.statusCode ?? '') === '409' || error.status === 409) return true;
  if (/^(ResourceAlreadyExists|Duplicate)$/i.test(error.code ?? '') || /^Duplicate$/i.test(error.error ?? '')) return true;
  return /already exists|duplicate/i.test(error.message ?? '');
}

/** An error with a short stable code, which the editor turns into a sentence (a message it does not know gets the generic "We couldn't save that"). */
const failure = (message: string, code: string | null): Error => Object.assign(new Error(message), { code });

/**
 * Stores the restaurant's copy of library picture `key` and returns its public address. One file per picture per restaurant, so a picture used by ten dishes is
 * stored once. The upload does NOT use `upsert`: the storage client documents that an upsert needs select, insert AND update permissions on `storage.objects`, and the
 * `media` bucket has no select policy (supabase/migrations/20261201120100_security_rls.sql grants insert, update and delete only), so an upsert onto a file that is
 * already there is expected to be refused (not tried against the live storage). A plain upload to the fixed path works for a new file, and "it is
 * already there" (the same picture picked before, or two saves at once) means the copy exists, which is what is wanted, so it is a success. Any other error is thrown
 * as it came, for the screen to explain (a refusal by the storage policy reads "row-level security", a dropped connection "Failed to fetch").
 */
export async function hostLibraryPicture(restaurantId: string, key: string, deps: HostDeps): Promise<string> {
  const path = hostedLibraryPath(restaurantId, key);
  const response = await deps.fetchFile(libraryAppPath(key));
  if (!response.ok) throw failure(`library-image-missing: ${libraryAppPath(key)} answered ${response.status}`, 'library-image-missing');
  const file = await response.blob();
  if (file.size === 0) throw failure(`library-image-missing: ${libraryAppPath(key)} is empty`, 'library-image-missing');
  const { error } = await deps.upload(path, file, { contentType: 'image/webp', cacheControl: '31536000', upsert: false });
  if (error && !isAlreadyStored(error)) throw failure(error.message ?? 'upload failed', error.code ?? null);
  return deps.publicUrl(path);
}
