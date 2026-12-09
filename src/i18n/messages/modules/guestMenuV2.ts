// Strings for one area of the app, kept in their own file so that areas can be built independently. Add keys to `en`,
// then give `hi` and `gu` the same keys (the types enforce it). en.ts, hi.ts and gu.ts import this file; do not edit them.
// Area: the new guest menu page (phase A, docs/menu/guest-v2-spec.md): top bar, offer line, category band, dish cards, filters

const en = {
} as const;

const hi: typeof en = {
};

const gu: typeof en = {
};

export const guestMenuV2Messages = { en, hi, gu };
