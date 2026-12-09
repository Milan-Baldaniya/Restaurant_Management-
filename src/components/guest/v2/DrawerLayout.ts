// The three shapes of the dish drawer (docs/menu/CONTRACT-F.md, lane F2): a full-height drawer that rises from the bottom on a phone, a centred dialog from 600 px, and
// two columns (the plate and the name at the left, the deep panel at the right) from 900 px. PURE: a width in, a shape out (the unit tests run it with node's type stripping).

export type DrawerLayout = 'phone' | 'dialog' | 'split';

/** The widths where the drawer changes shape. */
export const DIALOG_FROM = 600;
export const SPLIT_FROM = 900;

/** Media queries for the same two widths (`useMediaQuery`). */
export const DIALOG_QUERY = `(min-width:${DIALOG_FROM}px)`;
export const SPLIT_QUERY = `(min-width:${SPLIT_FROM}px)`;

/** The widest the paper gets in each shape (a phone's is the screen). */
export const DIALOG_MAX_WIDTH = 560;
export const SPLIT_MAX_WIDTH = 880;

/** The tallest a dialog gets: the window less 24 px above and below, and never taller than 800 px. */
export const DIALOG_MAX_HEIGHT = 'min(100% - 48px, 800px)';

export function drawerLayoutOf(width: number): DrawerLayout {
  if (width >= SPLIT_FROM) return 'split';
  if (width >= DIALOG_FROM) return 'dialog';
  return 'phone';
}
