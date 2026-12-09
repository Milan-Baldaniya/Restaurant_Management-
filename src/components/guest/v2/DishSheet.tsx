'use client';

import * as React from 'react';
// MUI's own Dialog, not EntDialog: EntDialog is a title, a padded body and a row of text buttons, and this drawer is a plate that bleeds to the edge, a scrolling body and a
// deep panel with a sticky action row. MUI still owns the focus trap, Escape, `aria-modal`, the inert page behind it and giving focus back to what opened it.
import { Dialog, Fade, Slide, useMediaQuery } from '@mui/material';
import { M3ThemeContext } from '@/design-system/src/foundations/useM3Theme';
import type { MenuItem } from '@/lib/services/types';
import { DIALOG_MAX_HEIGHT, DIALOG_MAX_WIDTH, DIALOG_QUERY, SPLIT_MAX_WIDTH, SPLIT_QUERY, type DrawerLayout } from './DrawerLayout';
import { dishAddress, dishInAddress, entryIsTop, entryState, withoutDish } from './DrawerHistory';
import { drawerTimings, prefersReducedMotion, type MotionTheme } from './DrawerMotion';
import { DishSheetBody } from './DishSheetBody';
import { startingDraft, type SheetDraft } from './DishSheetModel';
import { useMenuTheme } from './useMenuTheme';

export interface DishSheetProps {
  /** The dish to show. It may stay set after the drawer closes, so it can fade away with its content. */
  item: MenuItem | null;
  open: boolean;
  onClose: () => void;
  /** The glyph of the dish's category: what the plate shows when the dish has no picture. */
  categoryIcon: string;
  /** False on a Free menu: the drawer only shows the dish (no choices, no quantity, no Order). */
  orderingEnabled: boolean;
  /**
   * Puts `quantity` of the dish with these choices into the order. Returns whether it went in; the drawer leaves closing itself to the caller, which closes it
   * on true (the drawer then clears what the guest chose).
   */
  onAdd: (item: MenuItem, choiceIds: string[], quantity: number) => boolean;
}

/**
 * One history entry for the open drawer (CONTRACT-F, lane F2 item 4). Opening pushes `?dish=<id>` onto the current address (every other parameter kept), so the
 * browser's Back closes the drawer; closing any other way (the arrow, Escape, the backdrop, Order) takes that entry off again with `history.back()` while it is still the
 * top one, so Back never has to be pressed twice. A reload with `?dish=` in the address shows the menu, not the dish: the stale parameter is cleared once. Every
 * use of the browser's window and history objects is behind an effect, so nothing runs on the server.
 */
function useDrawerHistory(active: boolean, dishId: string | null, close: () => void) {
  const closeRef = React.useRef(close);
  React.useEffect(() => {
    closeRef.current = close;
  });
  /** The dish whose entry the drawer has pushed and not yet taken off (null: none). */
  const held = React.useRef<string | null>(null);

  // Opened, closed.
  React.useEffect(() => {
    if (active && dishId && held.current === null) {
      window.history.pushState(entryState(dishId), '', dishAddress(window.location.href, dishId));
      held.current = dishId;
    } else if (!active && held.current !== null) {
      const id = held.current;
      held.current = null;
      if (entryIsTop(window.history.state, id)) window.history.back();
    }
  }, [active, dishId]);

  // The browser's Back (or Forward) while the drawer is open.
  React.useEffect(() => {
    if (!active) return;
    const onPop = () => {
      if (held.current === null) return;
      if (dishInAddress(window.location.href) === held.current) return;
      held.current = null;
      closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [active]);

  // A reload with ?dish= in the address: show the menu and clear the parameter (no deep link).
  React.useEffect(() => {
    if (held.current === null && dishInAddress(window.location.href) !== null) window.history.replaceState(window.history.state, '', withoutDish(window.location.href));
  }, []);
}

/**
 * The dish, large (docs/menu/guest-v2-spec.md section 3 and CONTRACT-F lane F2). On a phone a drawer that rises from the bottom to the full height of the screen; from 600 px
 * a centred dialog (at most 560 px wide, `rounded-m3-xl`); from 900 px two columns (the plate, name and tags at the left, the deep panel at the right). It replaces the option
 * sheet of the old menu and works for every dish, with options or without. On a Free menu (`orderingEnabled` false) it only shows the dish: the action row holds the price.
 *
 * The drawer is a MUI dialog in a portal: React context crosses it, CSS variables set on the page root do not, so it asks for the menu's colours itself (`useMenuTheme`) and
 * sets them on its own paper. What the guest chose is kept when the drawer is closed by mistake (Escape, the back arrow, the backdrop, the browser's Back) and comes back when it
 * is opened for the same dish; it is cleared once the dish is ordered. A new body is mounted for every opening, so a drawer that stayed mounted never starts from what was chosen
 * before the Order. Focus goes back to what opened it (MUI's focus trap), which is the card's button.
 */
export function DishSheet({ item, open, onClose, categoryIcon, orderingEnabled, onAdd }: DishSheetProps) {
  const titleId = React.useId();
  const dialogUp = useMediaQuery(DIALOG_QUERY, { noSsr: true });
  const splitUp = useMediaQuery(SPLIT_QUERY, { noSsr: true });
  const layout: DrawerLayout = splitUp ? 'split' : dialogUp ? 'dialog' : 'phone';
  const { vars } = useMenuTheme();
  const m3 = React.useContext(M3ThemeContext) as MotionTheme | null;
  const reduced = prefersReducedMotion();
  const timings = React.useMemo(() => drawerTimings(m3, reduced), [m3, reduced]);

  // One draft per dish, for as long as the menu page lives.
  const [drafts] = React.useState(() => new Map<string, SheetDraft>());
  const [opening, setOpening] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpening((n) => n + 1);
  }
  // The dish a caller that sets `item` to null as it closes would otherwise take out from under the fade.
  const [last, setLast] = React.useState<MenuItem | null>(item);
  if (item && item !== last) setLast(item);
  const shown = item ?? last;
  const visible = open && shown !== null;

  useDrawerHistory(visible, shown?.id ?? null, onClose);

  // The dialog semantics go on the paper, named by the dish's name (the same contract as EntDialog). The type of a slot leaves out `data-testid`, so it is a plain object.
  // The menu's colours are set on the paper itself: this subtree is in the body, outside the page root that holds them.
  const phone = layout === 'phone';
  const paper: Record<string, unknown> = {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    'data-testid': 'option-sheet',
    'data-layout': layout,
    style: vars as React.CSSProperties,
    sx: {
      // The paper never scrolls: the body does (the drawer, in `sheet-scroll`), and the action row stays at the foot of it.
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      bgcolor: 'var(--menu-ground)',
      color: 'var(--menu-ink)',
      backgroundImage: 'none',
      ...(phone
        ? { height: '100dvh' }
        : {
            margin: '24px',
            width: '100%',
            maxWidth: layout === 'split' ? SPLIT_MAX_WIDTH : DIALOG_MAX_WIDTH,
            maxHeight: DIALOG_MAX_HEIGHT,
            // Two columns each scroll by themselves, so the dialog has a height of its own; one column is as tall as its content, up to the maximum.
            ...(layout === 'split' ? { height: DIALOG_MAX_HEIGHT } : null),
            borderRadius: 'var(--md-sys-shape-corner-extra-large, 28px)',
          }),
    },
  };

  // The drawer rises with a spatial spring and goes back down faster; the dialog fades. Reduced motion makes all of it one millisecond (DrawerMotion.ts).
  const transition = phone
    ? { direction: 'up', timeout: { enter: timings.rise.durationMs, exit: timings.leave.durationMs }, easing: { enter: timings.rise.easing, exit: timings.leave.easing } }
    : { timeout: { enter: timings.fade.durationMs, exit: timings.fade.durationMs }, easing: { enter: timings.fade.easing, exit: timings.fade.easing } };

  return (
    <Dialog
      open={visible}
      onClose={() => onClose()}
      fullScreen={phone}
      maxWidth={false}
      aria-labelledby={titleId}
      transitionDuration={{ enter: timings.fade.durationMs, exit: timings.fade.durationMs }}
      slots={{ transition: (phone ? Slide : Fade) as React.ElementType }}
      slotProps={{ paper, transition } as Record<string, unknown>}
    >
      {shown ? (
        <DishSheetBody
          key={`${shown.id}:${opening}`}
          item={shown}
          titleId={titleId}
          categoryIcon={categoryIcon}
          orderingEnabled={orderingEnabled}
          layout={layout}
          initial={() => startingDraft(shown, drafts.get(shown.id))}
          onDraft={(draft) => drafts.set(shown.id, draft)}
          onAdd={(dish, choiceIds, quantity) => {
            const done = onAdd(dish, choiceIds, quantity);
            if (done) drafts.delete(dish.id);
            return done;
          }}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}
