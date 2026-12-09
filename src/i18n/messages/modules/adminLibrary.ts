// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
// Area: the food image library in the dish editor (phase A): suggestions, Browse, the note about library pictures

const en = {
} as const;

const hi: typeof en = {
};

const gu: typeof en = {
};

export const adminLibraryMessages = { en, hi, gu };
