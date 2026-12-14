// All three languages of one area in one object: adminVenueMessages.en / .hi / .gu. The strings themselves are in ../ns/adminVenue/ (one file per
// language). Importing this barrel loads all three, so it is for tests and for the few places that show text in a language other than the
// page's own (a message composed for a guest's language); the pages read strings through `t()`, which loads only the language in use.
import en from '../ns/adminVenue/en.ts';
import hi from '../ns/adminVenue/hi.ts';
import gu from '../ns/adminVenue/gu.ts';

export const adminVenueMessages = { en, hi, gu };
