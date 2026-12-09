// How a library picture is named at each stage of its life (docs/12-food-image-library.md, docs/menu/guest-v2-spec.md). PURE: no imports, so the unit tests run it with
// node's type stripping and the editor, the storage code and the guest menu all use the same rules.
//
//   1. in the app            /food-library/masala_dosa.webp                      the file the processing script wrote (public/food-library/)
//   2. after the owner picks <storage>/media/<restaurantId>/library/masala_dosa.webp   the copy in the restaurant's own folder (decision M-12); this is what is
//                                                                                 saved as the dish's `image_url` (the database wants an https address)
//
// The folder name `library` is what tells the guest menu that a picture is a ready-made illustration and not the restaurant's own photo: the menu then says
// "Pictures are for illustration" (an AI picture can differ from the real dish). A restaurant's own upload never goes in that folder.

/** The folder under the restaurant's storage folder that holds copies of library pictures. */
export const LIBRARY_FOLDER = 'library';

const KEY = /^[a-z0-9_]{2,60}$/;

/** The address of a library picture inside the app (`/food-library/KEY.webp`). */
export const libraryAppPath = (key: string): string => `/food-library/${key}.webp`;

/** The key of an in-app library path, or null when `value` is not one. */
export function keyOfLibraryPath(value: string | null | undefined): string | null {
  const match = typeof value === 'string' ? /^\/food-library\/([a-z0-9_]+)\.webp$/.exec(value) : null;
  return match && KEY.test(match[1]) ? match[1] : null;
}

/** Where the copy of a library picture goes in storage, under the `media` bucket. One file per picture per restaurant, so picking it for ten dishes stores it once. */
export const hostedLibraryPath = (restaurantId: string, key: string): string => `${restaurantId}/${LIBRARY_FOLDER}/${key}.webp`;

/** The key of a stored copy (the public address of a file under `.../library/KEY.webp`), or null for any other address (the restaurant's own photo, no photo). */
export function keyOfHostedLibraryUrl(url: string | null | undefined): string | null {
  const match = typeof url === 'string' ? /\/library\/([a-z0-9_]+)\.webp(?:\?[^#]*)?$/.exec(url) : null;
  return match && KEY.test(match[1]) ? match[1] : null;
}

/** True when a dish's picture is a library illustration (so the guest menu adds its note). */
export const isLibraryImageUrl = (url: string | null | undefined): boolean => keyOfHostedLibraryUrl(url) !== null;

/**
 * True for a library picture in either form: the stored copy of a live restaurant (`.../library/KEY.webp`) or the in-app path the demo restaurant keeps as a
 * dish's picture (`/food-library/KEY.webp`, there is no storage to copy it to). The guest menu uses this one for its note.
 */
export const isLibraryImage = (url: string | null | undefined): boolean => isLibraryImageUrl(url) || keyOfLibraryPath(url) !== null;
