// All three languages of one area in one object: accountMessages.en / .hi / .gu. The strings themselves are in ../ns/account/ (one file per
// language). Importing this barrel loads all three, so it is for tests and for the few places that show text in a language other than the
// page's own (a message composed for a guest's language); the pages read strings through `t()`, which loads only the language in use.
import en from '../ns/account/en.ts';
import hi from '../ns/account/hi.ts';
import gu from '../ns/account/gu.ts';

export const accountMessages = { en, hi, gu };
