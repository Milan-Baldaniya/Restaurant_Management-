// Class strings shared by the parts of the new guest menu page (docs/menu/guest-v2-spec.md): the page's side padding, the width of its column and the focus rings. They
// live in one place so the top bar, the offer strip, the search row, the title, the diet tabs and the grid all start at the same edge (the reference aligns the
// restaurant's name with the left edge of the tiles). Colours are the menu's own variables (`useMenuTheme`), never a literal.

/** The page's side padding: 24 px on a phone (the reference's 28 on our 4 px grid), 32 from 600 px. */
export const PAGE_X = 'px-6 m3-medium:px-8';

/** The width of the page's column: 1100 px at most and centred; with the order panel docked beside it (from 1200 px) the column, the panel and the gaps fit in 1516. */
export const pageWidth = (ordering: boolean): string => `mx-auto w-full max-w-[1100px] ${ordering ? 'm3-large:max-w-[1516px]' : ''}`;

/** A focus ring on the cream ground: the accent, 3 px, 2 px off the control. */
export const FOCUS_RING = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[color:var(--menu-accent)]';

/** The same ring drawn just inside a control that has no room around it (a band tab, an icon button in the bar). */
export const FOCUS_RING_INSET = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-[color:var(--menu-accent)]';

/** The ring on the deep band: the colour of the band's own text. */
export const FOCUS_RING_ON_DEEP = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-[color:var(--menu-on-deep)]';

/** A 44 px round icon button of the top bar: a thin icon in the ink colour, a state layer, no fill. */
export const ICON_BUTTON = `md-state-layer inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[color:var(--menu-ink)] no-underline hover:text-[color:var(--menu-ink)] hover:no-underline ${FOCUS_RING_INSET}`;
