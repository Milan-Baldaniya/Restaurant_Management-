// COMPAT ENTRY. The dictionary used to be one object imported from here, which put every language of every screen into every page. It is
// split now (./ns/<namespace>/<language>.ts, read through `t()`); this file keeps the one place that still reads another language's words
// directly (admin/catalog/OfferBanner.tsx, "Code X" in the guest's language) working, and carries ONLY the namespaces listed in it.
// Do not add more: use `t()`, or import the namespace file you need.
import menu from './ns/menu/en';

export type { Messages } from './types';
const en = { menu };
export default en;
